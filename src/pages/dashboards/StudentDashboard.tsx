import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import { 
  User, 
  CreditCard, 
  BookOpen, 
  Calendar, 
  LogOut, 
  Send, 
  Upload, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle, 
  Plus, 
  FileText, 
  Smartphone, 
  Sparkles,
  Info,
  Lock
} from 'lucide-react';

interface StudentProfile {
  id?: string;
  user_id: string;
  school_origin: string;
  target_university: string;
  dob: string | null;
  user?: {
    first_name: string;
    last_name: string;
    phone: string;
  };
}

interface PaymentRecord {
  id: string;
  student_id: string;
  amount: number;
  method: 'moncash' | 'natcash' | 'bank_transfer' | 'cash' | 'card';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  reference_id?: string;
  created_at: string;
}

export default function StudentDashboard() {
  const { user, session, signOut } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'profile' | 'payments' | 'courses' | 'events' | 'testimonial'>('profile');

  useEffect(() => {
    if (location.state && (location.state as any).tab) {
      setActiveTab((location.state as any).tab);
    }
  }, [location.state]);

  // Profile fields:
  const [schoolOrigin, setSchoolOrigin] = useState('');
  const [targetUniv, setTargetUniv] = useState('');
  const [dob, setDob] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [studentId, setStudentId] = useState<string | null>(null);

  // Payments fields:
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'moncash' | 'natcash' | 'bank_transfer' | 'cash' | 'card'>('moncash');
  const [payRef, setPayRef] = useState('');
  
  // File upload state for selected payment
  const [uploadingForId, setUploadingForId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Testimonial fields:
  const [testiContent, setTestiContent] = useState('');
  const [testiRating, setTestiRating] = useState(5);
  const [testiRole, setTestiRole] = useState('Étudiant au Programme PRE-FAC');
  const [testiAvatarUrl, setTestiAvatarUrl] = useState('');
  const [submittingTesti, setSubmittingTesti] = useState(false);

  // Global loading/message state
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Syllabus & Inscription states
  const [filiere, setFiliere] = useState<string | null>(null);
  const [syllabiSetting, setSyllabiSetting] = useState<any>(null);

  // Realtime subscription for syllabuses
  useEffect(() => {
    const channel = supabase
      .channel('syllabuses-realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'syllabuses'
        },
        (payload) => {
          const updatedSyllabus = payload.new;
          setSyllabiSetting((prev: any) => {
            const next = { ...prev };
            next[updatedSyllabus.filiere] = {
              title: updatedSyllabus.titre,
              subtitle: updatedSyllabus.instructeur ? `Mis en ligne par l'enseignant : ${updatedSyllabus.instructeur}` : "Direction des Études",
              description: updatedSyllabus.description,
              file_url: updatedSyllabus.pdf_url,
              image_url: updatedSyllabus.image_url
            };
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const isActivated = payments.some((p) => p.status === 'completed');

  useEffect(() => {
    if (user) {
      fetchStudentDetails();
      fetchPaymentsHistory();
    }
  }, [user, session]);

  const fetchStudentDetails = async () => {
    try {
      setLoading(true);
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      } else {
        headers['x-bypass-auth'] = 'true';
        headers['x-user-id'] = user?.id || '';
        headers['x-user-role'] = 'student';
      }

      // Fetch user profile from /sync or /me
      const profileRes = await fetch('/api/auth/me', { headers });
      if (profileRes.ok) {
        const data = await profileRes.json();
        if (data.profile) {
          setFirstName(data.profile.first_name || '');
          setLastName(data.profile.last_name || '');
          setPhone(data.profile.phone || '');
        }
      }

      // Fetch student record
      const studentRes = await fetch('/api/students/me', { headers });
      if (studentRes.ok) {
        const studentInfo = await studentRes.json();
        setStudentId(studentInfo.id);
        setSchoolOrigin(studentInfo.school_origin || '');
        setTargetUniv(studentInfo.target_university || '');
        if (studentInfo.dob) {
          setDob(studentInfo.dob.split('T')[0]);
        }
      }

      // Fetch student's inscription to find their filiere
      try {
        const inscRes = await fetch('/api/inscriptions/my-inscription', { headers });
        if (inscRes.ok) {
          const inscData = await inscRes.json();
          if (inscData && inscData.filiere) {
            setFiliere(inscData.filiere);
          }
        }
      } catch (e) {
        console.warn('Error fetching my inscription:', e);
      }

      // Fetch all syllabi settings from Supabase syllabuses table to keep in real-time sync with admin updates
      try {
        const { data: sylData, error: sylErr } = await supabase
          .from('syllabuses')
          .select('*');
        if (sylErr) throw sylErr;
        
        if (sylData && sylData.length > 0) {
          const map: Record<string, any> = {};
          sylData.forEach((s) => {
            map[s.filiere] = {
              title: s.titre,
              subtitle: s.instructeur ? `Mis en ligne par l'enseignant : ${s.instructeur}` : "Direction des Études",
              description: s.description,
              file_url: s.pdf_url,
              image_url: s.image_url
            };
          });
          setSyllabiSetting(map);
        }
      } catch (e) {
        console.warn('Error fetching Supabase syllabuses settings:', e);
      }
    } catch (err) {
      console.warn('Error fetching student details:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentsHistory = async () => {
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      } else {
        headers['x-bypass-auth'] = 'true';
        headers['x-user-id'] = user?.id || '';
        headers['x-user-role'] = 'student';
      }

      const res = await fetch('/api/payments', { headers });
      if (res.ok) {
        const data = await res.json();
        setPayments(data || []);
      }
    } catch (err) {
      console.warn('Error fetching payments:', err);
    }
  };

  const handleCreateTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testiContent.trim()) {
      setErrorMsg('Veuillez rédiger un témoignage avant d\'envoyer.');
      return;
    }

    try {
      setSubmittingTesti(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      const displayName = `${firstName} ${lastName}`.trim() || user?.email || 'Étudiant Anonyme';

      const { error } = await supabase
        .from('testimonials')
        .insert({
          name: displayName,
          role: testiRole || 'Étudiant au Programme PRE-FAC',
          content: testiContent,
          rating: testiRating,
          avatar_url: testiAvatarUrl.trim() || null,
          approved: false,
          approuve: false,
        });

      if (error) {
        throw error;
      }

      setSuccessMsg('Votre témoignage a été soumis avec succès ! Il sera affiché sur la page d\'accueil après validation par un administrateur.');
      setTestiContent('');
    } catch (err: any) {
      console.error('Erreur lors de la publication du témoignage:', err);
      setErrorMsg(err.message || 'Une erreur est survenue lors de l\'enregistrement de votre témoignage.');
    } finally {
      setSubmittingTesti(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      } else {
        headers['x-bypass-auth'] = 'true';
        headers['x-user-id'] = user?.id || '';
        headers['x-user-role'] = 'student';
      }

      // 1. Sync User fields (firstName, lastName, phone)
      const userSyncRes = await fetch('/api/auth/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          phone,
          role: 'student'
        })
      });

      if (!userSyncRes.ok) {
        const err = await userSyncRes.json();
        throw new Error(err.error || 'Erreur lors de la mise à jour des informations de compte');
      }

      // 2. Create or Update Student Specific profile
      let studentSyncRes;
      if (studentId) {
        // Update
        studentSyncRes = await fetch(`/api/students/${studentId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            school_origin: schoolOrigin,
            target_university: targetUniv,
            dob
          })
        });
      } else {
        // Create
        studentSyncRes = await fetch('/api/students', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            school_origin: schoolOrigin,
            target_university: targetUniv,
            dob
          })
        });
      }

      const studData = await studentSyncRes.json();
      if (!studentSyncRes.ok) {
        throw new Error(studData.error || 'Erreur lors de la mise à jour des détails académiques');
      }

      if (studData.student) {
        setStudentId(studData.student.id);
      }

      setSuccessMsg('Félicitations! Votre profil a été synchronisé et sauvegardé avec succès.');
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      } else {
        headers['x-bypass-auth'] = 'true';
        headers['x-user-id'] = user?.id || '';
        headers['x-user-role'] = 'student';
      }

      // Check if student profile exists first
      if (!studentId) {
        throw new Error('Vous devez d\'abord enregistrer votre profil d\'étudiant avant de déclarer un paiement.');
      }

      const res = await fetch('/api/payments', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amount: Number(payAmount),
          method: payMethod,
          reference_id: payRef
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur de paiement');
      }

      setPayAmount('');
      setPayRef('');
      setSuccessMsg(`Paiement de ${data.payment.amount} GDE déclaré avec succès! Statut: En attente.`);
      fetchPaymentsHistory();
      
      // Auto open proof upload for this payment
      setUploadingForId(data.payment.id);

      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de déclaration');
    } finally {
      setLoading(false);
    }
  };

  // Upload proof attachment logic (Multer attachment handler)
  const handleUploadProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadingForId || !selectedFile) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const formDataObj = new FormData();
      formDataObj.append('proof', selectedFile);

      const headers: Record<string, string> = {};
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      } else {
        headers['x-bypass-auth'] = 'true';
        headers['x-user-id'] = user?.id || '';
        headers['x-user-role'] = 'student';
      }

      const res = await fetch(`/api/payments/${uploadingForId}/upload-proof`, {
        method: 'POST',
        headers,
        body: formDataObj
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors du transfert du fichier');
      }

      setSuccessMsg('Reçu de paiement téléchargé avec succès! L\'administration va valider votre dossier.');
      setSelectedFile(null);
      setUploadingForId(null);
      fetchPaymentsHistory();

      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur est survenue lors de l\'envoi du justificatif');
    } finally {
      setLoading(false);
    }
  };

  // Drag and Drop files handling
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      if (validTypes.includes(file.type)) {
        setSelectedFile(file);
      } else {
        setErrorMsg('Veuillez sélectionner une image JPEG, PNG ou un fichier PDF.');
      }
    }
  };

  // Helper payment style
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"><CheckCircle className="h-3 w-3" /> <span>Complété</span></span>;
      case 'failed':
        return <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30"><XCircle className="h-3 w-3" /> <span>Échoué</span></span>;
      default:
        return <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30"><Clock className="h-3 w-3" /> <span>En attente</span></span>;
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-[#070b19] font-sans text-slate-100 pt-24 pb-16">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Banner header alerts */}
        {successMsg && (
          <div className="bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 px-4 py-3 rounded-xl mb-6 flex items-center space-x-2 text-sm">
            <CheckCircle className="h-5 w-5 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="bg-red-950/60 border border-red-500/30 text-red-300 px-4 py-3 rounded-xl mb-6 flex items-center space-x-2 text-sm">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Dashboard Menu Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Branding Logo Block */}
            <div className="bg-slate-900/40 rounded-3xl p-4 border border-slate-800 flex items-center space-x-3">
              <img 
                src="https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg" 
                alt="Alpha PREFAC Logo" 
                className="h-11 w-11 rounded-xl object-cover border border-emerald-500/20"
                referrerPolicy="no-referrer"
              />
              <div>
                <h4 className="text-sm font-bold text-white font-display">Alpha PREFAC</h4>
                <p className="text-[10px] text-cyan-400 font-mono tracking-wider">PROGRAMME PRE-FAC</p>
              </div>
            </div>

            <div className="bg-slate-900/40 rounded-3xl p-6 border border-slate-800 text-center">
              <div className="h-16 w-16 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full flex items-center justify-center text-slate-950 font-bold text-xl mx-auto mb-4 font-display shadow-md shadow-cyan-400/10">
                {firstName && lastName ? `${firstName[0]}${lastName[0]}`.toUpperCase() : 'ST'}
              </div>
              <h2 className="text-lg font-bold text-white font-display">
                {firstName && lastName ? `${firstName} ${lastName}` : 'Nouvel Étudiant'}
              </h2>
              <p className="text-slate-400 text-xs font-mono mt-1 break-all">{user?.email}</p>
              
              <div className="mt-4 pt-4 border-t border-slate-850 flex flex-col items-center space-y-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-950 text-cyan-300 border border-cyan-500/20 font-mono">
                  Dossier : {studentId ? 'Profil Complet' : 'Dossier Incomplet'}
                </span>
                {isActivated ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-mono uppercase tracking-wider">
                    ● Compte Activé
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/25 font-mono uppercase tracking-wider animate-pulse">
                    ● En attente d'activation
                  </span>
                )}
              </div>
            </div>

            <div className="bg-slate-900/40 rounded-3xl p-3 border border-slate-800 flex flex-col space-y-1">
              <button
                onClick={() => { setActiveTab('profile'); setErrorMsg(null); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'profile' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'}`}
                id="sidebar-profile-tab"
              >
                <User className="h-5 w-5" />
                <span>Mon Profil Académique</span>
              </button>

              <button
                onClick={() => { setActiveTab('payments'); setErrorMsg(null); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'payments' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'}`}
                id="sidebar-payments-tab"
              >
                <CreditCard className="h-5 w-5" />
                <span>Mes Paiements & Scolarité</span>
              </button>

              <button
                onClick={() => { setActiveTab('courses'); setErrorMsg(null); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'courses' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'}`}
                id="sidebar-courses-tab"
              >
                <BookOpen className="h-5 w-5" />
                <span>Mes Programmes d'Études</span>
              </button>

              <button
                onClick={() => { setActiveTab('testimonial'); setErrorMsg(null); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${activeTab === 'testimonial' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'}`}
                id="sidebar-testimonial-tab"
              >
                <Sparkles className="h-5 w-5" />
                <span>Publier mon Témoignage</span>
              </button>
            </div>
          </div>

          {/* Active Content Frame Area */}
          <div className="lg:col-span-3">

            {/* TAB 1: Mon Profil Académique */}
            {activeTab === 'profile' && (
              <div className="bg-glass rounded-3xl p-6 sm:p-10 border border-slate-800 relative">
                <div className="absolute top-0 right-0 p-4 shrink-0">
                  <User className="h-10 w-10 text-cyan-500/10" />
                </div>
                <h3 className="text-2xl font-bold font-display text-white mb-2">Informations Générales & Scolarité</h3>
                <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                  Complétez et mettez à jour votre identité ainsi que vos universités ciblées afin que les conseillers guident au mieux vos révisions de concours.
                </p>

                <form onSubmit={handleUpdateProfile} className="space-y-6" id="student-profile-form">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Prénom</label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Jean"
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Nom de famille</label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Honoré"
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Téléphone direct</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+509 4444 8888"
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Date de Naissance</label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="h-px bg-slate-800 my-6" />

                  <h4 className="text-lg font-bold text-white font-display mb-4">Informations d'Origines Académiques</h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">École de provenance</label>
                      <input
                        type="text"
                        value={schoolOrigin}
                        onChange={(e) => setSchoolOrigin(e.target.value)}
                        placeholder="Collège Catts Pressoir, Saint-Louis..."
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Université ou Faculté Visée</label>
                      <select
                        value={targetUniv}
                        onChange={(e) => setTargetUniv(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none appearance-none"
                      >
                        <option value="">Sélectionnez une faculté / université</option>
                        <option value="FMP">FMP</option>
                        <option value="FDSE">FDSE</option>
                        <option value="FASCH">FASCH</option>
                        <option value="USFAH">USFAH</option>
                        <option value="UNIFA">UNIFA</option>
                        <option value="UNASMOH">UNASMOH</option>
                        <option value="ESIH">ESIH</option>
                        <option value="FLA">FLA</option>
                        <option value="IERAH">IERAH</option>
                        <option value="INAGHEI">INAGHEI</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex items-center space-x-2 px-6 py-3.5 bg-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                      id="save-profile-btn"
                    >
                      <span>{loading ? 'Sauvegarde...' : 'Sauvegarder mon compte'}</span>
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 2: Mes Paiements & justificatifs */}
            {activeTab === 'payments' && (
              <div className="space-y-8">
                {/* 1. Form register payment */}
                <div className="bg-glass rounded-3xl p-6 sm:p-10 border border-slate-800">
                  <h3 className="text-2xl font-bold font-display text-white mb-2">Déclarer un Règlement / Dépôt</h3>
                  <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                    Ajoutez vos règlements de frais d'inscription ou mensualités. Vous pourrez ensuite y lier un document de reçu ou capture MonCash/Natcash.
                  </p>

                  <form onSubmit={handleCreatePayment} className="space-y-4 sm:space-y-6" id="declare-payment-form">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div>
                        <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Montant (GDE)</label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          placeholder="2500"
                          className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Mode de Paiement</label>
                        <select
                          value={payMethod}
                          onChange={(e: any) => setPayMethod(e.target.value)}
                          className="w-full px-4 py-3 bg-[#080d1e] border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none appearance-none"
                        >
                          <option value="moncash">Sogebel MonCash</option>
                          <option value="natcash">Natcom Natcash</option>
                          <option value="bank_transfer">Virement Bancaire (SOGEBANK)</option>
                          <option value="cash">Paiement Cash au Secrétariat</option>
                          <option value="card">Carte de Crédit / Débit</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5">N° de Référence / Transaction</label>
                        <input
                          type="text"
                          value={payRef}
                          onChange={(e) => setPayRef(e.target.value)}
                          placeholder="MC-98711A, SOGE-231"
                          className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex items-center space-x-1.5 px-6 py-3 bg-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition-all hover:scale-[1.01]"
                        id="btn-declare-payment"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Enregistrer le Règlement</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Proof Uploader Modal/Frame if active */}
                {uploadingForId && (
                  <div className="bg-slate-900 border border-cyan-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative" id="proof-upload-module">
                    <button
                      onClick={() => setUploadingForId(null)}
                      className="absolute top-4 right-4 text-slate-400 hover:text-white"
                    >
                      Fermer ✕
                    </button>
                    
                    <h4 className="text-lg font-bold text-white mb-2 flex items-center space-x-2">
                      <Upload className="h-5 w-5 text-cyan-400" />
                      <span>Télécharger un justificatif ou reçu de transaction</span>
                    </h4>
                    <p className="text-xs text-slate-400 mb-6">
                      Glissez-déposez le reçu d'opération ou cliquez pour téléverser votre fichier (PNG, JPG, PDF - 5 Mo max).
                    </p>

                    <form onSubmit={handleUploadProof} className="space-y-4">
                      {/* Drag & Drop Area */}
                      <div
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-2xl p-6 sm:p-10 text-center cursor-pointer transition-all ${
                          dragActive ? 'border-cyan-400 bg-cyan-950/20' : 'border-slate-800 bg-slate-950/20 hover:border-slate-700'
                        }`}
                      >
                        <Upload className="h-8 w-8 text-cyan-500/80 mx-auto mb-3" />
                        {selectedFile ? (
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-white font-mono break-all">{selectedFile.name}</p>
                            <p className="text-xs text-slate-400">({(selectedFile.size / 1024 / 1024).toFixed(2)} Mo)</p>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
                              className="text-xs text-red-400 underline mt-2 block mx-auto"
                            >
                              Retirer le fichier
                            </button>
                          </div>
                        ) : (
                          <div>
                            <p className="text-xs sm:text-sm text-slate-300">
                              Faites glisser votre reçu ici, ou{' '}
                              <label className="text-cyan-400 underline cursor-pointer">
                                parcourez vos fichiers
                                <input
                                  type="file"
                                  className="hidden"
                                  accept=".pdf,image/png,image/jpeg,image/jpg"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      setSelectedFile(e.target.files[0]);
                                    }
                                  }}
                                />
                              </label>
                            </p>
                            <p className="text-[10px] text-slate-500 mt-2 font-mono">PNG, JPEGs ou PDFs autorisés</p>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end space-x-3">
                        <button
                          type="button"
                          onClick={() => { setSelectedFile(null); setUploadingForId(null); }}
                          className="px-4 py-2 border border-slate-700 rounded-lg text-xs sm:text-sm font-semibold text-slate-300"
                        >
                          Annuler
                        </button>
                        <button
                          type="submit"
                          disabled={!selectedFile || loading}
                          className="px-6 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg text-xs sm:text-sm tracking-wide disabled:opacity-40"
                          id="submit-proof-upload"
                        >
                          {loading ? 'Envoi...' : 'Transmettre le justificatif'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* 2. List of payment declarations */}
                <div className="bg-glass rounded-3xl p-6 sm:p-8 border border-slate-800">
                  <h3 className="text-xl font-bold font-display text-white mb-6">Mon Historique de Droits d'Inscriptions</h3>

                  {payments.length === 0 ? (
                    <div className="text-center py-12 text-slate-500 text-sm">
                      <AlertCircle className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                      <p>Dossier vide. Aucun règlement comptabilisé sur cette fiche.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-slate-850 text-slate-400 font-mono">
                            <th className="py-3 px-4 font-semibold uppercase tracking-wider">Date</th>
                            <th className="py-3 px-4 font-semibold uppercase tracking-wider">Mode</th>
                            <th className="py-3 px-4 font-semibold uppercase tracking-wider">Référence</th>
                            <th className="py-3 px-4 font-semibold uppercase tracking-wider">Montant</th>
                            <th className="py-3 px-4 font-semibold uppercase tracking-wider">Statut</th>
                            <th className="py-3 px-4 font-semibold uppercase tracking-wider text-right">Pièce Justificative</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850">
                          {payments.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-900/10 transition-colors">
                              <td className="py-4 px-4 font-mono">{formatDate(p.created_at)}</td>
                              <td className="py-4 px-4 font-medium uppercase text-slate-300">{p.method?.replace('_', ' ')}</td>
                              <td className="py-4 px-4 text-slate-400 truncate max-w-[150px]">{p.reference_id || 'Aucune'}</td>
                              <td className="py-4 px-4 font-bold font-mono text-white">{p.amount} GDE</td>
                              <td className="py-4 px-4">{getStatusBadge(p.status)}</td>
                              <td className="py-4 px-4 text-right">
                                {p.reference_id?.includes('Proof:') ? (
                                  <span className="text-emerald-400 font-medium text-xs bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Transmis ✓</span>
                                ) : (
                                  <button
                                    onClick={() => setUploadingForId(p.id)}
                                    className="inline-flex items-center space-x-1 text-xs text-cyan-400 hover:text-cyan-300 underline font-semibold focus:outline-none"
                                    id={`attach-proof-row-${p.id}`}
                                  >
                                    <Upload className="h-3 w-3" />
                                    <span>Lier un reçu</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: Mes Programmes d'Études */}
            {activeTab === 'courses' && (
              <div className="space-y-6">
                <div className="bg-glass rounded-3xl p-6 sm:p-10 border border-slate-800 relative overflow-hidden">
                  
                  {/* Lock Screen overlay if not activated */}
                  {!isActivated && (
                    <div className="absolute inset-0 bg-[#060a17]/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 sm:p-12 z-10">
                      <div className="h-16 w-16 bg-amber-550/10 text-amber-400 rounded-full flex items-center justify-center border border-amber-500/20 mb-6 shadow-lg shadow-amber-500/5">
                        <Lock className="h-8 w-8" />
                      </div>
                      <h4 className="text-xl sm:text-2xl font-bold text-white font-display mb-3">Syllabus & Documents Verrouillés</h4>
                      <p className="text-slate-300 text-xs sm:text-sm max-w-lg leading-relaxed mb-6">
                        Votre compte étudiant n'est pas encore activé. Veuillez déclarer et lier votre reçu de paiement pour débloquer l'accès complet aux fiches de cours, syllabus originaux et guides d'admissions.
                      </p>
                      
                      {/* Direct Instruction Panel for Manual Payments */}
                      <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800 max-w-md w-full text-left space-y-4 mb-6">
                        <h5 className="text-xs font-mono font-bold text-cyan-400 tracking-wider uppercase">Comment activer votre compte :</h5>
                        
                        <div className="space-y-3 text-xs text-slate-300">
                          <div className="flex items-start space-x-2.5">
                            <span className="h-5 w-5 rounded-full bg-slate-800 flex items-center justify-center font-bold text-cyan-400 font-mono text-[10px] shrink-0 mt-0.5">1</span>
                            <div>
                              <p className="font-semibold text-white">Effectuez le transfert manuel :</p>
                              <div className="mt-1 space-y-1 text-[11px] font-mono text-slate-400">
                                <p>• <strong className="text-slate-300">Sogebel MonCash:</strong> Compte Marchand <span className="text-amber-400 font-bold">#4811-0988</span> (Alpha Prefac)</p>
                                <p>• <strong className="text-slate-300">Natcom NatCash:</strong> Numéro de dépôt <span className="text-emerald-400 font-bold">+509 3102-1209</span></p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-start space-x-2.5">
                            <span className="h-5 w-5 rounded-full bg-slate-800 flex items-center justify-center font-bold text-cyan-400 font-mono text-[10px] shrink-0 mt-0.5">2</span>
                            <p>Accédez à l'onglet <strong className="text-white">"Mes Paiements & Scolarité"</strong> ci-dessus.</p>
                          </div>
                          
                          <div className="flex items-start space-x-2.5">
                            <span className="h-5 w-5 rounded-full bg-slate-800 flex items-center justify-center font-bold text-cyan-400 font-mono text-[10px] shrink-0 mt-0.5">3</span>
                            <p>Enregistrez le montant choisi, puis téléversez une photo de votre <strong className="text-white">preuve/reçu</strong> ou capture d'écran du transfert.</p>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => setActiveTab('payments')}
                        className="px-6 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all focus:outline-none cursor-pointer duration-200"
                        id="unblock-now-btn"
                      >
                        Saisir mon reçu maintenant
                      </button>
                    </div>
                  )}

                  <h3 className="text-2xl font-bold font-display text-white mb-2">Syllabus & Documents</h3>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                    <p className="text-slate-400 text-sm leading-relaxed max-w-xl">
                      Téléchargez vos ressources pédagogiques originales et suivez l'avancement théorique de vos programmes d'apprentissage.
                    </p>
                    {filiere && (
                      <span className="shrink-0 inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold font-mono bg-cyan-400/10 text-cyan-400 border border-cyan-400/20">
                        Filière : {filiere}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {(() => {
                      const activeFil = filiere || 'Mathématiques';
                      const defaultSyllabus = {
                        title: activeFil === 'Mathématiques' ? "Algèbre Avancé & Complexes" : (activeFil === 'Chimie' ? "Chimie Organique & Clinique" : `Syllabus de ${activeFil}`),
                        subtitle: "Mis en ligne par l'administration",
                        description: activeFil === 'Mathématiques' 
                          ? "Contient les questionnaires résolus de concours FDS de 2015 à 2024 ainsi que l'indexation complète des complexes géométriques." 
                          : "Synthèse de cours, nomenclature, et questionnaires d'entraînements officiels d'admission Alpha PREFAC.",
                        file_url: activeFil === 'Mathématiques' 
                          ? "/uploads/syllabus_math.pdf" 
                          : (activeFil === 'Chimie' ? "/uploads/syllabus_chemistry.pdf" : `/uploads/syllabus_${activeFil.toLowerCase()}.pdf`)
                      };
                      
                      const syl = syllabiSetting?.[activeFil] || defaultSyllabus;

                      return (
                        <div className="bg-[#0b1026]/90 border border-gold-primary/30 shadow-[0_0_15px_rgba(212,175,55,0.05)] p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden transition-all hover:border-gold-primary/50">
                          <div className="absolute top-0 right-0 w-24 h-24 bg-gold-primary/5 rounded-full blur-2xl pointer-events-none" />
                          <div>
                            <div className="p-3 bg-cyan-500/15 rounded-xl w-fit text-cyan-400 mb-4 flex items-center space-x-2">
                              <BookOpen className="h-6 w-6" />
                              <span className="text-[10px] font-mono tracking-wider font-bold uppercase py-0.5 px-2 bg-cyan-400/20 text-cyan-300 rounded-md">VOTRE FILIÈRE ({activeFil})</span>
                            </div>
                            <h4 className="text-lg font-bold text-white mb-1 font-display">{syl.title}</h4>
                            <p className="text-xs text-slate-400 mb-4 font-mono">{syl.subtitle}</p>
                            <p className="text-slate-300 text-xs leading-relaxed mb-6">
                              {syl.description}
                            </p>
                          </div>
                          
                          <a
                            href={syl.file_url || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              if (!syl.file_url || syl.file_url === '#') {
                                e.preventDefault();
                                alert("Aucun lien de téléchargement configuré pour le moment.");
                              }
                            }}
                            className="inline-flex items-center justify-center space-x-1 text-xs sm:text-sm font-semibold text-slate-950 bg-gold-gradient py-2.5 rounded-xl transition-all hover:opacity-90 active:scale-95"
                            id="download-student-syllabus"
                          >
                            <FileText className="h-4 w-4" />
                            <span>Télécharger le Syllabus ({activeFil})</span>
                          </a>
                        </div>
                      );
                    })()}

                    <div className="bg-slate-900/40 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
                      <div>
                        <div className="p-3 bg-indigo-500/15 rounded-xl w-fit text-indigo-400 mb-4">
                          <Info className="h-6 w-6" />
                        </div>
                        <h4 className="text-lg font-bold text-white mb-1 font-display">Guide Officiel & Règlements d'Admissions</h4>
                        <p className="text-xs text-slate-400 mb-4">Document PDF - Direction des Études</p>
                        <p className="text-slate-300 text-xs leading-relaxed mb-6">
                          Prenez connaissance du processus global d'inscription universitaire en Haïti (FDS, FMP, FDSE, INAGHEI, etc.), des frais d'examens et de l'encadrement pédagogique d'Alpha PREFAC.
                        </p>
                      </div>
                      <a
                        href="/uploads/guide_general_admission.pdf"
                        target="_blank"
                        onClick={(e) => { 
                          e.preventDefault(); 
                          alert("Guide d'admission général déverrouillé ! S'ouvre sous peu.")
                        }}
                        className="inline-flex items-center justify-center space-x-1 text-xs sm:text-sm font-semibold text-slate-300 bg-slate-800 border border-slate-700 py-2.5 rounded-xl hover:bg-slate-750 transition-all"
                        id="download-admission-guide"
                      >
                        <FileText className="h-4 w-4" />
                        <span>Télécharger le Guide Général</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Publier mon Témoignage */}
            {activeTab === 'testimonial' && (
              <div className="bg-glass rounded-3xl p-6 sm:p-10 border border-slate-800 relative">
                <div className="absolute top-0 right-0 p-4 shrink-0">
                  <Sparkles className="h-10 w-10 text-cyan-500/10" />
                </div>
                <h3 className="text-2xl font-bold font-display text-white mb-2">Partager mon Expérience de Réussite</h3>
                <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                  Votre parcours peut inspirer d'autres étudiants ! Racontez comment la prépa Alpha PREFAC vous a aidé à réussir vos concours d'entrée. Votre témoignage apparaîtra directement sur la page d'accueil et inspirera les générations futures.
                </p>

                <form onSubmit={handleCreateTestimonial} className="space-y-6" id="student-testimonial-form">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-bold">Nom d'affichage</label>
                      <input
                        type="text"
                        disabled
                        value={`${firstName} ${lastName}`.trim() || user?.email || ''}
                        placeholder="Votre nom"
                        className="w-full px-4 py-3 bg-slate-900/40 border border-slate-850 rounded-xl text-slate-400 text-sm focus:outline-none cursor-not-allowed"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">Le nom est automatiquement récupéré de votre profil académique.</span>
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-bold">Statut / Rôle de réussite</label>
                      <input
                        type="text"
                        required
                        value={testiRole}
                        onChange={(e) => setTestiRole(e.target.value)}
                        placeholder="Ex: Admis à la FDS - Concours 2026"
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">Exemple: Admis en Médecine - FMP 2026, Lauréat FDS, etc.</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-bold">Note globale (Étoiles)</label>
                      <select
                        value={testiRating}
                        onChange={(e) => setTestiRating(parseInt(e.target.value))}
                        className="w-full px-4 py-3 bg-[#080d1e] border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none appearance-none"
                      >
                        <option value={5}>⭐⭐⭐⭐⭐ (5 / 5)</option>
                        <option value={4}>⭐⭐⭐⭐ (4 / 5)</option>
                        <option value={3}>⭐⭐⭐ (3 / 5)</option>
                        <option value={2}>⭐⭐ (2 / 5)</option>
                        <option value={1}>⭐ (1 / 5)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-bold">Photo d'avatar (Optionnel - URL)</label>
                      <input
                        type="url"
                        value={testiAvatarUrl}
                        onChange={(e) => setTestiAvatarUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/... ou laisser vide"
                        className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">Une photo d'avatar valorisera votre recommandation. Souvent générée de manière sécurisée si vide.</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1.5 font-bold mb-1.5">Votre Témoignage</label>
                    <textarea
                      required
                      rows={5}
                      minLength={10}
                      value={testiContent}
                      onChange={(e) => setTestiContent(e.target.value)}
                      placeholder="Partagez vos impressions: la qualité de l'apprentissage d'Alpha PREFAC, les concours blancs, la bienveillance de l'équipe ..."
                      className="w-full px-4 py-3 bg-slate-1000/60 border border-slate-850 rounded-xl focus:ring-1 focus:ring-cyan-500 text-slate-200 text-sm focus:outline-none resize-none leading-relaxed"
                    ></textarea>
                    <div className="flex justify-between items-center mt-1 text-[10px] text-slate-500">
                      <span>Soyez authentique et constructif.</span>
                      <span>{testiContent.length} caractères</span>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={submittingTesti}
                      className="inline-flex items-center space-x-2 px-6 py-3.5 bg-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      id="save-testimonial-btn"
                    >
                      <span>{submittingTesti ? 'Publication...' : "Publier mon Témoignage d'Alpha"}</span>
                      <Send className="h-4 w-4 text-slate-950" />
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
