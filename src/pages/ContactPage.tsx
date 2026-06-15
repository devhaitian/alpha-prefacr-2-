import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import { useSettings } from '../hooks/useSettings';
import { 
  Mail, 
  MapPin, 
  Phone, 
  Send, 
  CheckCircle, 
  Clock, 
  Sparkles, 
  Users, 
  HelpCircle 
} from 'lucide-react';

export default function ContactPage() {
  const { settings } = useSettings();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'orientation',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Simulate sending email / contact form
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      setFormData({
        name: '',
        email: '',
        subject: 'orientation',
        message: ''
      });
    }, 1200);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div className="min-h-screen bg-black-pure font-sans text-slate-100 pt-24 pb-16">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header section */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-[#0D1E5A]/60 border border-gold-primary/30 text-gold-primary text-xs font-mono font-medium tracking-wide mb-4 rounded-full">
            <Mail className="h-3.5 w-3.5" />
            <span>COMMUNICATION DIRECTE</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold font-display text-white mb-4">
            Contactez <span className="text-gold-gradient font-black">l'Équipe</span>
          </h1>
          <div className="separator-gold" />
          <p className="text-slate-300 text-base max-w-xl mx-auto">
            Une question sur la prochaine cohorte, les modes de paiement ou les cours ? Écris-nous directement.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-12 max-w-6xl mx-auto">
          {/* Physical Coordinate side-card */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-3xl p-6 sm:p-8 border border-gold-primary/15 hover:border-gold-primary/30 transition-all duration-300 space-y-8">
              <h3 className="text-xl font-bold text-white font-display">Informations Générales</h3>
              
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-gold-primary/10 rounded-xl text-gold-primary shrink-0 border border-gold-primary/10">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wide">Bureau Secrétariat</h4>
                  <p className="text-slate-100 font-medium text-sm sm:text-base mt-0.5">{settings?.telephone || "+509 4463-2467"}</p>
                  <p className="text-slate-400 text-xs mt-1">Lundi au Vendredi - 8h00 à 16h00</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-3 bg-gold-primary/10 rounded-xl text-gold-primary shrink-0 border border-gold-primary/10">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wide">Adresse Courriel</h4>
                  <p className="text-slate-100 font-medium text-sm sm:text-base mt-0.5">{settings?.email || "alphaprefac@gmail.com"}</p>
                  <p className="text-slate-400 text-xs mt-1">Réponse assurée sous 24h</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-3 bg-gold-primary/10 rounded-xl text-gold-primary shrink-0 border border-gold-primary/10">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wide">Siège d'Enseignement</h4>
                  <p className="text-slate-100 font-medium text-sm sm:text-base mt-1 leading-relaxed">
                    {settings?.adresse || "Local institution St-vincent de Paul."}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Helper F.A.Q. banner */}
            <div className="bg-gradient-to-br from-[#0D1E5A] to-[#1B3A8F] rounded-3xl p-6 sm:p-8 border border-gold-primary/20 hover:border-gold-primary/40 transition-colors duration-300">
              <div className="flex items-center space-x-2 text-gold-primary mb-3 font-semibold text-sm">
                <HelpCircle className="h-4 w-4" />
                <span>Orientation Immédiate</span>
              </div>
              <p className="text-slate-200 text-xs leading-relaxed mb-4">
                Vous voulez découvrir comment télécharger votre reçu après un paiement par MonCash ou virement bancaire ? Connectez-vous et accédez à l'onglet "Paiements" de votre espace.
              </p>
            </div>
          </div>

          {/* Interactive contact form */}
          <div className="lg:col-span-2">
            <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-3xl p-6 sm:p-10 border border-gold-primary/15 shadow-xl">
              
              {success ? (
                <div className="py-12 text-center" id="contact-success-wrap">
                  <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full mb-4">
                    <CheckCircle className="h-10 w-10" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold font-display text-white mb-2">Message envoyé avec succès!</h2>
                  <p className="text-slate-400 text-sm sm:text-base max-w-md mx-auto mb-6">
                    Merci pour votre intérêt. Les conseillers d'Alpha PREFAC ont bien reçu votre demande et vous répondront très rapidement.
                  </p>
                  <button
                    onClick={() => setSuccess(false)}
                    className="px-6 py-2.5 bg-gold-gradient text-blue-deep font-bold rounded-[12px] text-xs sm:text-sm tracking-wide transition-all shadow-gold-btn hover:scale-[1.02]"
                  >
                    Envoyer un nouveau message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6" id="contact-form">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="name" className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-sans">Nom Complet</label>
                      <input
                        type="text"
                        name="name"
                        id="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Emile Saint-Lot"
                        className="w-full px-4 py-3 bg-[#050D1F]/80 border border-gold-primary/15 rounded-xl border border-gold-primary/15 focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 text-slate-100 placeholder-slate-500 text-sm focus:outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-sans">Adresse Email</label>
                      <input
                        type="email"
                        name="email"
                        id="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="emile@exemple.com"
                        className="w-full px-4 py-3 bg-[#050D1F]/80 border border-gold-primary/15 rounded-xl border border-gold-primary/15 focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 text-slate-100 placeholder-slate-500 text-sm focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="subject" className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-sans">Sujet de la demande</label>
                    <select
                      name="subject"
                      id="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-[#050D1F] border border-gold-primary/15 rounded-xl focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 text-slate-200 text-sm focus:outline-none appearance-none"
                    >
                      <option value="orientation" className="bg-[#050D1F]">Orientation Académique & Cohortes</option>
                      <option value="billing" className="bg-[#050D1F]">Facturation, Frais de Scolarité & MonCash</option>
                      <option value="corporate" className="bg-[#050D1F]">Entretiens d'Admission & Concours Blancs</option>
                      <option value="support" className="bg-[#050D1F]">Problème Technique & Compte Membre</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-sans">Votre message</label>
                    <textarea
                      name="message"
                      id="message"
                      required
                      rows={5}
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Comment s'organisent les entraînements en présentiel pour le concours de médecine ?"
                      className="w-full px-4 py-3 bg-[#050D1F]/80 border border-gold-primary/15 rounded-xl focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 text-slate-100 placeholder-slate-500 text-sm focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full flex items-center justify-center space-x-2 px-6 py-4 bg-gold-gradient text-blue-deep font-bold rounded-[12px] hover:scale-[1.02] active:scale-[0.99] disabled:opacity-50 transition-all duration-300 shadow-gold-btn"
                      id="submit-contact"
                    >
                      {loading ? (
                        <span>Envoi en cours...</span>
                      ) : (
                        <>
                          <span>Envoyer ma Demande</span>
                          <Send className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
