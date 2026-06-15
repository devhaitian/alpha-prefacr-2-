import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../supabase';
import { loadLocalTable, insertLocal, updateLocal, deleteLocal, getLocalById, generateUUID } from './fallback_db';

const router = Router();

// 1b. Get current user's inscription by email
router.get('/my-inscription', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userEmail = req.user.email;
    if (!userEmail) {
      return res.status(400).json({ error: 'Adresse email utilisateur introuvable.' });
    }
    
    // First query Supabase
    const { data: inscription, error } = await supabase
      .from('inscriptions')
      .select('*')
      .eq('email', userEmail)
      .maybeSingle();

    if (error || !inscription) {
      // Look locally
      const localInsc = loadLocalTable('inscriptions');
      const found = localInsc.find(i => i.email?.toLowerCase() === userEmail.toLowerCase());
      if (found) {
        return res.json(found);
      }
      return res.status(404).json({ error: 'Aucune inscription trouvée pour cet email.' });
    }
    
    return res.json(inscription);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 1. Get all inscriptions - Admin only
router.get('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: inscriptions, error } = await supabase
      .from('inscriptions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[Inscriptions DB Info] Falling back to local due to query error:', error.message);
      return res.json(loadLocalTable('inscriptions'));
    }

    return res.json(inscriptions && inscriptions.length > 0 ? inscriptions : loadLocalTable('inscriptions'));
  } catch (error: any) {
    console.warn('[Inscriptions API Exception] Gracefully falling back to local files:', error.message);
    return res.json(loadLocalTable('inscriptions'));
  }
});

// 2. Submit a public inscription - Public
router.post('/', async (req, res) => {
  try {
    const {
      nom,
      prenom,
      date_naissance,
      email,
      telephone,
      ancienne_ecole,
      filiere,
      matieres_lacunes,
      photo_identite_url,
      preuve_paiement_url
    } = req.body;

    // Direct validation
    if (!nom || !prenom || !date_naissance || !email || !telephone || !ancienne_ecole || !filiere) {
      return res.status(400).json({ error: 'Tous les champs obligatoires doivent être renseignés.' });
    }

    const validFilieres = ['Mathématiques', 'Biologie', 'Chimie', 'Français', 'Connaissances Générales'];
    if (!validFilieres.includes(filiere)) {
      return res.status(400).json({ error: 'Filière invalide sélectionnée.' });
    }

    const inscriptionId = generateUUID();
    const newInscriptionObj = {
      id: inscriptionId,
      nom,
      prenom,
      date_naissance,
      email,
      telephone,
      ancienne_ecole,
      filiere,
      matieres_lacunes: Array.isArray(matieres_lacunes) ? matieres_lacunes : [],
      photo_identite_url: photo_identite_url || null,
      preuve_paiement_url: preuve_paiement_url || null,
      statut: 'en_attente',
      note_admin: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Save locally
    const localSaved = insertLocal('inscriptions', newInscriptionObj);

    try {
      const { data: inserts, error } = await supabase
        .from('inscriptions')
        .insert(newInscriptionObj)
        .select();

      const data = inserts && inserts.length > 0 ? inserts[0] : null;

      if (error) {
        console.info('[Inscriptions Database Sync Info]: Local safe secure fallback utilized because DB write returned notice:', error.message);
      } else if (data) {
        return res.status(201).json({
          message: 'Votre pré-inscription a été soumise avec succès (Synchronisé avec Supabase).',
          inscription: data
        });
      }
    } catch (dbErr: any) {
      console.warn('[Inscriptions Supabase Write Blocked]:', dbErr.message);
    }

    return res.status(201).json({
      message: 'Votre pré-inscription a été soumise avec succès (Sauvegardé localement).',
      inscription: localSaved
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 3. Update inscription status/notes - Admin only
router.patch('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { statut, note_admin } = req.body;

    if (statut) {
      const validStatuts = ['en_attente', 'approuve', 'rejete'];
      if (!validStatuts.includes(statut)) {
        return res.status(400).json({ error: 'Statut dinscription invalide.' });
      }
    }

    const localExisting = getLocalById('inscriptions', req.params.id);
    const updatedLocal = updateLocal('inscriptions', req.params.id, {
      statut: statut ?? undefined,
      note_admin: note_admin !== undefined ? note_admin : undefined
    });

    try {
      const { data: updates, error } = await supabase
        .from('inscriptions')
        .update({
          statut: statut ?? undefined,
          note_admin: note_admin ?? undefined,
          updated_at: new Date().toISOString()
        })
        .eq('id', req.params.id)
        .select();

      const data = updates && updates.length > 0 ? updates[0] : null;

      if (error) {
        console.warn('[Inscriptions Update Exception - Local fallback applied]:', error.message);
      } else if (data) {
        return res.json({
          message: 'Inscription mise à jour avec succès (Synchronisé avec Supabase).',
          inscription: data
        });
      }
    } catch (dbErr: any) {
      console.warn('[Inscriptions Update Blocked]:', dbErr.message);
    }

    if (!updatedLocal && !localExisting) {
      return res.status(404).json({ error: 'Inscription introuvable.' });
    }

    return res.json({
      message: 'Inscription mise à jour avec succès (Sauvegardé localement).',
      inscription: updatedLocal
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 3b. POST status update fallback for dashboard - Admin only
router.post('/:id/status', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { statut, note_admin } = req.body;

    if (statut) {
      const validStatuts = ['en_attente', 'approuve', 'rejete'];
      if (!validStatuts.includes(statut)) {
        return res.status(400).json({ error: 'Statut d\'inscription invalide.' });
      }
    }

    const localExisting = getLocalById('inscriptions', req.params.id);
    const updatedLocal = updateLocal('inscriptions', req.params.id, {
      statut: statut ?? undefined,
      note_admin: note_admin !== undefined ? note_admin : undefined
    });

    try {
      const { data: updates, error } = await supabase
        .from('inscriptions')
        .update({
          statut: statut ?? undefined,
          note_admin: note_admin ?? undefined,
          updated_at: new Date().toISOString()
        })
        .eq('id', req.params.id)
        .select();

      const data = updates && updates.length > 0 ? updates[0] : null;

      if (error) {
        console.warn('[Inscriptions Update Status Exception - Local fallback applied]:', error.message);
      } else if (data) {
        return res.json({
          message: 'Inscription mise à jour avec succès (Synchronisé avec Supabase).',
          inscription: data
        });
      }
    } catch (dbErr: any) {
      console.warn('[Inscriptions Status Update Blocked]:', dbErr.message);
    }

    if (!updatedLocal && !localExisting) {
      return res.status(404).json({ error: 'Inscription introuvable.' });
    }

    return res.json({
      message: 'Inscription mise à jour avec succès (Sauvegardé localement).',
      inscription: updatedLocal
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 4. Delete inscription - Admin only
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deletedLocal = deleteLocal('inscriptions', req.params.id);

    try {
      const { error } = await supabase
        .from('inscriptions')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.warn('[Inscriptions Delete error from Supabase - processed locally]:', error.message);
      }
    } catch (dbErr: any) {
      console.warn('[Inscriptions Supabase Delete execution blocked]:', dbErr.message);
    }

    return res.json({ message: 'Inscription supprimée avec succès.' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
