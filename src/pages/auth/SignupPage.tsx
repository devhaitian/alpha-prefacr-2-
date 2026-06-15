import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Mail, Lock, User, Phone, AlertCircle } from 'lucide-react';

export default function SignupPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEmailConflict, setIsEmailConflict] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setIsEmailConflict(false);

    try {
      // 1. Sign up with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            first_name: formData.firstName.trim(),
            last_name: formData.lastName.trim(),
          }
        }
      });

      if (authError) throw authError;

      // 2. Insert into custom Users table manually
      if (authData.user) {
        const { error: userError } = await supabase.from('users').insert({
          id: authData.user.id,
          first_name: formData.firstName,
          last_name: formData.lastName,
          phone: formData.phone,
          role: 'student'
        });
        
        if (userError && userError.code !== '23505') { 
          // Ignore unique violation if trigger already created it
          console.error("Erreur profile utilisateur:", userError);
        }
      }

      // Auto-bypass OTP verification for seamless signup experience
      try {
        await fetch('/api/auth/bypass-verification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            email: formData.email.trim(),
            id: authData?.user?.id,
            first_name: formData.firstName,
            last_name: formData.lastName,
            phone: formData.phone
          })
        });
      } catch (bypassErr) {
        console.warn('Auto-bypass on signup failed:', bypassErr);
      }

      // Try standard sign-in automatically first
      let loggedIn = false;
      try {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: formData.email.trim(),
          password: formData.password,
        });

        if (!signInError && signInData?.user) {
          loggedIn = true;
        }
      } catch (signInErr) {
        console.warn('Auto signin failed:', signInErr);
      }

      // Bypass sign-in fallback to ensure the UI logs them in no matter what
      if (!loggedIn) {
        try {
          const bypassRes = await fetch('/api/auth/bypass-login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: formData.email.trim() })
          });

          if (bypassRes.ok) {
            const bypassData = await bypassRes.json();
            if (bypassData.success && bypassData.user) {
              localStorage.setItem('bypass_auth_user', JSON.stringify({
                user: bypassData.user,
                role: bypassData.role
              }));
              loggedIn = true;
            }
          }
        } catch (bypassLoginErr) {
          console.warn('Auto bypass login failed:', bypassLoginErr);
        }
      }

      // If logged in, redirect straight to the pre-registration page
      if (loggedIn) {
        window.location.href = '/inscription';
      } else {
        // Fallback to manual login screen redirect if auto sign-in totally fails
        navigate('/login', { 
          state: { 
            email: formData.email.trim(), 
            successMsg: "Votre compte a été créé ! Connectez-vous pour commencer votre pré-inscription." 
          } 
        });
      }
      
    } catch (err: any) {
      console.error("[Signup Error - Exact]:", err);
      const errMsg = err?.message || '';
      if (
        errMsg.includes('User already registered') ||
        errMsg.includes('Email already in use') ||
        errMsg.includes('already been registered')
      ) {
        setError('Cette adresse email est déjà utilisée. Veuillez vous connecter ou utiliser une autre adresse email.');
        setIsEmailConflict(true);
      } else if (errMsg.includes('Password should be at least 6')) {
        setError('Votre mot de passe doit contenir au moins 6 caractères.');
        setIsEmailConflict(false);
      } else {
        setError('Une erreur est survenue. Veuillez réessayer.');
        setIsEmailConflict(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="min-h-screen bg-black-pure flex flex-col justify-center py-12 px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.05)_0%,transparent_75%)] pointer-events-none" />
      
      <div className="absolute top-4 left-4 sm:top-6 sm:left-8">
        <Link 
          to="/" 
          className="inline-flex items-center space-x-2 text-xs font-bold text-gold-primary hover:text-gold-light bg-[#0D1E5A]/60 px-4 py-2 rounded-full border border-gold-primary/30 shadow-sm transition-all"
          id="back-home-btn"
        >
          <span>←</span>
          <span>Retour au site</span>
        </Link>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center relative z-10">
        <Link to="/" className="group transition-transform hover:scale-105 mb-3">
          <img 
            src="https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg" 
            alt="Alpha PREFAC Logo" 
            className="h-16 w-16 md:h-20 md:w-20 rounded-2xl object-cover border border-gold-primary/20 shadow-md"
            referrerPolicy="no-referrer"
          />
        </Link>
        <h2 className="text-center text-3xl font-extrabold text-white font-display">
          Créer un <span className="text-gold-gradient">Compte</span>
        </h2>
        <p className="mt-2 text-center text-xs text-slate-400">
          Rejoignez Alpha PREFAC dès aujourd'hui
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] py-8 px-6 border border-gold-primary/15 shadow-2xl sm:rounded-2xl sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-xl bg-rose-950/40 border border-rose-500/20 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <AlertCircle className="h-5 w-5 text-rose-400" aria-hidden="true" />
                  </div>
                  <div className="ml-3 flex-1">
                    <h3 className="text-xs font-semibold text-rose-300">{error}</h3>
                    {isEmailConflict && (
                      <div className="mt-2 text-xs">
                        <Link
                          to="/login"
                          state={{ email: formData.email }}
                          className="font-bold text-gold-primary hover:text-gold-light underline inline-flex items-center"
                        >
                          Se connecter avec cet email →
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Prénom</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-gold-primary" />
                  </div>
                  <input id="firstName" name="firstName" type="text" required value={formData.firstName} onChange={handleChange} className="focus:ring-1 focus:ring-gold-primary focus:border-gold-primary block w-full pl-10 text-sm border-gold-primary/15 rounded-xl py-3 text-slate-100 bg-[#050D1F] placeholder-slate-500 focus:outline-none transition-all" placeholder="Jean" />
                </div>
              </div>
              <div>
                <label htmlFor="lastName" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Nom</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-gold-primary" />
                  </div>
                  <input id="lastName" name="lastName" type="text" required value={formData.lastName} onChange={handleChange} className="focus:ring-1 focus:ring-gold-primary focus:border-gold-primary block w-full pl-10 text-sm border-gold-primary/15 rounded-xl py-3 text-slate-100 bg-[#050D1F] placeholder-slate-500 focus:outline-none transition-all" placeholder="Dupont" />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Adresse Email</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-gold-primary" />
                </div>
                <input id="email" name="email" type="email" required value={formData.email} onChange={handleChange} className="focus:ring-1 focus:ring-gold-primary focus:border-gold-primary block w-full pl-10 text-sm border-gold-primary/15 rounded-xl py-3 text-slate-100 bg-[#050D1F] placeholder-slate-500 focus:outline-none transition-all" placeholder="etudiant@exemple.com" />
              </div>
            </div>
            
            <div>
              <label htmlFor="phone" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Téléphone (Optionnel)</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone className="h-4 w-4 text-gold-primary" />
                </div>
                <input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} className="focus:ring-1 focus:ring-gold-primary focus:border-gold-primary block w-full pl-10 text-sm border-gold-primary/15 rounded-xl py-3 text-slate-100 bg-[#050D1F] placeholder-slate-500 focus:outline-none transition-all" placeholder="+509 XXXX XXXX" />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Mot de passe</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-gold-primary" />
                </div>
                <input id="password" name="password" type="password" required value={formData.password} onChange={handleChange} className="focus:ring-1 focus:ring-gold-primary focus:border-gold-primary block w-full pl-10 text-sm border-gold-primary/15 rounded-xl py-3 text-slate-100 bg-[#050D1F] placeholder-slate-500 focus:outline-none transition-all" placeholder="••••••••" minLength={6} />
              </div>
            </div>

            <div>
              <button type="submit" disabled={loading} className="w-full flex justify-center py-3 px-4 bg-gold-gradient text-blue-deep font-bold rounded-[12px] shadow-gold-btn text-sm hover:scale-[1.01] active:scale-[0.99] transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                {loading ? 'Création en cours...' : "S'inscrire"}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
             <p className="text-xs text-slate-400">
               Déjà un compte ?{' '}
               <Link to="/login" className="font-bold text-gold-primary hover:text-gold-light transition-colors">
                 Se connecter
               </Link>
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
