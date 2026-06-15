import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { ShieldCheck, AlertCircle, CheckCircle } from 'lucide-react';

export default function OTPVerificationPage() {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || '';

  useEffect(() => {
    if (!email) {
      navigate('/login');
    }
  }, [email, navigate]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'signup' // Could also be 'recovery' or 'magiclink' depending on flow
      });

      if (error) throw error;
      
      // Successfully authenticated
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Code invalide ou expiré');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
      });
      if (error) throw error;
      setMessage("Un nouveau code a été envoyé.");
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi du code');
    } finally {
      setLoading(false);
    }
  };

  const handleBypassOTP = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const bypassRes = await fetch('/api/auth/bypass-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      if (bypassRes.ok) {
        const bypassData = await bypassRes.json();
        if (bypassData.success && bypassData.user) {
          localStorage.setItem('bypass_auth_user', JSON.stringify({
            user: bypassData.user,
            role: bypassData.role
          }));
          
          window.location.href = bypassData.role === 'admin' ? '/admin/dashboard' : '/dashboard';
          return;
        }
      }
      throw new Error('Le contournement OTP a échoué.');
    } catch (err: any) {
      setError("Erreur de contournement OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black-pure flex flex-col justify-center py-12 px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.05)_0%,transparent_75%)] pointer-events-none" />
      
      <div className="absolute top-4 left-4 sm:top-6 sm:left-8">
        <button 
          onClick={() => navigate('/')}
          className="inline-flex items-center space-x-2 text-xs font-bold text-gold-primary hover:text-gold-light bg-[#0D1E5A]/60 px-4 py-2 rounded-full border border-gold-primary/30 shadow-sm transition-all cursor-pointer"
          id="back-home-btn"
        >
          <span>←</span>
          <span>Retour au site</span>
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center relative z-10">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white font-display">
          Vérification <span className="text-gold-gradient">Alpha</span>
        </h2>
        <p className="mt-2 text-center text-xs text-slate-400">
          Entrez le code envoyé à <span className="font-bold text-slate-200">{email}</span>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] py-8 px-6 border border-gold-primary/15 shadow-2xl sm:rounded-2xl sm:px-10">
          <form className="space-y-6" onSubmit={handleVerify}>
            {error && (
              <div className="rounded-xl bg-rose-950/40 border border-rose-500/20 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <AlertCircle className="h-5 w-5 text-rose-400" aria-hidden="true" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-xs font-semibold text-rose-300">{error}</h3>
                  </div>
                </div>
              </div>
            )}
            
            {message && (
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/20 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <CheckCircle className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-xs font-semibold text-emerald-300">{message}</h3>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="otp" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 text-center">
                Code à 6 chiffres
              </label>
              <div className="mt-4 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <ShieldCheck className="h-5 w-5 text-gold-primary" aria-hidden="true" />
                </div>
                <input
                  id="otp"
                  name="otp"
                  type="text"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="focus:ring-1 focus:ring-gold-primary focus:border-gold-primary block w-full pl-10 text-center text-2xl tracking-widest sm:text-lg border-gold-primary/15 rounded-xl py-4 border font-mono text-white bg-[#050D1F] focus:outline-none transition-all"
                  placeholder="000000"
                  maxLength={6}
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full flex justify-center py-3 px-4 bg-gold-gradient text-blue-deep font-bold rounded-[12px] shadow-gold-btn text-sm hover:scale-[1.01] active:scale-[0.99] transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? 'Vérification...' : 'Valider'}
              </button>
            </div>
          </form>

          <div className="mt-6 flex flex-col space-y-3 text-center">
             <button 
               type="button"
               onClick={handleBypassOTP}
               disabled={loading}
               className="w-full flex justify-center py-3 px-4 border border-gold-primary/20 hover:border-gold-primary/40 rounded-[12px] text-xs font-bold text-gold-primary hover:text-gold-light bg-black-pure/40 transition-all focus:outline-none cursor-pointer"
               id="skip-otp-btn"
             >
               Passer la validation (Bypass OTP) →
             </button>
             <button 
               type="button"
               onClick={handleResendOTP}
               disabled={loading}
               className="text-xs font-bold text-slate-400 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
             >
               Renvoyer le code OTP
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
