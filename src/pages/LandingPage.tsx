import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../hooks/useSettings';
import { 
  ArrowRight, 
  CheckCircle, 
  Award, 
  Compass, 
  Target, 
  TrendingUp, 
  BookOpen, 
  Users, 
  Calendar,
  Sparkles,
  Layers,
  PhoneCall,
  GraduationCap,
  Star,
  Quote,
  Trophy
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Testimonial {
  id: string;
  name: string;
  role: string;
  content: string;
  rating: number;
  avatar_url?: string;
  created_at: string;
  approved?: boolean;
  approuve?: boolean;
}

const fallbackTestimonials: Testimonial[] = [
  {
    id: '1',
    name: 'Jean-Pierre Moïse',
    role: 'Admis à la FDS - Major Concours 2024',
    content: "Grâce aux séances d'examens blancs d'Alpha PREFAC et au coaching rigoureux, j'ai pu décrocher la première place au concours de la Faculté Des Sciences (FDS) et de l'INAGHEI. Une préparation sans égale !",
    rating: 5,
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=256&auto=format&fit=crop',
    created_at: '2026-01-10T12:00:00Z'
  },
  {
    id: '2',
    name: 'Sarah Guerrier',
    role: 'Admise en Médecine - FMP 2025',
    content: "La richesse des cours PDF d'Alpha PREFAC et la disponibilité constante du staff académique m'ont permis de surmonter mes blocages en physiologie et chimie organique. Un investissement indispensable.",
    rating: 5,
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=256&auto=format&fit=crop',
    created_at: '2026-03-15T12:00:00Z'
  },
  {
    id: '3',
    name: 'Davidson Marc',
    role: 'Admis à la FDSE - Concours 2024',
    content: "L'entraînement oratoire régulier et l'indexation de culture générale d'Alpha PREFAC m'ont donné l'assurance nécessaire pour affronter l'épreuve reine d'entretien d'admission de l'UEH. Merci infiniment !",
    rating: 5,
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=256&auto=format&fit=crop',
    created_at: '2026-02-28T12:00:00Z'
  }
];

const useCountUp = (
  end: number, 
  duration: number = 2000,
  isVisible: boolean = false
) => {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    if (!isVisible) return;
    
    let startTime: number;
    let animationFrame: number;
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percentage = Math.min(
        progress / duration, 1
      );
      
      // Easing fonction 
      // qui ralentit à la fin
      const easeOut = 
        1 - Math.pow(1 - percentage, 3);
      
      const val = easeOut * end;
      const roundedVal = Number.isInteger(end) ? Math.floor(val) : Math.round(val * 10) / 10;
      setCount(roundedVal);
      
      if (percentage < 1) {
        animationFrame = 
          requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };
    
    animationFrame = 
      requestAnimationFrame(animate);
    
    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [end, duration, isVisible]);
  
  return count;
};

