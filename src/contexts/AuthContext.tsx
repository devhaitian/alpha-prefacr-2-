import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  role: 'student' | 'admin' | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  role: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'student' | 'admin' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check local bypass session
    const backupAuth = localStorage.getItem('bypass_auth_user');
    if (backupAuth) {
      try {
        const parsed = JSON.parse(backupAuth);
        if (parsed.user) {
          setUser(parsed.user);
          setRole(parsed.role || 'student');
          setSession({
            access_token: '', // Sending blank access_token triggers x-bypass-auth headers in dashboards
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: '',
            user: parsed.user
          } as Session);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn('[AuthContext] Failed parsing bypass session:', err);
      }
    }

    // 2. Fallback to real Supabase session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (localStorage.getItem('bypass_auth_user')) return;

      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserRole(session.user.id, session.user, session.access_token);
      } else {
        setLoading(false);
      }
    });

    // Listen to changes (login, logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (localStorage.getItem('bypass_auth_user')) return;

      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserRole(session.user.id, session.user, session.access_token);
      } else {
        setRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch role from our custom 'users' table or Supabase identity metadata
  const fetchUserRole = async (userId: string, currentUser?: User | null, token?: string) => {
    try {
      // Check if user contains the admin role in metadata or matches the specified admin email
      if (
        currentUser?.app_metadata?.role === 'admin' ||
        currentUser?.user_metadata?.role === 'admin' ||
        currentUser?.email?.toLowerCase().trim() === 'pulsecontactcenter123@gmail.com'
      ) {
        setRole('admin');

        // Fire and forget verification sync to the server API to ensure DB tables sync
        fetch('/api/auth/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token || ''}`
          },
          body: JSON.stringify({
            first_name: currentUser.user_metadata?.first_name || currentUser.email?.split('@')[0] || 'Admin',
            last_name: currentUser.user_metadata?.last_name || 'Prefac',
            phone: currentUser.user_metadata?.phone || '',
            role: 'admin',
            email: currentUser.email
          })
        }).catch((err) => {
          console.warn('[Sync Admin Role Warning - Non-fatal]:', err);
        });

        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', userId)
        .single();
      
      if (!error && data) {
        setRole(data.role as 'student' | 'admin');
      } else {
        setRole('student'); // Default fallback
      }
    } catch (e) {
      console.error('Error fetching role:', e);
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    localStorage.removeItem('bypass_auth_user');
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, role, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
