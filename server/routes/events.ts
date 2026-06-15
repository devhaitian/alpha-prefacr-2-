import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../supabase';
import { loadLocalTable, insertLocal, updateLocal, deleteLocal, getLocalById, generateUUID } from './fallback_db';

const router = Router();

// Get all events
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: events, error } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true });

    if (error) {
      console.warn('[Events DB Info] Falling back to local due to query error:', error.message);
      return res.json(loadLocalTable('events'));
    }
    
    if (events && events.length > 0) {
      const merged = [...events];
      const local = loadLocalTable('events');
      local.forEach(l => {
        if (!merged.find(m => m.id === l.id)) {
          merged.push(l);
        }
      });
      merged.sort((a,b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
    }

    return res.json(events && events.length > 0 ? events : loadLocalTable('events'));
  } catch (error: any) {
    console.warn('[Events API Exception] Gracefully falling back to local files:', error.message);
    return res.json(loadLocalTable('events'));
  }
});

// Get specific event details
router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: event, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !event) {
      const localEvent = getLocalById('events', req.params.id);
      if (localEvent) {
        return res.json(localEvent);
      }
      return res.status(404).json({ error: 'Événement introuvable.' });
    }

    return res.json(event);
  } catch (error: any) {
    const localEvent = getLocalById('events', req.params.id);
    if (localEvent) {
      return res.json(localEvent);
    }
    return res.status(404).json({ error: 'Événement introuvable.' });
  }
});

// Create event - Admin only
router.post('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, event_date, location, is_online, meeting_url } = req.body;

    // Validation
    if (!title || !event_date) {
      return res.status(400).json({ error: 'Le titre et la date de l\'événement sont requis.' });
    }

    const eventId = generateUUID();
    const newEventObj = {
      id: eventId,
      title,
      description: description || '',
      event_date,
      location: location || '',
      is_online: !!is_online,
      meeting_url: meeting_url || '',
      created_at: new Date().toISOString()
    };

    // Save locally
    const localSaved = insertLocal('events', newEventObj);

    try {
      const { data: event, error } = await supabase
        .from('events')
        .insert(newEventObj)
        .select()
        .single();

      if (error) {
        console.warn('[Events Insert Exception - Local fallback used]:', error.message);
      } else if (event) {
        return res.status(201).json({
          message: 'Événement créé avec succès (Synchronisé avec Supabase).',
          event
        });
      }
    } catch (dbErr: any) {
      console.warn('[Events Sync Exception Blocked]:', dbErr.message);
    }

    return res.status(201).json({
      message: 'Événement créé avec succès (Sauvegardé localement).',
      event: localSaved
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Update event - Admin only
router.put('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, event_date, location, is_online, meeting_url } = req.body;

    const localExisting = getLocalById('events', req.params.id);
    const updatedLocal = updateLocal('events', req.params.id, {
      title: title ?? undefined,
      description: description ?? undefined,
      event_date: event_date ?? undefined,
      location: location ?? undefined,
      is_online: is_online !== undefined ? !!is_online : undefined,
      meeting_url: meeting_url ?? undefined
    });

    try {
      const { data: event, error } = await supabase
        .from('events')
        .update({
          title: title ?? undefined,
          description: description ?? undefined,
          event_date: event_date ?? undefined,
          location: location ?? undefined,
          is_online: is_online !== undefined ? !!is_online : undefined,
          meeting_url: meeting_url ?? undefined
        })
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.warn('[Events Update Exception - Local fallback used]:', error.message);
      } else if (event) {
        return res.json({
          message: 'Événement mis à jour avec succès (Synchronisé avec Supabase).',
          event
        });
      }
    } catch (dbErr: any) {
      console.warn('[Events Update Blocked]:', dbErr.message);
    }

    if (!updatedLocal && !localExisting) {
      return res.status(404).json({ error: 'Événement introuvable.' });
    }

    return res.json({
      message: 'Événement mis à jour avec succès (Sauvegardé localement).',
      event: updatedLocal
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Delete event - Admin only
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deletedLocal = deleteLocal('events', req.params.id);

    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.warn('[Events Delete Supabase error - local applied]:', error.message);
      }
    } catch (dbErr: any) {
      console.warn('[Events Supabase Delete execution blocked]:', dbErr.message);
    }

    return res.json({ message: 'Événement supprimé avec succès.' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
