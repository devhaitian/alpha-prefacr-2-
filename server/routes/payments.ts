import { Router, Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../supabase';
import { loadLocalTable, insertLocal, updateLocal, getLocalById, generateUUID } from './fallback_db';

const router = Router();

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const fileExt = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `proof-${uniqueSuffix}${fileExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Erreur: Seuls les formats JPEG, JPG, PNG et PDF sont autorisés.'));
    }
  }
});

// List payments: admin views all; student views their own payments
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    let query = supabase.from('payments').select(`
      *,
      student:students (
        id,
        user:users (
          id,
          first_name,
          last_name,
          phone
        )
      )
    `);

    let studentProfile: any = null;
    if (req.userRole !== 'admin') {
      // Find current student profile on Supabase
      const { data: student } = await supabase
        .from('students')
        .select('id')
        .eq('user_id', req.user.id)
        .maybeSingle();

      studentProfile = student;
      if (studentProfile) {
        query = query.eq('student_id', studentProfile.id);
      }
    }

    const { data: payments, error } = await query.order('created_at', { ascending: false });
    
    if (error || !payments || payments.length === 0) {
      console.warn('[Payments DB Info] Performing local read fallback...');
      // Load local payments
      const localPayments = loadLocalTable('payments');
      const localStudents = loadLocalTable('students');
      const localUsers = loadLocalTable('user_meta'); // load key-value Map or array

      // Convert userMeta Map if it's stored as an object
      let userList: any[] = [];
      if (typeof localUsers === 'object' && !Array.isArray(localUsers)) {
        userList = Object.keys(localUsers as any).map(k => ({ id: k, ...((localUsers as any)[k] as any) }));
      } else {
        userList = localUsers;
      }

      // Map them to mimic the Supabase select style
      let mappedPayments = localPayments.map(p => {
        const student = localStudents.find(s => s.id === p.student_id);
        const user = student ? userList.find(u => u.id === student.user_id) : null;
        return {
          ...p,
          student: student ? {
            id: student.id,
            user: user ? {
              id: user.id,
              first_name: user.first_name,
              last_name: user.last_name,
              phone: user.phone
            } : null
          } : null
        };
      });

      if (req.userRole !== 'admin') {
        const localMeStudent = localStudents.find(s => s.user_id === req.user.id);
        if (!localMeStudent) {
          return res.json([]);
        }
        mappedPayments = mappedPayments.filter(p => p.student_id === localMeStudent.id);
      }

      return res.json(mappedPayments);
    }

    return res.json(payments);
  } catch (error: any) {
    console.warn('[Payments API Exception] Gracefully falling back to local files:', error.message);
    const localPayments = loadLocalTable('payments');
    return res.json(localPayments);
  }
});

// Create payment record
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { amount, method, reference_id } = req.body;

    // Validation
    const errors: string[] = [];
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      errors.push('Le montant doit être supérieur à 0.');
    }
    const validMethods = ['moncash', 'natcash', 'bank_transfer', 'cash', 'card'];
    if (!method || !validMethods.includes(method)) {
      errors.push(`Mode de paiement invalide. Doit être l'un des suivants: ${validMethods.join(', ')}`);
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(' ') });
    }

    // Resolve current student ID from Supabase
    let studentId: string | null = null;
    try {
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('id')
        .eq('user_id', req.user.id)
        .maybeSingle();

      if (student) {
        studentId = student.id;
      }
    } catch (e) {
      console.warn('[Payments Supabase Student check failed]:', e);
    }

    // Fallback search locally
    if (!studentId) {
      const localStudents = loadLocalTable('students');
      const foundLocal = localStudents.find(s => s.user_id === req.user.id);
      if (foundLocal) {
        studentId = foundLocal.id;
      }
    }

    if (!studentId) {
      return res.status(400).json({ error: 'Profil étudiant introuvable. Veuillez d\'abord initialiser votre profil.' });
    }

    const payId = generateUUID();
    const newPaymentObj = {
      id: payId,
      student_id: studentId,
      amount: Number(amount),
      method,
      status: 'pending',
      reference_id: reference_id || null,
      created_at: new Date().toISOString()
    };

    // Save locally
    const localSaved = insertLocal('payments', newPaymentObj);

    try {
      const { data: payment, error: paymentError } = await supabase
        .from('payments')
        .insert(newPaymentObj)
        .select()
        .single();

      if (paymentError) {
        console.warn('[Payments Insert Exception - Local fallback used]:', paymentError.message);
      } else if (payment) {
        return res.status(201).json({
          message: 'Demande de paiement enregistrée avec succès. Statut: En attente (Sychronisé avec Supabase)',
          payment
        });
      }
    } catch (dbErr: any) {
      console.warn('[Payments Sync Exception Blocked]:', dbErr.message);
    }

    return res.status(201).json({
      message: 'Demande de paiement enregistrée avec succès. Statut: En attente (Sauvegardé localement)',
      payment: localSaved
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Upload proof of payment for a single payment record
router.post('/:id/upload-proof', requireAuth, (req, res) => {
  upload.single('proof')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier fourni.' });
    }

    const { id } = req.params;
    const authReq = req as AuthenticatedRequest;
    const filePath = `/uploads/${req.file.filename}`;

    const localPayment = getLocalById('payments', id);
    let updatedReference = '';

    if (localPayment) {
      updatedReference = localPayment.reference_id 
        ? `${localPayment.reference_id} | Proof: ${filePath}` 
        : `Proof: ${filePath}`;
      
      updateLocal('payments', id, {
        reference_id: updatedReference
      });
    }

    try {
      // Find payment record on Supabase
      const { data: payment, error: findError } = await supabase
        .from('payments')
        .select(`
          *,
          student:students (user_id)
        `)
        .eq('id', id)
        .single();

      if (!findError && payment) {
        // Check authorizations
        if (authReq.userRole !== 'admin' && (payment.student as any)?.user_id !== authReq.user.id) {
          return res.status(403).json({ error: 'Non autorisé à télécharger un justificatif pour ce paiement.' });
        }

        const supabaseRef = payment.reference_id 
          ? `${payment.reference_id} | Proof: ${filePath}` 
          : `Proof: ${filePath}`;

        const { data: updatedPayment, error: updateError } = await supabase
          .from('payments')
          .update({
            reference_id: supabaseRef
          })
          .eq('id', id)
          .select()
          .single();

        if (!updateError && updatedPayment) {
          return res.json({
            message: 'Reçu de paiement téléchargé avec succès (Synchronisé avec Supabase).',
            file: {
              name: req.file.originalname,
              size: req.file.size,
              path: filePath
            },
            payment: updatedPayment
          });
        }
      }
    } catch (dbErr: any) {
      console.warn('[Payments Proof Upload sync warning]:', dbErr.message);
    }

    return res.json({
      message: 'Reçu de paiement téléchargé avec succès (Sauvegardé localement).',
      file: {
        name: req.file?.originalname || 'proof',
        size: req.file?.size || 0,
        path: filePath
      },
      payment: getLocalById('payments', id)
    });
  });
});

