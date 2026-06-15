import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../supabase';
import { loadLocalTable, insertLocal, updateLocal, deleteLocal, getLocalById, generateUUID } from './fallback_db';

const router = Router();

// Helper to map and merge user accounts from user_meta with student profiles
const getLocalStudentsWithUsers = () => {
  const localStudents = loadLocalTable('students');
  const localUsersObj = loadLocalTable('user_meta'); // Could be a map {userId: meta} or array

  let usersList: any[] = [];
  if (localUsersObj && typeof localUsersObj === 'object' && !Array.isArray(localUsersObj)) {
    usersList = Object.keys(localUsersObj as any).map(k => ({ id: k, ...((localUsersObj as any)[k] as any) }));
  } else if (Array.isArray(localUsersObj)) {
    usersList = localUsersObj;
  }

  return localStudents.map(student => {
    const user = usersList.find(u => u.id === student.user_id) || {};
    return {
      ...student,
      user: {
        id: user.id || student.user_id,
        first_name: user.first_name || 'Utilisateur',
        last_name: user.last_name || 'Local',
        phone: user.phone || '',
        role: user.role || 'student'
      }
    };
  });
};

// List all students - Admin only
router.get('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: students, error } = await supabase
      .from('students')
      .select(`
        *,
        user:users (
          first_name,
          last_name,
          phone,
          role
        )
      `)
      .order('created_at', { ascending: false });

    if (error || !students) {
      console.warn('[Students DB Info] Falling back to local due to query error or empty result:', error?.message);
      return res.json(getLocalStudentsWithUsers());
    }

    return res.json(students);
  } catch (error: any) {
    console.warn('[Students API Exception] Gracefully falling back to local files:', error.message);
    return res.json(getLocalStudentsWithUsers());
  }
});

// Get self student profile
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: student, error } = await supabase
      .from('students')
      .select(`
        *,
        user:users (
          first_name,
          last_name,
          phone
        )
      `)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error || !student) {
      // Check locally
      const localWithUsers = getLocalStudentsWithUsers();
      const myLocal = localWithUsers.find(s => s.user_id === req.user.id);
      if (myLocal) {
        return res.json(myLocal);
      }
      return res.status(404).json({ error: 'Profil d\'étudiant non initialisé.' });
    }
    return res.json(student);
  } catch (error: any) {
    const localWithUsers = getLocalStudentsWithUsers();
    const myLocal = localWithUsers.find(s => s.user_id === req.user.id);
    if (myLocal) {
      return res.json(myLocal);
    }
    return res.status(404).json({ error: 'Profil d\'étudiant non initialisé.' });
  }
});

// Get single student by student ID - Admin or the specific student
router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Fetch profile
    const { data: student, error } = await supabase
      .from('students')
      .select(`
        *,
        user:users (
          first_name,
          last_name,
          phone
        )
      `)
      .eq('id', req.params.id)
      .single();

    if (error || !student) {
      const localWithUsers = getLocalStudentsWithUsers();
      const found = localWithUsers.find(s => s.id === req.params.id);
      if (found) {
        if (req.userRole !== 'admin' && found.user_id !== req.user.id) {
          return res.status(403).json({ error: 'Non autorisé à voir ce profil.' });
        }
        return res.json(found);
      }
      return res.status(404).json({ error: 'Profil d\'étudiant introuvable.' });
    }

    // Authorization: Must be admin, or the owner of this student profile
    if (req.userRole !== 'admin' && student.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Non autorisé à voir ce profil.' });
    }

    return res.json(student);
  } catch (error: any) {
    const localWithUsers = getLocalStudentsWithUsers();
    const found = localWithUsers.find(s => s.id === req.params.id);
    if (found) {
      if (req.userRole !== 'admin' && found.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Non autorisé à voir ce profil.' });
      }
      return res.json(found);
    }
    return res.status(500).json({ error: error.message });
  }
});

// Create student profile
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { school_origin, target_university, dob } = req.body;

    const localStudents = loadLocalTable('students');
    const existingLocal = localStudents.find(s => s.user_id === req.user.id);
    if (existingLocal) {
      return res.status(400).json({ error: 'Un profil d\'étudiant existe déjà pour votre compte.' });
    }

    const newStudentId = generateUUID();
    const newStudentObj = {
      id: newStudentId,
      user_id: req.user.id,
      school_origin: school_origin || '',
      target_university: target_university || '',
      dob: dob || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Save locally
    const localSaved = insertLocal('students', newStudentObj);

    try {
      const { data, error } = await supabase
        .from('students')
        .insert(newStudentObj)
        .select()
        .single();

      if (error) {
        console.warn('[Students Insert - Local fallback only used]:', error.message);
      } else if (data) {
        return res.status(201).json({
          message: 'Profil d\'étudiant créé avec succès (Synchronisé avec Supabase).',
          student: data
        });
      }
    } catch (dbErr: any) {
      console.warn('[Students Sync Exception Blocked]:', dbErr.message);
    }

    // Return locally saved
    return res.status(201).json({
      message: 'Profil d\'étudiant créé avec succès (Sauvegardé localement).',
      student: localSaved
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Update student profile
router.put('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { school_origin, target_university, dob } = req.body;

    const existingLocal = getLocalById('students', req.params.id);
    if (existingLocal) {
      if (req.userRole !== 'admin' && existingLocal.user_id !== req.user.id) {
        return res.status(403).json({ error: 'Non autorisé à modifier ce profil.' });
      }
    }

    const updatedLocal = updateLocal('students', req.params.id, {
      school_origin: school_origin ?? undefined,
      target_university: target_university ?? undefined,
      dob: dob ?? undefined
    });

    try {
      const { data: updated, error } = await supabase
        .from('students')
        .update({
          school_origin: school_origin ?? undefined,
          target_university: target_university ?? undefined,
          dob: dob ?? undefined,
          updated_at: new Date().toISOString()
        })
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.warn('[Students Update - Local fallback only used]:', error.message);
      } else if (updated) {
        return res.json({
          message: 'Profil d\'étudiant mis à jour avec succès (Synchronisé).',
          student: updated
        });
      }
    } catch (dbErr: any) {
      console.warn('[Students Update Exception Blocked]:', dbErr.message);
    }

    if (!updatedLocal && !existingLocal) {
      return res.status(404).json({ error: 'Profil d\'étudiant introuvable.' });
    }

    return res.json({
      message: 'Profil d\'étudiant mis à jour avec succès (Sauvegardé localement).',
      student: updatedLocal
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Delete student profile - Admin only
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deletedLocal = deleteLocal('students', req.params.id);

    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.warn('[Students Delete Supabase Exception - local applied]:', error.message);
      }
    } catch (dbErr: any) {
      console.warn('[Students Delete Blocked]:', dbErr.message);
    }

    return res.json({ message: 'Profil d\'étudiant supprimé avec succès.' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
