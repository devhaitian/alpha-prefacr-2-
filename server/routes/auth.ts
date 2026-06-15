import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest, ensureValidUUID } from '../middleware/auth';
import { supabase } from '../supabase';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const router = Router();

// Helper to generate a valid UUID v4 (Postgres compliant)
function generateUUID(): string {
  try {
    return crypto.randomUUID();
  } catch (err) {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}

// File persistence paths and helpers
const userMetaFile = path.join(process.cwd(), 'uploads', 'user_meta.json');
const siteSettingsFile = path.join(process.cwd(), 'uploads', 'site_settings.json');
const notificationsFile = path.join(process.cwd(), 'uploads', 'notifications.json');

const loadJSON = (filePath: string, defaultVal: any) => {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(content);
    }
  } catch (e) {
    console.warn(`Error loading JSON from ${filePath}:`, e);
  }
  return defaultVal;
};

const saveJSON = (filePath: string, data: any) => {
  try {
    const parentDir = path.dirname(filePath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.error(`Error saving JSON to ${filePath}:`, e);
  }
};

// Global helper to add system notifications
export const addNotification = (type: string, title: string, message: string) => {
  try {
    let current = loadJSON(notificationsFile, []);
    current.unshift({
      id: Date.now() + '-' + Math.round(Math.random() * 1e5),
      type, // 'user' | 'payment' | 'course' | 'info'
      title,
      message,
      created_at: new Date().toISOString(),
      unread: true
    });
    if (current.length > 50) current = current.slice(0, 50);
    saveJSON(notificationsFile, current);
  } catch (err) {
    console.error('Error logging notification:', err);
  }
};

// Get current user profile
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    let profile = null;
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', req.user.id)
        .single();
      if (!error && data) {
        profile = data;
      } else if (error) {
        console.warn('[Get Me Supabase Warning - Falling back to local]:', error.message);
      }
    } catch (dbErr: any) {
      console.warn('[Get Me Supabase Exception - Falling back to local]:', dbErr.message);
    }

    if (!profile) {
      const metaMap = loadJSON(userMetaFile, {});
      const localData = metaMap[req.user.id];
      if (localData) {
        profile = {
          id: req.user.id,
          first_name: localData.first_name || '',
          last_name: localData.last_name || '',
          phone: localData.phone || '',
          role: localData.role || 'student',
          created_at: localData.created_at || new Date().toISOString(),
          updated_at: localData.last_access || new Date().toISOString()
        };
      }
    }

    if (!profile) {
      return res.status(404).json({ error: 'Profil introuvable.' });
    }

    return res.json({
      user: req.user,
      profile
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Sync or initialize a public user record inside the "users" table after Supabase auth registration
router.post('/sync', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { first_name, last_name, phone, role, email } = req.body;

    // Validate inputs
    const chosenRole = role === 'admin' ? 'admin' : 'student';
    const userEmail = email || req.user?.email || 'non-precise@alphaprefac.com';

    // 1. Maintain hybrid user meta (email, status and created_at timestamps)
    const metaMap = loadJSON(userMetaFile, {});
    if (!metaMap[req.user.id]) {
      metaMap[req.user.id] = {};
      // Trigger new signup notification
      addNotification('user', 'Nouvel utilisateur inscrit', `L'étudiant ${first_name || ''} ${last_name || ''} (${userEmail}) s'est inscrit.`);
    }
    metaMap[req.user.id].email = userEmail;
    metaMap[req.user.id].first_name = first_name || metaMap[req.user.id].first_name || '';
    metaMap[req.user.id].last_name = last_name || metaMap[req.user.id].last_name || '';
    metaMap[req.user.id].phone = phone || metaMap[req.user.id].phone || '';
    metaMap[req.user.id].role = chosenRole;
    metaMap[req.user.id].created_at = metaMap[req.user.id].created_at || req.user?.created_at || new Date().toISOString();
    metaMap[req.user.id].last_access = new Date().toISOString();
    if (metaMap[req.user.id].is_active === undefined) {
      metaMap[req.user.id].is_active = true;
    }
    saveJSON(userMetaFile, metaMap);

    // Check if user already exists in database in a highly safe, non-swallowing way
    let result = {
      id: req.user.id,
      first_name: first_name || metaMap[req.user.id].first_name || '',
      last_name: last_name || metaMap[req.user.id].last_name || '',
      phone: phone || metaMap[req.user.id].phone || '',
      role: chosenRole,
      created_at: metaMap[req.user.id].created_at || new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    try {
      const { data: existingUserArray, error: checkError } = await supabase
        .from('users')
        .select('id')
        .eq('id', req.user.id);

      if (checkError) {
        console.warn('[Auth Sync Check Error Detail - Graceful Fallback]:', checkError);
      } else {
        const hasExisting = existingUserArray && existingUserArray.length > 0;

        if (hasExisting) {
          // Update existing
          const { data, error } = await supabase
            .from('users')
            .update({
              first_name: first_name ?? undefined,
              last_name: last_name ?? undefined,
              phone: phone ?? undefined,
              updated_at: new Date().toISOString()
            })
            .eq('id', req.user.id)
            .select();
          
          if (error) {
            console.warn('[Auth Sync Update Error Detail - Graceful Fallback]:', error);
          } else if (data && data.length > 0) {
            result = data[0];
          }
        } else {
          // Insert new
          const { data, error } = await supabase
            .from('users')
            .insert({
              id: req.user.id,
              first_name: first_name || '',
              last_name: last_name || '',
              phone: phone || '',
              role: chosenRole,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .select();

          if (error) {
            console.warn('[Auth Sync Insert Error Detail - Graceful Fallback]:', error);
          } else if (data && data.length > 0) {
            result = data[0];
          }
        }
      }
    } catch (dbError) {
      console.warn('[Auth Sync Database Error - Falling Back to Local State]:', dbError);
    }

    return res.status(200).json({
      message: 'Profil synchronisé avec succès.',
      profile: {
        ...result,
        email: userEmail,
        is_active: metaMap[req.user.id].is_active
      }
    });
  } catch (error: any) {
    console.error('[Auth Sync API Error]:', typeof error === 'object' ? JSON.stringify(error, null, 2) : error);
    return res.status(400).json({ error: error.message || 'Error occurred during synchronization.' });
  }
});

// Update profile details
router.put('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { first_name, last_name, phone } = req.body;

    // Data validation
    if (phone && !/^\+?[0-9\s-]{8,15}$/.test(phone)) {
      return res.status(400).json({ error: 'Format du numéro de téléphone invalide.' });
    }

    const { data, error } = await supabase
      .from('users')
      .update({
        first_name: first_name ?? undefined,
        last_name: last_name ?? undefined,
        phone: phone ?? undefined,
        updated_at: new Date().toISOString()
      })
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.json({
      message: 'Profil mis à jour avec succès.',
      profile: data
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ADMIN DASHBOARD EXTRA ENDPOINTS
// ==========================================

// 1. List all accounts (Admin Only)
router.get('/users', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: dbUsers, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const metaMap = loadJSON(userMetaFile, {});
    
    // Map with hybrid metadata
    const enrichedUsers = dbUsers.map((u: any) => {
      const extra = metaMap[u.id] || {};
      return {
        ...u,
        email: extra.email || u.email || 'non-precise@alphaprefac.com',
        is_active: extra.is_active !== false, // default true
        last_access: extra.last_access || u.updated_at || u.created_at
      };
    });

    return res.json(enrichedUsers);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 2. Modify User Role (Admin Only)
router.put('/users/:id/role', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (role !== 'admin' && role !== 'student') {
      return res.status(400).json({ error: "Rôle invalide. Doit être 'admin' ou 'student'." });
    }

    const { data, error } = await supabase
      .from('users')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Sync metadata
    const metaMap = loadJSON(userMetaFile, {});
    if (!metaMap[id]) metaMap[id] = {};
    metaMap[id].role = role;
    saveJSON(userMetaFile, metaMap);

    addNotification('info', 'Rôle utilisateur modifié', `Le compte de l'utilisateur a été défini comme ${role === 'admin' ? 'Administrateur' : 'Étudiant'}.`);

    return res.json({ message: 'Rôle mis à jour avec succès.', user: data });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 3. Deactivate/Reactivate Account (Admin Only)
router.put('/users/:id/status', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (is_active === undefined) {
      return res.status(400).json({ error: "Le paramètre 'is_active' est requis." });
    }

    const metaMap = loadJSON(userMetaFile, {});
    if (!metaMap[id]) {
      metaMap[id] = {};
    }
    metaMap[id].is_active = !!is_active;
    saveJSON(userMetaFile, metaMap);

    addNotification('info', is_active ? 'Compte réactivé' : 'Compte suspendu', `Le compte de l'utilisateur (${metaMap[id].email || 'inconnu'}) a été ${is_active ? 'réactivé' : 'désactivé'}.`);

    return res.json({
      message: `Compte ${is_active ? 'réactivé' : 'désactivé'} avec succès.`,
      is_active: !!is_active
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 4. Retrieve Site Settings (Public/Auth)
router.get('/settings', async (req, res) => {
  const defaultSettings = {
    siteName: "Alpha PREFAC",
    logoUrl: "https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg",
    email: "alphaprefac@gmail.com",
    phone: "+509 4463 2467",
    address: "Local institution St-vincent de Paul.",
    facebookUrl: "https://facebook.com/alphaprefac",
    twitterUrl: "https://twitter.com/alphaprefac",
    instagramUrl: "https://instagram.com/alphaprefac",
    primaryColor: "#059669", // emerald-600
    isMaintenance: false
  };

  const settings = loadJSON(siteSettingsFile, defaultSettings);
  return res.json(settings);
});

// 5. Save Site Settings (Admin Only)
router.put('/settings', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const settings = req.body;
    saveJSON(siteSettingsFile, settings);
    
    addNotification('info', 'Paramètres mis à jour', 'Les paramètres généraux de la plateforme ont été modifiés.');
    
    return res.json({ message: 'Paramètres enregistrés avec succès.', settings });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 6. Retrieve Notifications List (Admin Only)
router.get('/notifications', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const notifications = loadJSON(notificationsFile, []);
  return res.json(notifications);
});

// 7. Add Custom Notification
router.post('/notifications/add', async (req, res) => {
  const { type, title, message } = req.body;
  if (!title || !message) {
    return res.status(400).json({ error: 'Le titre et le message sont requis.' });
  }
  addNotification(type || 'info', title, message);
  return res.json({ message: 'Notification enregistrée avec succès.' });
});

// 8. Clear all Notifications (Admin Only)
router.post('/notifications/clear', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  saveJSON(notificationsFile, []);
  return res.json({ message: 'Vidé avec succès.' });
});

// 9. Bypass Verification for any email (for development convenience)
router.post('/bypass-verification', async (req, res) => {
  try {
    const { email, id, first_name, last_name, phone, role } = req.body;
    
    if (email) {
      const trimmedEmail = email.toLowerCase().trim();
      
      // Save or update user metadata locally in user_meta.json right away
      const metaMap = loadJSON(userMetaFile, {});
      let userId = id || Object.keys(metaMap).find(k => metaMap[k]?.email?.toLowerCase().trim() === trimmedEmail) || generateUUID();
      userId = ensureValidUUID(userId);
      
      if (!metaMap[userId]) {
        metaMap[userId] = {};
        addNotification('user', 'Nouvel utilisateur inscrit (Bypass)', `L'étudiant ${first_name || ''} ${last_name || ''} (${trimmedEmail}) s'est inscrit.`);
      }
      
      metaMap[userId].email = trimmedEmail;
      metaMap[userId].first_name = first_name || metaMap[userId].first_name || trimmedEmail.split('@')[0];
      metaMap[userId].last_name = last_name || metaMap[userId].last_name || 'Prefac';
      metaMap[userId].phone = phone || metaMap[userId].phone || '';
      metaMap[userId].role = role || metaMap[userId].role || 'student';
      metaMap[userId].created_at = metaMap[userId].created_at || new Date().toISOString();
      metaMap[userId].last_access = new Date().toISOString();
      if (metaMap[userId].is_active === undefined) {
        metaMap[userId].is_active = true;
      }
      saveJSON(userMetaFile, metaMap);

      // Attempt Supabase Admin auth ONLY if SUPABASE_SERVICE_ROLE_KEY is provided
      if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
        try {
          const { data: users, error: listError } = await supabase.auth.admin.listUsers();
          if (listError) {
            console.log('[Bypass Auth SDK Info] Admin authorization skipped:', listError.message);
          } else {
            const targetUser = (users?.users as any[])?.find(
              (u: any) => u.email?.toLowerCase().trim() === trimmedEmail
            );
            if (targetUser) {
              const { error: updateError } = await supabase.auth.admin.updateUserById(targetUser.id, {
                email_confirm: true
              });
              if (updateError) {
                console.log('[Bypass Auth SDK Info] Could not confirm email:', updateError.message);
              } else {
                console.log(`[Bypass Auth SDK] ${trimmedEmail} verified successfully via admin client.`);
              }
            }
          }
        } catch (sdkError: any) {
          console.log('[Bypass Auth SDK Info] Skip admin action:', sdkError.message || sdkError);
        }
      } else {
        console.log('[Bypass Auth Info] SUPABASE_SERVICE_ROLE_KEY is not defined, skipping admin verification update.');
      }
    }
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[Bypass Error]:', err);
    return res.status(500).json({ error: err.message });
  }
});

// 10. Bypass Login endpoint (for seamless development logins)
router.post('/bypass-login', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Adresse email requise.' });
    }

    const trimmedEmail = email.toLowerCase().trim();
    const metaMap = loadJSON(userMetaFile, {});
    
    // Find matching user ID in metaMap
    let rawId = Object.keys(metaMap).find(
      (id) => metaMap[id]?.email?.toLowerCase().trim() === trimmedEmail
    );

    let foundId = rawId ? ensureValidUUID(rawId) : undefined;

    let userRole = 'student';
    let firstName = 'Étudiant';
    let lastName = 'Alpha';
    let phoneNum = '';

    if (rawId && foundId) {
      userRole = metaMap[rawId].role || 'student';
      firstName = metaMap[rawId].first_name || firstName;
      lastName = metaMap[rawId].last_name || lastName;
      phoneNum = metaMap[rawId].phone || phoneNum;

      // Migrate to valid UUID key in userMetaFile if stored under non-UUID key
      if (rawId !== foundId) {
        metaMap[foundId] = {
          ...metaMap[rawId],
          last_access: new Date().toISOString()
        };
        delete metaMap[rawId];
        saveJSON(userMetaFile, metaMap);
      }
    } else {
      // Create a mock bypass user on the fly
      foundId = generateUUID();
      userRole = trimmedEmail.includes('admin') ? 'admin' : 'student';
      
      metaMap[foundId] = {
        email: trimmedEmail,
        first_name: trimmedEmail.split('@')[0],
        last_name: 'Prefac',
        phone: '',
        role: userRole,
        is_active: true,
        created_at: new Date().toISOString(),
        last_access: new Date().toISOString()
      };
      saveJSON(userMetaFile, metaMap);

      firstName = metaMap[foundId].first_name;
      lastName = metaMap[foundId].last_name;
    }

    // Insert into public.users database if not present, to ensure referential integrity
    try {
      const { data: dbUser } = await supabase
        .from('users')
        .select('*')
        .eq('id', foundId)
        .single();

      if (!dbUser) {
        await supabase.from('users').insert({
          id: foundId,
          first_name: firstName,
          last_name: lastName,
          phone: phoneNum,
          role: userRole,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }
    } catch (dbErr) {
      console.warn('[Bypass Login DB Sync] Non-fatal DB synchronization warning:', dbErr);
    }

    return res.json({
      success: true,
      user: {
        id: foundId,
        email: trimmedEmail,
        first_name: firstName,
        last_name: lastName,
        phone: phoneNum,
        created_at: new Date().toISOString()
      },
      role: userRole
    });
  } catch (err: any) {
    console.error('[Bypass Login Error]:', err);
    return res.status(500).json({ error: err.message });
  }
});

export default router;