// Approve payment - Admin only
router.post('/:id/approve', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;

    const localPayment = getLocalById('payments', id);
    const updatedLocal = updateLocal('payments', id, { status: 'completed' });

    try {
      const { data: updated, error } = await supabase
        .from('payments')
        .update({
          status: 'completed'
        })
        .eq('id', id)
        .select()
        .single();

      if (!error && updated) {
        return res.json({
          message: 'Paiement approuvé avec succès (Synchronisé avec Supabase).',
          payment: updated
        });
      }
    } catch (dbErr: any) {
      console.warn('[Payments Approve Sync Exception]:', dbErr.message);
    }

    if (!updatedLocal && !localPayment) {
      return res.status(404).json({ error: 'Paiement introuvable.' });
    }

    return res.json({
      message: 'Paiement approuvé avec succès (Sauvegardé localement).',
      payment: updatedLocal
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Reject payment - Admin only
router.post('/:id/reject', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;

    const localPayment = getLocalById('payments', id);
    let localRef = localPayment ? localPayment.reference_id || '' : '';
    if (comment) {
      localRef = localRef ? `${localRef} | Motif: ${comment}` : `Motif: ${comment}`;
    }

    const updatedLocal = updateLocal('payments', id, {
      status: 'failed',
      reference_id: localRef || null
    });

    try {
      const { data: payment, error: findError } = await supabase
        .from('payments')
        .select('*')
        .eq('id', id)
        .single();

      if (!findError && payment) {
        let updatedReference = payment.reference_id || '';
        if (comment) {
          updatedReference = updatedReference 
            ? `${updatedReference} | Motif: ${comment}` 
            : `Motif: ${comment}`;
        }

        const { data: updated, error } = await supabase
          .from('payments')
          .update({
            status: 'failed',
            reference_id: updatedReference || null
          })
          .eq('id', id)
          .select()
          .single();

        if (!error && updated) {
          return res.json({
            message: 'Paiement rejeté avec succès. Statut: Échoué (Synchronisé).',
            payment: updated
          });
        }
      }
    } catch (dbErr: any) {
      console.warn('[Payments Reject Sync Exception]:', dbErr.message);
    }

    if (!updatedLocal && !localPayment) {
      return res.status(404).json({ error: 'Paiement introuvable.' });
    }

    return res.json({
      message: 'Paiement rejeté avec succès (Sauvegardé localement).',
      payment: updatedLocal
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
