import { Request, Response, NextFunction } from 'express';
import { supabase } from '../supabase';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface AuthenticatedRequest extends Request {
  user?: any;
  userRole?: 'student' | 'admin';
}

// Deterministically convert any user ID format into a valid UUID to meet database constraints
export function ensureValidUUID(id: string): string {
  if (!id) return crypto.randomUUID();
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(id)) {
    return id.toLowerCase();
  }
  const hash = crypto.createHash('sha1').update(id).digest('hex');
  const part1 = hash.substring(0, 8);
  const part2 = hash.substring(8, 12);
  const part3 = hash.substring(12, 16);
  const part4 = hash.substring(16, 20);
  const part5 = hash.substring(20, 32);

  return `${part1}-${part2}-${part3}-${part4}-${part5}`.toLowerCase();
}

export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    // For local development and fallback-testing ease when no tokens can be sent
    if (req.headers['x-bypass-auth'] === 'true') {
      const incomingId = (req.headers['x-user-id'] as string) || 'default-user-id';
      const validUUID = ensureValidUUID(incomingId);
      req.user = { id: validUUID, email: 'test@example.com' };
      const roleHeader = req.headers['x-user-role'] as 'student' | 'admin';
      req.userRole = roleHeader === 'admin' ? 'admin' : 'student';

      // Check deactivation status in user_meta.json
      try {
        const metaPath = path.join(process.cwd(), 'uploads', 'user_meta.json');
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          if ((meta[validUUID] && meta[validUUID].is_active === false) || 
              (meta[incomingId] && meta[incomingId].is_active === false)) {
            return res.status(403).json({ error: 'Accès refusé: Votre compte étudiant a été suspendu par l\'administrateur.' });
          }
        }
      } catch (metaErr) {
        console.warn('[Auth Check Blocked] Warning:', metaErr);
      }

      return next();
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Format d\'autorisation incorrect. Utilisez "Bearer <token>"' });
    }

    const token = authHeader.split(' ')[1];
    
    // Validate with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      console.error('[Auth Middleware] Supabase verification error:', error);
      return res.status(401).json({ error: 'Session invalide ou expirée.' });
    }

    req.user = user;

    // Fetch user role from public.users table or Supabase app/user metadata
    let detectedRole: 'student' | 'admin' = 'student';

    if (user.app_metadata?.role === 'admin' || user.user_metadata?.role === 'admin') {
      detectedRole = 'admin';
    } else {
      const { data: profile, error: dbError } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single();

      if (!dbError && profile?.role) {
        detectedRole = (profile.role as 'student' | 'admin') || 'student';
      }
    }

    req.userRole = detectedRole;

    // Check deactivation status in user_meta.json
    try {
      const metaPath = path.join(process.cwd(), 'uploads', 'user_meta.json');
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        if (meta[user.id] && meta[user.id].is_active === false) {
          return res.status(403).json({ error: 'Accès refusé: Votre compte étudiant a été suspendu par l\'administrateur.' });
        }
      }
    } catch (metaErr) {
      console.warn('[Auth Check Blocked] Warning:', metaErr);
    }

    next();
  } catch (err: any) {
    console.error('[Auth Middleware] Server Error:', err);
    return res.status(500).json({ error: 'Erreur interne du serveur lors de l\'authentification' });
  }
};

export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Non authentifié' });
  }
  
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Accès refusé: Réservé aux administrateurs.' });
  }
  
  next();
};