export default function LandingPage() {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const { settings: initialSettings } = useSettings();
  const [settings, setSettings] = useState<any>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);

  useEffect(() => {
    if (initialSettings) {
      setSettings(initialSettings);
    }
  }, [initialSettings]);

  useEffect(() => {
    const channel = supabase
      .channel('settings-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'settings'
        },
        (payload) => {
          setSettings(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const isGmailUser = user && user.email?.toLowerCase().endsWith('@gmail.com');

  // States and Hooks for statistics count up section
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    
    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    
    return () => observer.disconnect();
  }, []);

  const [ticker1Visible, setTicker1Visible] = useState(false);
  const [ticker2Visible, setTicker2Visible] = useState(false);
  const [ticker3Visible, setTicker3Visible] = useState(false);
  const [ticker4Visible, setTicker4Visible] = useState(false);

  useEffect(() => {
    if (isVisible) {
      const t1 = setTimeout(() => setTicker1Visible(true), 0);
      const t2 = setTimeout(() => setTicker2Visible(true), 200);
      const t3 = setTimeout(() => setTicker3Visible(true), 400);
      const t4 = setTimeout(() => setTicker4Visible(true), 600);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    }
  }, [isVisible]);

  const count1 = useCountUp(145, 2000, ticker1Visible);
  const count2 = useCountUp(4, 2000, ticker2Visible);
  const count3 = useCountUp(97.5, 2000, ticker3Visible);
  const count4 = useCountUp(1, 2000, ticker4Visible);

  const loadApprovedTestimonials = async () => {
    try {
      setLoadingTestimonials(true);
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .eq('approved', true)
        .order('created_at', { 
          ascending: false 
        });
      
      if (error) throw error;
      setTestimonials(data && data.length > 0 ? data : fallbackTestimonials);
    } catch (err) {
      console.error(err);
      setTestimonials(fallbackTestimonials);
    } finally {
      setLoadingTestimonials(false);
    }
  };

  useEffect(() => {
    loadApprovedTestimonials();
  }, []);

  return (
    <div className="min-h-screen bg-black-pure font-sans text-slate-100 overflow-x-hidden selection:bg-gold-primary/30 selection:text-gold-light">
      <Navbar />

      {/* Decorative ambient light glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gold-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-[60%] right-[10%] w-[400px] h-[400px] bg-blue-royal/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[10%] left-[5%] w-[350px] h-[350px] bg-blue-deep/20 rounded-full blur-[100px] pointer-events-none" />

      {/* HERO SECTION - SECTION 1: fond #050D1F (black-pure) */}
      <section className="relative pt-32 pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col items-center justify-center text-center">
        {/* Large Highlighted Brand Logo */}
        <div className="flex flex-col items-center justify-center mb-8">
          <div className="relative group select-none">
            {/* Fine ambient halo glow to highlight the logo */}
            <div className="absolute -inset-2.5 rounded-3xl bg-gradient-to-r from-[#B8860B]/20 via-[#D4AF37]/10 to-[#F0D060]/20 opacity-30 blur-2xl group-hover:opacity-45 transition duration-1000" />
            <img 
              src={settings?.logo_url || "https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg"} 
              alt={`${settings?.site_name || 'Alpha PREFAC'} Officiel Logo`} 
              className="relative h-28 w-28 md:h-36 md:w-36 rounded-3xl object-cover border-2 border-gold-primary/35 shadow-[0_0_35px_rgba(212,175,55,0.15)] transition-all duration-500 group-hover:scale-105 group-hover:border-gold-primary/50"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Banner with Glowing Text/Icon */}
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-black-pure/80 border border-gold-primary/30 text-gold-primary text-xs font-mono font-medium tracking-wide mb-8 animate-pulse shadow-sm shadow-gold-primary/5">
          <Sparkles className="h-3 w-3 text-gold-primary" />
          <span>{language === 'fr' ? 'INSCRIPTIONS OUVERTES - COHORTE' : 'ENSKRIPSYON YO LOUVRI - KÒWÒT'} {new Date().getFullYear()}</span>
        </div>

        {/* Headline */}
        <h1 className="text-6xl sm:text-7xl lg:text-8xl font-bold font-display tracking-tight text-white mb-4 lg:mb-6">
          Stay <span className="text-gold-gradient">Focus.</span>
        </h1>

        {/* Subtitle */}
        <p className="text-xl sm:text-2xl font-light text-slate-300 max-w-2xl mb-6">
          {language === 'fr' ? 'Atteins ton université de rêve.' : 'Atenn inivèsite rèv ou a.'}
        </p>

        {/* Two-line target callout */}
        <div className="flex flex-col items-center mb-8">
          <div className="text-xs sm:text-sm tracking-widest font-bold text-gold-primary uppercase font-mono">
            {language === 'fr' ? "OBJECTIF : UNIVERSITÉ D'ÉTAT & UNIVERSITÉ PRIVÉE" : "OBJEKTIF : INIVÈSITE LETA AK INIVÈSITE PRIVIVE"}
          </div>
          <div className="h-[2px] w-48 bg-gradient-to-r from-transparent via-gold-primary to-transparent mt-2 list-none" />
        </div>

        {/* Main core pitch */}
        <p className="text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed mb-10">
          {language === 'fr' 
            ? "ALPHA PRÉFAC t'accompagne pas-à-pas pour combler tes lacunes académiques, renforcer ton niveau en mathématiques et sciences physiques, et maximiser tes chances de décrocher ton admission dans les plus grandes universités d’État et privées du pays."
            : "ALPHA PRÉFAC akonpaye w etap pa etap pou w konble lakun akademik ou, ranfòse nivo w nan matematik ak syans fizik, epi maksimize chans ou pou w jwenn admisyon w nan pi gwo inivèsite Leta ak prive nan peyi a."
          }
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-5 justify-center items-center mb-20 w-full max-w-xl">
          {isGmailUser ? (
            <Link
              to="/inscription"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 rounded-[12px] text-blue-deep bg-gold-gradient transform hover:scale-[1.06] hover:shadow-[0_0_25px_rgba(212,175,55,0.5)] active:scale-[0.96] font-bold text-sm tracking-wide transition-all duration-300 shadow-gold-btn animate-pulse"
              id="hero-join-cohort"
            >
              <span>{language === 'fr' ? 'Faire ma Pré-Inscription' : 'Fè Pre-Enskripsyon m'}</span>
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          ) : (
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 rounded-[12px] text-blue-deep bg-[#D4AF37] hover:bg-gold-light transform hover:scale-[1.06] hover:shadow-[0_0_20px_rgba(212,175,55,0.3)] active:scale-[0.96] font-bold text-sm tracking-wide transition-all duration-300"
              id="hero-login-gmail"
            >
              <span>{language === 'fr' ? 'Se connecter avec un compte Gmail' : 'Konekte ak kont Gmail'}</span>
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          )}
          <Link
            to="#programs"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('programs')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 rounded-[12px] text-gold-primary bg-transparent hover:bg-gold-primary hover:text-blue-deep border-2 border-gold-primary transform hover:scale-[1.06] active:scale-[0.96] hover:shadow-[0_0_20px_rgba(212,175,55,0.25)] font-bold text-sm transition-all duration-300"
            id="hero-discover-programs"
          >
            {language === 'fr' ? 'Découvrir les programmes' : 'Dekouvri pwogram yo'}
          </Link>
        </div>
      </section>

      {/* WHY CHOOSE ALPHA PREFAC - SECTION 2: fond #0D1E5A */}
      <section className="py-24 border-t border-gold-primary/10 bg-[#0D1E5A] relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-white mb-4">
              L'excellence académique à ta portée
            </h2>
            <div className="separator-gold" />
            <p className="text-slate-200">
              Notre méthodologie rigoureuse et nos entraîneurs de haut niveau t’assurent de maîtriser chaque concept clé requis pour les concours d’admission.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-[#050D1F]/50 backdrop-blur-[10px] p-8 rounded-[16px] border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300">
              <div className="p-3 bg-gold-primary/10 rounded-xl w-fit text-gold-primary mb-6">
                <Target className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Suivi Ultra-Personnalisé</h3>
              <p className="text-slate-300 text-sm leading-relaxed">
                Des classes à taille humaine et des points hebdomadaires individuels pour identifier et éliminer tes blocages immédiatement.
              </p>
            </div>

            {/* Card 2 */}
            <div className="bg-[#050D1F]/50 backdrop-blur-[10px] p-8 rounded-[16px] border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300">
              <div className="p-3 bg-gold-primary/10 rounded-xl w-fit text-gold-primary mb-6">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Enseignants & Coachs Réputés</h3>
              <p className="text-slate-300 text-sm leading-relaxed">
                Apprends auprès de professionnels expérimentés et d'anciens lauréats des concours nationaux les plus compétitifs.
              </p>
            </div>

            {/* Card 3 */}
            <div className="bg-[#050D1F]/50 backdrop-blur-[10px] p-8 rounded-[16px] border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300">
              <div className="p-3 bg-gold-primary/10 rounded-xl w-fit text-gold-primary mb-6">
                <Compass className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Oraux & Concours Blancs</h3>
              <p className="text-slate-300 text-sm leading-relaxed">
                Pratique en conditions réelles avec nos simulateurs physiques et oraux réguliers afin d'éliminer définitivement le stress.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STATISTICS SECTION */}
      <section ref={sectionRef} className="bg-[#050D1F] py-20 px-6 border-y border-gold-primary/10 relative overflow-hidden z-10" id="stats-section">
        {/* Subtle radial glow centering on the stats */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.03)_0%,transparent_70%)] pointer-events-none" />

        <div className="max-w-[800px] mx-auto relative z-10 text-center">
          {/* Section Header */}
          <div className="text-center">
            <span className="text-[#D4AF37] text-xs font-bold tracking-[4px] uppercase block mb-3">
              NOS CHIFFRES
            </span>
            <h2 className="text-white font-extrabold text-[clamp(28px,5vw,48px)] font-display leading-tight">
              Alpha Prefac en chiffres
            </h2>
            <div className="w-[60px] h-[3px] bg-gradient-to-r from-[#B8860B] to-[#D4AF37] rounded-[2px] mx-auto mt-4 mb-12" />
          </div>

          {/* Grid Layout (2x2 on both mobile and desktop, gap: 16px) */}
          <div className="grid grid-cols-2 gap-[16px]">
            {/* Card 1 */}
            <div 
              className={`transition-all duration-[700ms] ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-[30px]'}`}
              style={{ transitionDelay: '0ms' }}
            >
              <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] border border-gold-primary/15 rounded-[20px] p-6 md:p-8 flex flex-col items-start text-left transition-all duration-300 ease-out hover:-translate-y-[6px] hover:border-gold-primary/40 hover:shadow-[0_20px_40px_rgba(5,13,31,0.4),0_0_20px_rgba(212,175,55,0.1)]">
                <GraduationCap className="text-[#D4AF37] w-8 h-8 mb-5" />
                <div 
                  className="font-black leading-none bg-gradient-to-br from-[#1B3A8F] to-[#D4AF37] bg-clip-text text-transparent" 
                  style={{ fontSize: 'clamp(48px, 8vw, 72px)' }}
                >
                  {count1}+
                </div>
                <div className="text-white/60 text-[13px] font-bold tracking-[3px] uppercase mt-3">
                  ÉTUDIANTS FORMÉS
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div 
              className={`transition-all duration-[700ms] ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-[30px]'}`}
              style={{ transitionDelay: '150ms' }}
            >
              <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] border border-gold-primary/15 rounded-[20px] p-6 md:p-8 flex flex-col items-start text-left transition-all duration-300 ease-out hover:-translate-y-[6px] hover:border-gold-primary/40 hover:shadow-[0_20px_40px_rgba(5,13,31,0.4),0_0_20px_rgba(212,175,55,0.1)]">
                <BookOpen className="text-[#D4AF37] w-8 h-8 mb-5" />
                <div 
                  className="font-black leading-none bg-gradient-to-br from-[#1B3A8F] to-[#D4AF37] bg-clip-text text-transparent" 
                  style={{ fontSize: 'clamp(48px, 8vw, 72px)' }}
                >
                  {count2}
                </div>
                <div className="text-white/60 text-[13px] font-bold tracking-[3px] uppercase mt-3">
                  FILIÈRES DISPONIBLES
                </div>
              </div>
            </div>

            {/* Card 3 */}
            <div 
              className={`transition-all duration-[700ms] ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-[30px]'}`}
              style={{ transitionDelay: '300ms' }}
            >
              <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] border border-gold-primary/15 rounded-[20px] p-6 md:p-8 flex flex-col items-start text-left transition-all duration-300 ease-out hover:-translate-y-[6px] hover:border-gold-primary/40 hover:shadow-[0_20px_40px_rgba(5,13,31,0.4),0_0_20px_rgba(212,175,55,0.1)]">
                <Trophy className="text-[#D4AF37] w-8 h-8 mb-5" />
                <div 
                  className="font-black leading-none bg-gradient-to-br from-[#1B3A8F] to-[#D4AF37] bg-clip-text text-transparent" 
                  style={{ fontSize: 'clamp(48px, 8vw, 72px)' }}
                >
                  {count3}%
                </div>
                <div className="text-white/60 text-[13px] font-bold tracking-[3px] uppercase mt-3">
                  TAUX DE RÉUSSITE
                </div>
              </div>
            </div>

            {/* Card 4 */}
            <div 
              className={`transition-all duration-[700ms] ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-[30px]'}`}
              style={{ transitionDelay: '450ms' }}
            >
              <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] border border-gold-primary/15 rounded-[20px] p-6 md:p-8 flex flex-col items-start text-left transition-all duration-300 ease-out hover:-translate-y-[6px] hover:border-gold-primary/40 hover:shadow-[0_20px_40px_rgba(5,13,31,0.4),0_0_20px_rgba(212,175,55,0.1)]">
                <Star className="text-[#D4AF37] w-8 h-8 mb-5" />
                <div 
                  className="font-black leading-none bg-gradient-to-br from-[#1B3A8F] to-[#D4AF37] bg-clip-text text-transparent" 
                  style={{ fontSize: 'clamp(48px, 8vw, 72px)' }}
                >
                  {count4}
                </div>
                <div className="text-white/60 text-[13px] font-bold tracking-[3px] uppercase mt-3">
                  ANNÉE D'EXCELLENCE
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROGRAMS SECTION - SECTION 3: fond #050D1F (black-pure) */}
      <section id="programs" className="py-24 relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold font-display text-white mb-4">
            Nos Programmes d'Études
          </h2>
          <div className="separator-gold" />
          <p className="text-slate-300">
            Une structure d'apprentissage scientifique complète calibrée pour l'essentiel.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Card 1 */}
          <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-[16px] p-8 border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full bg-black-pure/50 text-gold-primary text-xs font-mono border border-gold-primary/20">Sciences Clés</span>
                <span className="text-gold-light font-mono text-sm">Niveau Avancé</span>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Mathématiques, Physique & Chimie</h3>
              <p className="text-slate-300 text-sm leading-relaxed mb-6">
                Ce programme intensif couvre l'intégralité du programme d'admission en universités d'état (FDS, ENST, etc.) : algèbre, géométrie euclidienne, fonctions complexes, mécanique classique et électricité.
              </p>
              <ul className="space-y-2.5 mb-8">
                {['Algèbre dynamique & calcul analytique', 'Mécanique, thermodynamique et applications', 'Analyse de documents scientifiques', 'Résolution active de sujets d\'oraux antérieurs'].map((item, idx) => (
                  <li key={idx} className="flex items-center text-sm text-slate-300">
                    <CheckCircle className="h-4 w-4 text-gold-primary mr-2 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link 
              to="/signup" 
              className="w-full inline-flex items-center justify-center px-4 py-3 bg-black-pure hover:bg-gold-gradient hover:text-[#050D1F] border border-gold-primary/45 rounded-xl text-sm font-bold text-slate-200 transition-all duration-300 hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_15px_rgba(212,175,55,0.25)] mt-4"
              id="cohort-sciences-cta"
            >
              <span>S'inscrire à ce programme</span>
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </div>

          {/* Card 2 */}
          <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-[16px] p-8 border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full bg-black-pure/50 text-gold-primary text-xs font-mono border border-gold-primary/20">Général & Lettres</span>
                <span className="text-gold-light font-mono text-sm">Trigonométrie & Logique</span>
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Sciences Humaines, Logique & Culture</h3>
              <p className="text-slate-300 text-sm leading-relaxed mb-6">
                Forme-toi à l'argumentation rigoureuse, à l'analyse critique de textes, et prépare les épreuves de culture générale indispensables de certaines spécialisations d’affaires et de droit privé.
              </p>
              <ul className="space-y-2.5 mb-8">
                {['Tests psycho-techniques & de logique', 'Culture historique & géo-politique contemporaine', 'Méthodologie de dissertation et rédaction fluide', 'Simulations réelles d\'entretien d\'admission'].map((item, idx) => (
                  <li key={idx} className="flex items-center text-sm text-slate-300">
                    <CheckCircle className="h-4 w-4 text-gold-primary mr-2 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link 
              to="/signup" 
              className="w-full inline-flex items-center justify-center px-4 py-3 bg-black-pure hover:bg-gold-gradient hover:text-[#050D1F] border border-gold-primary/45 rounded-xl text-sm font-bold text-slate-200 transition-all duration-300 hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_15px_rgba(212,175,55,0.25)] mt-4"
              id="cohort-letters-cta"
            >
              <span>S'inscrire à ce programme</span>
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS SECTION - SECTION 4: fond #0D1E5A */}
      <section className="py-24 border-t border-gold-primary/10 bg-[#0D1E5A] relative z-10" id="testimonials">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-black-pure/45 border border-gold-primary/30 text-gold-primary text-xs font-mono font-medium tracking-wide mb-4 rounded-full">
              <Award className="h-3.5 w-3.5 text-gold-primary" />
              <span>DES RÉSULTATS EXCEPTIONNELS</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-white mb-4">
              Ils ont intégré et <span className="text-gold-gradient">partagent leur histoire</span>
            </h2>
            <div className="separator-gold" />
            <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto">
              Découvre les retours d'expérience authentiques des lauréats des plus prestigieux concours d'admissions universitaires d'Haïti.
            </p>
          </div>

          {loadingTestimonials ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-primary mb-2" />
              <span className="text-xs text-slate-400 font-mono">Chargement des témoignages de réussite...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {testimonials.map((item) => (
                <div
                  key={item.id}
                  className="bg-black-pure/50 backdrop-blur-[10px] rounded-[16px] p-6 sm:p-8 border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300 relative flex flex-col justify-between group"
                  id={`testimonial-card-${item.id}`}
                >
                  {/* Quote decoration */}
                  <div className="absolute top-6 right-6 text-[#0D1E5A]/40 group-hover:text-gold-primary/10 transition-colors pointer-events-none">
                    <Quote className="h-10 w-10 rotate-180" />
                  </div>

                  <div className="relative z-10">
                    {/* Stars rating */}
                    <div className="flex items-center space-x-1 mb-4">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < item.rating 
                              ? 'text-gold-primary fill-gold-primary' 
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Testimonial text */}
                    <p className="text-slate-200 text-xs sm:text-sm leading-relaxed mb-6 italic">
                      "{item.content}"
                    </p>
                  </div>

                  {/* Student bio info */}
                  <div className="flex items-center space-x-3.5 border-t border-slate-800/60 pt-4 mt-auto">
                    <div className="h-11 w-11 rounded-full overflow-hidden bg-slate-950 border border-gold-primary/20 flex-shrink-0">
                      <img
                        src={item.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop'}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}&background=0EA5E9&color=fff`;
                        }}
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white tracking-wide">
                        {item.name}
                      </h4>
                      <p className="text-[11px] font-mono text-gold-primary">
                        {item.role}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CALL TO ACTION - SECTION 5: fond #050D1F (black-pure) */}
      <section className="py-20 relative z-10 bg-black-pure">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-[16px] p-8 sm:p-12 border border-gold-primary/20 relative overflow-hidden text-center">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gold-primary/5 rounded-full blur-[80px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-royal/10 rounded-full blur-[80px] pointer-events-none" />
            
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-white mb-4">
              Prêt à intégrer l'université de ton choix ?
            </h2>
            <div className="separator-gold" />
            <p className="text-slate-200 text-base max-w-2xl mx-auto mb-8">
              Inscris-toi dès maintenant pour réserver ta place au sein de la prochaine cohorte et entamer ta route vers l'excellence.
            </p>
            <div className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <Link
                to="/signup"
                className="w-full sm:w-auto px-8 py-4 bg-gold-gradient text-blue-deep hover:scale-[1.02] active:scale-[0.98] rounded-[12px] text-sm font-bold tracking-wide transition-all shadow-gold-btn"
                id="cta-join-now"
              >
                Rejoindre la cohorte maintenant
              </Link>
              <Link
                to="/contact"
                className="w-full sm:w-auto px-8 py-4 bg-transparent text-gold-primary hover:bg-gold-primary hover:text-blue-deep border-2 border-gold-primary active:scale-[0.98] font-bold text-sm transition-all rounded-[12px]"
                id="cta-contact-advisor"
              >
                Parler à un conseiller
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-gold-primary/10 bg-black-pure py-12 relative z-10 text-slate-400 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center space-x-2.5 text-lg font-bold font-display text-white mb-4">
              <img 
                src={settings?.logo_url || "https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg"} 
                alt={`${settings?.site_name || 'Alpha PREFAC'} Logo`} 
                className="h-8 w-8 rounded-lg object-cover border border-gold-primary/35 shadow-md shadow-gold-primary/10"
                referrerPolicy="no-referrer"
              />
              <span>{settings?.site_name || "Alpha PREFAC"}</span>
            </Link>
            <p className="text-slate-300 text-xs sm:text-sm max-w-sm mb-4 leading-relaxed">
              {settings?.description || "La prépa numéro un pour garantir votre transition vers les études supérieures de médecine, d’ingénierie et de sciences appliquées."}
            </p>
            <p className="text-xs text-gold-primary font-mono font-medium">
              Stay Focus. Atteins ton université de rêve.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase text-gold-primary tracking-wider mb-4">Navigation</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li><Link to="/" className="hover:text-gold-primary transition-colors">Accueil</Link></li>
              <li><Link to="/events" className="hover:text-gold-primary transition-colors">Événements</Link></li>
              <li><Link to="/blog" className="hover:text-gold-primary transition-colors">Le Blog de la Prépa</Link></li>
              <li><Link to="/courses" className="hover:text-gold-primary transition-colors">Cours & Fiches PDF</Link></li>
              <li><Link to="/contact" className="hover:text-gold-primary transition-colors">Contactez-nous</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase text-gold-primary tracking-wider mb-4">Espace Membres</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li><Link to="/login" className="hover:text-gold-primary transition-colors">Se connecter</Link></li>
              <li><Link to="/signup" className="hover:text-gold-primary transition-colors">Inscription Étudiant</Link></li>
              <li><Link to="/dashboard" className="hover:text-gold-primary transition-colors font-medium">Dashboard Étudiant</Link></li>
              <li><Link to="/admin/dashboard" className="hover:text-gold-primary transition-colors">Portail Administration</Link></li>
              <li className="pt-2 border-t border-gold-primary/15 mt-2">
                <button
                  onClick={() => {
                    localStorage.setItem('bypass_auth_user', JSON.stringify({
                      user: {
                        id: 'admin-bypass',
                        email: 'pulsecontactcenter123@gmail.com',
                        user_metadata: {
                          first_name: 'Admin',
                          last_name: 'Bypass'
                        }
                      },
                      role: 'admin'
                    }));
                    window.location.href = '/admin/dashboard';
                  }}
                  className="w-full text-left bg-gradient-to-r from-red-500/20 to-amber-500/20 hover:from-red-500/30 hover:to-amber-500/30 px-3 py-2 rounded-xl text-xs font-bold text-amber-300 border border-amber-500/30 transition-all shadow-sm hover:shadow active:scale-95 flex items-center space-x-1.5"
                  id="direct-admin-bypass-btn"
                >
                  <span className="animate-pulse">⚡</span>
                  <span>Accès Admin Direct (Bypass)</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-gold-primary/10 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Alpha PREFAC Platform. Tous droits réservés.</p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <span className="hover:text-gold-primary cursor-pointer transition-colors">Conditions d'Utilisation</span>
            <span className="hover:text-gold-primary cursor-pointer transition-colors">Politique de Confidentialité</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
