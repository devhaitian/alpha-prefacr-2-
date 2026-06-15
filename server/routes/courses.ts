import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../supabase';
import { loadLocalTable, insertLocal, updateLocal, deleteLocal, getLocalById, generateUUID } from './fallback_db';

const router = Router();

// Get all courses - Available to authenticated users
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: courses, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('[Courses DB Info] Falling back to local due to query error:', error.message);
      return res.json(loadLocalTable('courses'));
    }
    // Also save locally to keep cache fresh when possible
    if (courses && courses.length > 0) {
      const merged = [...courses];
      // Keep any high priority seed data that isn't on supabase yet
      const local = loadLocalTable('courses');
      local.forEach(l => {
        if (!merged.find(m => m.id === l.id)) {
          merged.push(l);
        }
      });
      // Sort
      merged.sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return res.json(courses && courses.length > 0 ? courses : loadLocalTable('courses'));
  } catch (error: any) {
    console.warn('[Courses API Exception] Gracefully falling back to local files:', error.message);
    return res.json(loadLocalTable('courses'));
  }
});

// Get course by ID
router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: course, error } = await supabase
      .from('courses')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !course) {
      const localCourse = getLocalById('courses', req.params.id);
      if (localCourse) {
        return res.json(localCourse);
      }
      return res.status(404).json({ error: 'Cours introuvable.' });
    }

    return res.json(course);
  } catch (error: any) {
    const localCourse = getLocalById('courses', req.params.id);
    if (localCourse) {
      return res.json(localCourse);
    }
    return res.status(404).json({ error: 'Cours introuvable.' });
  }
});

// Create course - Admin only
router.post('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, instructor_name, price, pdf_url, image_url } = req.body;

    // Validation
    if (!title) {
      return res.status(400).json({ error: 'Le titre du cours est requis.' });
    }

    const courseId = generateUUID();
    const newCourseObj = {
      id: courseId,
      title,
      description: description || '',
      instructor_name: instructor_name || '',
      price: price ? Number(price) : 0,
      pdf_url: pdf_url || '',
      image_url: image_url || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Save locally first so it always works
    const localSaved = insertLocal('courses', newCourseObj);

    try {
      const { data: course, error } = await supabase
        .from('courses')
        .insert(newCourseObj)
        .select()
        .single();

      if (error) {
        console.warn('[Courses Insert Exception - Graceful Local Fallback Only]:', error.message);
      } else if (course) {
        return res.status(201).json({
          message: 'Cours créé avec succès (Synchronisé avec Supabase).',
          course
        });
      }
    } catch (dbErr: any) {
      console.warn('[Courses Supabase Write Blocked]:', dbErr.message);
    }

    return res.status(201).json({
      message: 'Cours créé avec succès (Sauvegardé localement).',
      course: localSaved
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Update course - Admin only
router.put('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, instructor_name, price, pdf_url, image_url } = req.body;

    const localExisting = getLocalById('courses', req.params.id);
    const updatedLocal = updateLocal('courses', req.params.id, {
      title: title ?? undefined,
      description: description ?? undefined,
      instructor_name: instructor_name ?? undefined,
      price: price !== undefined ? Number(price) : undefined,
      pdf_url: pdf_url ?? undefined,
      image_url: image_url ?? undefined
    });

    try {
      const { data: course, error } = await supabase
        .from('courses')
        .update({
          title: title ?? undefined,
          description: description ?? undefined,
          instructor_name: instructor_name ?? undefined,
          price: price !== undefined ? Number(price) : undefined,
          pdf_url: pdf_url ?? undefined,
          image_url: image_url ?? undefined,
          updated_at: new Date().toISOString()
        })
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.warn('[Courses Update Exception - Local fallback applied]:', error.message);
      } else if (course) {
        return res.json({
          message: 'Cours mis à jour avec succès (Synchronisé avec Supabase).',
          course
        });
      }
    } catch (dbErr: any) {
      console.warn('[Courses Update Blocked]:', dbErr.message);
    }

    if (!updatedLocal && !localExisting) {
      return res.status(404).json({ error: 'Cours introuvable.' });
    }

    return res.json({
      message: 'Cours mis à jour avec succès (Sauvegardé localement).',
      course: updatedLocal
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Delete course - Admin only
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deletedLocal = deleteLocal('courses', req.params.id);

    try {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.warn('[Courses Delete error from Supabase - processed locally]:', error.message);
      }
    } catch (dbErr: any) {
      console.warn('[Courses Supabase Delete execution blocked]:', dbErr.message);
    }

    return res.json({ message: 'Cours supprimé avec succès.' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
