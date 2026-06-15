import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { 
  User, 
  Calendar, 
  Mail, 
  Phone, 
  School, 
  BookOpen, 
  Upload, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight,
  Loader2,
  FileText,
  BadgeAlert,
  ClipboardList,
  Fingerprint
} from 'lucide-react';

const FILIERES = [
  'Mathématiques',
  'Biologie',
  'Chimie',
  'Français',
  'Connaissances Générales'
];

const LACUNES_OPTIONS = [
  'Mathématiques',
  'Français',
  'Sciences',
  'Anglais',
  'Histoire/Géographie',
  'Physique',
  'Chimie'
];

export default function InscriptionPage() {
  const { user, session, role } = useAuth();
  const isGmailUser = user && user.email?.toLowerCase().endsWith('@gmail.com');

  // Field states
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [dateNaissance, setDateNaissance] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [ancienneEcole, setAncienneEcole] = useState('');
  const [filiere, setFiliere] = useState('Mathématiques');
  const [selectedLacunes, setSelectedLacunes] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      try {
        const headers: HeadersInit = { 'Content-Type': 'application/json' };
        if (session?.access_token) {
          headers['Authorization'] = `Bearer ${session.access_token}`;
        } else {
          headers['x-bypass-auth'] = 'true';
          headers['x-user-id'] = user.id;
          headers['x-user-role'] = role || 'student';
        }

        const res = await fetch('/api/auth/me', { headers });
        if (res.ok) {
          const data = await res.json();
          if (data.profile) {
            if (data.profile.last_name) setNom(data.profile.last_name);
            if (data.profile.first_name) setPrenom(data.profile.first_name);
            if (data.profile.phone) setTelephone(data.profile.phone);
          }
        }
      } catch (err) {
        console.error('Error auto-filling inscription details:', err);
      }
    };

    if (user.email) {
      setEmail(user.email);
    }
    fetchProfile();
  }, [user, session, role]);
  
  // File states
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [preuveFile, setPreuveFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [preuveNameDisplay, setPreuveNameDisplay] = useState<string | null>(null);

  // Status & loading states
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Individual field errors for red warning indicators under each field
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Input references
  const photoInputRef = useRef<HTMLInputElement>(null);
  const preuveInputRef = useRef<HTMLInputElement>(null);

  // Drag states
  const [photoDrag, setPhotoDrag] = useState(false);
  const [preuveDrag, setPreuveDrag] = useState(false);

  // Validate function
  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!nom.trim()) {
      newErrors.nom = "Le nom de famille est obligatoire.";
    }
    if (!prenom.trim()) {
      newErrors.prenom = "Le prénom est obligatoire.";
    }
    if (!dateNaissance) {
      newErrors.dateNaissance = "La date de naissance est obligatoire également.";
    }
    if (!email.trim()) {
      newErrors.email = "L'adresse e-mail est obligatoire.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Format d'adresse e-mail invalide (ex: exemple@domaine.com).";
    }
    if (!telephone.trim()) {
      newErrors.telephone = "Le numéro de téléphone est obligatoire.";
    }
    if (!ancienneEcole.trim()) {
      newErrors.ancienneEcole = "L'ancienne école fréquentée est obligatoire.";
    }
    if (!filiere) {
      newErrors.filiere = "Veuillez sélectionner votre filière souhaitée.";
    }

    // Photo identity validation
    if (!photoFile) {
      newErrors.photoFile = "La photo d'identité est obligatoire.";
    } else {
      const extension = photoFile.name.split('.').pop()?.toLowerCase();
      const mimeType = photoFile.type;
      const isValidImage = ['jpg', 'jpeg', 'png'].includes(extension || '') && mimeType.startsWith('image/');
      if (!isValidImage) {
        newErrors.photoFile = "La photo d'identité doit être une image au format JPG ou PNG uniquement.";
      }
    }

    // Proof of payment validation
    if (!preuveFile) {
      newErrors.preuveFile = "La preuve de paiement est obligatoire.";
    } else {
      const extension = preuveFile.name.split('.').pop()?.toLowerCase();
      const mimeType = preuveFile.type;
      const isValidImage = ['jpg', 'jpeg', 'png'].includes(extension || '') && mimeType.startsWith('image/');
      if (!isValidImage) {
        newErrors.preuveFile = "La preuve de paiement doit être une image au format JPG ou PNG uniquement.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePhotoSelect = (file: File | null) => {
    if (!file) return;
    setPhotoFile(file);
    
    // Clear old errors for this field
    setErrors(prev => {
      const copy = { ...prev };
      delete copy.photoFile;
      return copy;
    });

    // Create a local preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handlePreuveSelect = (file: File | null) => {
    if (!file) return;
    setPreuveFile(file);
    setPreuveNameDisplay(file.name);

    // Clear old errors for this field
    setErrors(prev => {
      const copy = { ...prev };
      delete copy.preuveFile;
      return copy;
    });
  };

  const toggleLacune = (item: string) => {
    if (selectedLacunes.includes(item)) {
      setSelectedLacunes(prev => prev.filter(x => x !== item));
    } else {
      setSelectedLacunes(prev => [...prev, item]);
    }
  };

  // Upload to Supabase Storage with custom filename format
  const uploadImageToBucket = async (file: File, bucketName: string, customPrefix: string): Promise<string> => {
    try {
      const timestamp = Date.now();
      const cleanedNomName = nom.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
      const extension = file.name.split('.').pop() || 'png';
      
      // Filename standard format required:
      // photo_{timestamp}_{nom}  OR  recu_{timestamp}_{nom}
      const fileName = `${customPrefix}_${timestamp}_${cleanedNomName}.${extension}`;

      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file, { cacheControl: '3600', upsert: true });

      if (error) {
        throw new Error(`Erreur lors du téléchargement vers Supabase Storage: ${error.message}`);
      }

      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(fileName);

      if (!publicUrlData || !publicUrlData.publicUrl) {
        throw new Error(`Impossible de générer l'URL publique pour le fichier ${fileName}`);
      }

      return publicUrlData.publicUrl;
    } catch (err: any) {
      console.error(`Storage Upload Failed for bucket [${bucketName}]:`, err);
      throw new Error(`L'envoi du fichier dans le bucket "${bucketName}" a échoué. Veuillez vérifier la connexion et de privilégier un fichier valide.`);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);
    setSuccessMsg(null);

    // Run custom field validations
    const isValid = validateForm();
    if (!isValid) {
      setGlobalError("Veuillez corriger les erreurs de saisie signalées sous chaque champ rouge.");
      // Scroll to top of error list
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setLoading(true);

    try {
      if (!photoFile || !preuveFile) {
        throw new Error("Les pièces justificatives obligatoires n'ont pas été fournies.");
      }

      // ÉTAPE 1 — Upload des images
      let photoUrl = '';
      try {
        photoUrl = await uploadImageToBucket(photoFile, 'photos-identite', 'photo');
      } catch (uploadError: any) {
        throw new Error(`[Upload Photo d'Identité Échoué] ${uploadError.message}`);
      }

      let preuveUrl = '';
      try {
        preuveUrl = await uploadImageToBucket(preuveFile, 'preuves-paiement', 'recu');
      } catch (uploadError: any) {
        throw new Error(`[Upload Preuve de Paiement Échoué] ${uploadError.message}`);
      }

      const inscriptionRecord = {
        nom: nom.trim(),
        prenom: prenom.trim(),
        date_naissance: dateNaissance,
        email: email.trim(),
        telephone: telephone.trim(),
        ancienne_ecole: ancienneEcole.trim(),
        filiere: filiere,
        matieres_lacunes: selectedLacunes,
        photo_identite_url: photoUrl,
        preuve_paiement_url: preuveUrl,
        statut: 'en_attente',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // ÉTAPE 2 — Sauvegarde via l'API sécurisée du serveur
      let syncResponseData: any = null;
      let syncSuccess = false;
      let apiErrorDetails = '';

      try {
        const fallbackRes = await fetch('/api/inscriptions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(inscriptionRecord)
        });
        if (fallbackRes.ok) {
          syncResponseData = await fallbackRes.json();
          syncSuccess = true;
        } else {
          try {
            const errData = await fallbackRes.json();
            apiErrorDetails = errData.error || 'Erreur inconnue de l\'API.';
          } catch {
            apiErrorDetails = `Erreur HTTP: ${fallbackRes.status}`;
          }
        }
      } catch (fallbackError: any) {
        console.warn('API connection failed during enrollment submission, switching to local:', fallbackError.message);
        apiErrorDetails = fallbackError.message || 'Impossible d\'atteindre l\'API du serveur.';
      }

      if (!syncSuccess) {
        console.info('Server API write skipped or returned error. Performing direct Supabase insert fallback...');
        const { error: dbError } = await supabase
          .from('inscriptions')
          .insert([inscriptionRecord]);

        if (dbError) {
          console.error('Direct Supabase insert fallback failed:', dbError.message);
          throw new Error(`Échec de l'inscription : ${apiErrorDetails || dbError.message}`);
        }
      }

      // ÉTAPE 3 — Après succès
      setSuccessMsg("Votre inscription a été soumise avec succès ! Nous vous contacterons bientôt.");
      
      // Reset Form fields completely
      setNom('');
      setPrenom('');
      setDateNaissance('');
      setEmail('');
      setTelephone('');
      setAncienneEcole('');
      setFiliere('Mathématiques');
      setSelectedLacunes([]);
      setPhotoFile(null);
      setPreuveFile(null);
      setPhotoPreview(null);
      setPreuveNameDisplay(null);
      setErrors({});

      // Scroll to the absolute top of the page smoothly
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (error: any) {
      console.error('Submission complete error details:', error);
      setGlobalError(error.message || "Une erreur inattendue est survenue lors de l'envoi de votre dossier.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  if (!isGmailUser) {
    return (
      <div className="min-h-screen bg-black-pure font-sans pb-24 text-slate-100 flex flex-col justify-between">
        <Navbar />
        
        <div className="flex-1 flex items-center justify-center px-4 py-32">
          <div className="max-w-md w-full bg-[#0b1026]/90 border border-gold-primary/30 rounded-3xl p-8 text-center shadow-[0_4px_30px_rgba(212,175,55,0.08)] relative overflow-hidden backdrop-blur-xl">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-gold-primary to-transparent" />
            
            <div className="w-16 h-16 bg-gold-primary/10 border border-gold-primary/30 rounded-2xl flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Fingerprint className="h-8 w-8 text-gold-primary" />
            </div>

            <h1 className="text-2xl font-bold font-display text-white mb-2">
              Connexion Gmail Requise
            </h1>
            <p className="text-xs font-mono text-gold-primary mb-6 uppercase tracking-wider">
              Pre-Enskripsyon alpha prefac
            </p>

            <div className="space-y-4 text-sm text-slate-300 leading-relaxed mb-8">
              <p>
                La pré-inscription en ligne est exclusivement réservée aux utilisateurs connectés avec un compte <strong>Gmail</strong>.
              </p>
              <p className="text-xs text-slate-400 italic">
                Pre-enskripsyon an aksesib sèlman pou elèv ki konekte ak yon kont <strong>Gmail</strong>.
              </p>
            </div>

            <div className="flex flex-col space-y-3">
              <Link
                to="/login"
                className="w-full inline-flex items-center justify-center px-6 py-3 rounded-xl text-blue-deep bg-gold-gradient font-bold text-sm transform hover:scale-[1.03] active:scale-95 transition-all duration-300 shadow-md shadow-gold-primary/10"
              >
                Se connecter avec Gmail / Konekte
              </Link>
              <Link
                to="/"
                className="w-full inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800 text-xs font-bold transition-all"
              >
                Retour à l'accueil / Retounen
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black-pure font-sans pb-24 text-slate-100">
      <Navbar />

      {/* Hero Banner Header */}
      <div className="bg-hero-gradient pt-28 pb-20 px-4 text-center border-b border-gold-primary/15 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.07)_0%,transparent_70%)] pointer-events-none" />
        <div className="max-w-3xl mx-auto relative z-10">
          <span className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-[#0D1E5A]/80 border border-gold-primary/30 text-gold-primary text-xs rounded-full font-bold uppercase tracking-wider mb-4">
            Alpha PREFAC — Haïti
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-display text-white">
            Formulaire de <span className="text-gold-gradient font-black">Pré-Inscription</span>
          </h1>
          <div className="separator-gold mx-auto" />
          <p className="mt-3 text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Inscrivez-vous dès aujourd’hui pour rejoindre nos formations académiques d’excellence et de préparation de haut niveau.
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-3xl mx-auto px-4 -mt-10 relative z-10">
        
        {/* Success / Confirmation message at the top */}
        {successMsg && (
          <div className="mb-6 p-6 sm:p-8 bg-[#0D1E5A]/90 border border-emerald-500/30 text-white rounded-2xl shadow-xl flex items-start space-x-4 animate-fade-in" id="inscription-success-notification">
            <div className="p-2 bg-emerald-500 text-white rounded-full shrink-0">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-bold text-lg text-emerald-400">Soumission Réussie !</h4>
              <p className="mt-1.5 text-sm sm:text-base text-slate-200 leading-relaxed font-semibold">
                {successMsg}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Un conseiller de notre secrétariat examinera votre dossier et reviendra vers vous très rapidement. Merci de votre confiance !
              </p>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {globalError && (
          <div className="mb-6 p-5 bg-rose-950/80 border border-rose-500/30 text-white rounded-2xl shadow-xl flex items-start space-x-3.5 animate-pulse" id="inscription-error-notification">
            <div className="p-1.5 bg-rose-600 text-white rounded-full shrink-0">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h5 className="font-bold text-sm text-rose-400">Une erreur s'est produite lors de l'inscription</h5>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {globalError}
              </p>
            </div>
          </div>
        )}

        {/* White Card Structured Form */}
        <form onSubmit={handleFormSubmit} className="space-y-8" id="haiti-inscription-pre-form">
          
          {/* CARD 1: INFORMATIONS PERSONNELLES */}
          <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-2xl p-6 sm:p-8 border border-gold-primary/15 shadow-xl transition-all duration-300 hover:border-gold-primary/30 animate-fade-in">
            <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-gold-primary/15">
              <div className="p-2.5 bg-gold-primary/10 text-gold-primary border border-gold-primary/10 rounded-xl">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">1. Informations Personnelles</h3>
                <p className="text-xs text-slate-400">Saisissez l'identité du candidat de manière précise pour notre registre.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
              
              {/* Nom */}
              <div>
                <label htmlFor="nom" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Nom <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  name="nom"
                  id="nom"
                  value={nom}
                  onChange={(e) => {
                    setNom(e.target.value);
                    if (errors.nom) setErrors(prev => { const n = { ...prev }; delete n.nom; return n; });
                  }}
                  placeholder="Saisissez votre nom"
                  className={`w-full px-4 py-3 bg-[#050D1F]/80 border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                    errors.nom ? 'border-rose-500 focus:ring-rose-500/50 bg-rose-950/20' : 'border-gold-primary/15 focus:ring-gold-primary focus:border-gold-primary'
                  }`}
                />
                {errors.nom && (
                  <span className="text-xs text-rose-400 mt-1.5 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.nom}
                  </span>
                )}
              </div>

              {/* Prénom */}
              <div>
                <label htmlFor="prenom" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Prénom <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  name="prenom"
                  id="prenom"
                  value={prenom}
                  onChange={(e) => {
                    setPrenom(e.target.value);
                    if (errors.prenom) setErrors(prev => { const n = { ...prev }; delete n.prenom; return n; });
                  }}
                  placeholder="Saisissez votre prénom"
                  className={`w-full px-4 py-3 bg-[#050D1F]/80 border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                    errors.prenom ? 'border-rose-500 focus:ring-rose-500/50 bg-rose-950/20' : 'border-gold-primary/15 focus:ring-gold-primary focus:border-gold-primary'
                  }`}
                />
                {errors.prenom && (
                  <span className="text-xs text-rose-400 mt-1.5 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.prenom}
                  </span>
                )}
              </div>

              {/* Date de Naissance */}
              <div>
                <label htmlFor="dateNaissance" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Date de naissance <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    name="dateNaissance"
                    id="dateNaissance"
                    value={dateNaissance}
                    onChange={(e) => {
                      setDateNaissance(e.target.value);
                      if (errors.dateNaissance) setErrors(prev => { const n = { ...prev }; delete n.dateNaissance; return n; });
                    }}
                    className={`w-full px-4 py-3 bg-[#050D1F]/80 border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                      errors.dateNaissance ? 'border-rose-500 focus:ring-rose-500/50 bg-rose-950/20' : 'border-gold-primary/15 focus:ring-gold-primary focus:border-gold-primary'
                    }`}
                  />
                </div>
                {errors.dateNaissance && (
                  <span className="text-xs text-rose-400 mt-1.5 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.dateNaissance}
                  </span>
                )}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  E-mail <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors(prev => { const n = { ...prev }; delete n.email; return n; });
                  }}
                  placeholder="Ex: candidat@gmail.com"
                  className={`w-full px-4 py-3 bg-[#050D1F]/80 border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                    errors.email ? 'border-rose-500 focus:ring-rose-500/50 bg-rose-950/20' : 'border-gold-primary/15 focus:ring-gold-primary focus:border-gold-primary'
                  }`}
                />
                {errors.email && (
                  <span className="text-xs text-rose-400 mt-1.5 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.email}
                  </span>
                )}
              </div>

              {/* Téléphone */}
              <div>
                <label htmlFor="telephone" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Téléphone <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  name="telephone"
                  id="telephone"
                  value={telephone}
                  onChange={(e) => {
                    setTelephone(e.target.value);
                    if (errors.telephone) setErrors(prev => { const n = { ...prev }; delete n.telephone; return n; });
                  }}
                  placeholder="Ex: +509 3131-4545"
                  className={`w-full px-4 py-3 bg-[#050D1F]/80 border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                    errors.telephone ? 'border-rose-500 focus:ring-rose-500/50 bg-rose-950/20' : 'border-gold-primary/15 focus:ring-gold-primary focus:border-gold-primary'
                  }`}
                />
                {errors.telephone && (
                  <span className="text-xs text-rose-400 mt-1.5 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.telephone}
                  </span>
                )}
              </div>

              {/* Ancienne école */}
              <div>
                <label htmlFor="ancienneEcole" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Ancienne École <span className="text-rose-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  name="ancienneEcole"
                  id="ancienneEcole"
                  value={ancienneEcole}
                  onChange={(e) => {
                    setAncienneEcole(e.target.value);
                    if (errors.ancienneEcole) setErrors(prev => { const n = { ...prev }; delete n.ancienneEcole; return n; });
                  }}
                  placeholder="Nom de l'école ou établissement"
                  className={`w-full px-4 py-3 bg-[#050D1F]/80 border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                    errors.ancienneEcole ? 'border-rose-500 focus:ring-rose-500/50 bg-rose-950/20' : 'border-gold-primary/15 focus:ring-gold-primary focus:border-gold-primary'
                  }`}
                />
                {errors.ancienneEcole && (
                  <span className="text-xs text-rose-400 mt-1.5 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.ancienneEcole}
                  </span>
                )}
              </div>

            </div>
          </div>

          {/* CARD 2: ORIENTATION ACADÉMIQUE */}
          <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-2xl p-6 sm:p-8 border border-gold-primary/15 shadow-xl transition-all duration-300 hover:border-gold-primary/30">
            <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-gold-primary/15">
              <div className="p-2.5 bg-gold-primary/10 text-gold-primary border border-gold-primary/10 rounded-xl">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">2. Orientation & Filière Visée</h3>
                <p className="text-xs text-slate-400">Précisez la filière souhaitée et vos éventuelles lacunes pour une formation sur mesure.</p>
              </div>
            </div>

            <div className="space-y-6">
              
              {/* Filière souhaitée (dropdown) */}
              <div>
                <label htmlFor="filiere" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Filière souhaitée <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="relative">
                  <select
                    name="filiere"
                    id="filiere"
                    value={filiere}
                    onChange={(e) => {
                      setFiliere(e.target.value);
                      if (errors.filiere) setErrors(prev => { const n = { ...prev }; delete n.filiere; return n; });
                    }}
                    className="w-full px-4 py-3 bg-[#050D1F] border border-gold-primary/15 text-slate-100 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-gold-primary/50 focus:border-gold-primary cursor-pointer select-menu"
                  >
                    {FILIERES.map(opt => (
                      <option key={opt} value={opt} className="bg-[#050D1F]">{opt}</option>
                    ))}
                  </select>
                </div>
                {errors.filiere && (
                  <span className="text-xs text-rose-400 mt-1.5 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.filiere}
                  </span>
                )}
              </div>

              {/* Matières avec lacunes (checkboxes) */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-sans">
                  Matières avec lacunes (plusieurs choix possibles)
                </label>
                <p className="text-[11px] text-slate-400 mb-3.5 font-sans">Cochez les matières dans lesquelles vous souhaitez une mise à niveau intensive.</p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-black-pure/40 border border-gold-primary/15 rounded-xl">
                  {LACUNES_OPTIONS.map(opt => {
                    const isChecked = selectedLacunes.includes(opt);
                    return (
                      <label 
                        key={opt} 
                        className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-lg border cursor-pointer select-none transition-all ${
                          isChecked ? 'bg-gold-primary/10 border-gold-primary/40 text-gold-light font-medium' : 'bg-black-pure/40 border-gold-primary/15 text-slate-300 hover:bg-[#0D1E5A]/40 hover:border-gold-primary/30'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleLacune(opt)}
                          className="h-4 w-4 text-[#D4AF37] border-gold-primary/30 rounded focus:ring-0"
                        />
                        <span className="text-xs sm:text-sm">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>

          {/* CARD 3: PIÈCES JOINTES ET TÉLÉCHARGEMENT */}
          <div className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-2xl p-6 sm:p-8 border border-gold-primary/15 shadow-xl transition-all duration-300 hover:border-gold-primary/30">
            <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-gold-primary/15">
              <div className="p-2.5 bg-gold-primary/10 text-gold-primary border border-gold-primary/10 rounded-xl">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">3. Pièces Justificatives</h3>
                <p className="text-xs text-slate-400">Transmettez obligatoirement la photo et le reçu de versement requis pour validation (uniquement JPG ou PNG).</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Photo d'identité */}
              <div className="flex flex-col">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Photo d'identité <span className="text-rose-500 font-bold">*</span>
                </label>
                
                <div
                  onDragOver={(e) => { e.preventDefault(); setPhotoDrag(true); }}
                  onDragLeave={() => setPhotoDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setPhotoDrag(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handlePhotoSelect(file);
                  }}
                  onClick={() => photoInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[160px] ${
                    photoDrag ? 'border-gold-primary bg-[#0D1E5A]/80' : 'border-gold-primary/20 hover:border-gold-primary/40 bg-[#050D1F]/50'
                  } ${errors.photoFile ? 'border-rose-500 bg-rose-950/20' : ''}`}
                >
                  <input
                    type="file"
                    ref={photoInputRef}
                    accept="image/png, image/jpeg, image/jpg"
                    className="hidden"
                    onChange={(e) => handlePhotoSelect(e.target.files?.[0] || null)}
                  />

                  {photoPreview ? (
                    <div className="flex flex-col items-center">
                      <img 
                        src={photoPreview} 
                        alt="Identité candidat" 
                        className="h-20 w-20 object-cover rounded-lg shadow-sm border border-gold-primary/20 mb-2"
                      />
                      <span className="text-[11px] text-[#D4AF37] font-semibold truncate max-w-[180px]">
                        {photoFile?.name}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1">Cliquez ici pour changer d'image</span>
                    </div>
                  ) : (
                    <>
                      <div className="p-3 bg-gold-primary/10 text-gold-primary border border-gold-primary/10 rounded-full mb-3">
                        <Upload className="h-5 w-5" />
                      </div>
                      <span className="text-xs text-slate-200 font-semibold mb-0.5">Faites glisser ou importez</span>
                      <span className="text-[10px] text-slate-400">Votre photo (uniquement JPG/PNG)</span>
                    </>
                  )}
                </div>

                {errors.photoFile && (
                  <span className="text-xs text-rose-400 mt-2 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.photoFile}
                  </span>
                )}
              </div>

              {/* Preuve de paiement */}
              <div className="flex flex-col">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-sans">
                  Preuve de paiement <span className="text-rose-500 font-bold">*</span>
                </label>
                
                <div
                  onDragOver={(e) => { e.preventDefault(); setPreuveDrag(true); }}
                  onDragLeave={() => setPreuveDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setPreuveDrag(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handlePreuveSelect(file);
                  }}
                  onClick={() => preuveInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[160px] ${
                    preuveDrag ? 'border-gold-primary bg-[#0D1E5A]/80' : 'border-gold-primary/20 hover:border-gold-primary/40 bg-[#050D1F]/50'
                  } ${errors.preuveFile ? 'border-rose-500 bg-rose-950/20' : ''}`}
                >
                  <input
                    type="file"
                    ref={preuveInputRef}
                    accept="image/png, image/jpeg, image/jpg"
                    className="hidden"
                    onChange={(e) => handlePreuveSelect(e.target.files?.[0] || null)}
                  />

                  {preuveNameDisplay ? (
                    <div className="flex flex-col items-center">
                      <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full mb-2">
                        <CheckCircle className="h-6 w-6" />
                      </div>
                      <span className="text-[11px] text-emerald-400 font-semibold truncate max-w-[180px]">
                        {preuveNameDisplay}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1">Fichier prêt. Cliquez ici pour modifier</span>
                    </div>
                  ) : (
                    <>
                      <div className="p-3 bg-gold-primary/10 text-gold-primary border border-gold-primary/10 rounded-full mb-3">
                        <Upload className="h-5 w-5" />
                      </div>
                      <span className="text-xs text-slate-200 font-semibold mb-0.5">Reçu de dépôt ou transfert</span>
                      <span className="text-[10px] text-slate-400">Capture ou image nette (uniquement JPG/PNG)</span>
                    </>
                  )}
                </div>

                {errors.preuveFile && (
                  <span className="text-xs text-rose-400 mt-2 flex items-center gap-1 font-medium animate-fade-in">
                    <BadgeAlert className="h-3 w-3 shrink-0" />
                    {errors.preuveFile}
                  </span>
                )}
              </div>

            </div>
          </div>

          {/* SUBMISSION ACTION BUTTON */}
          <div className="pt-4 text-center">
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:max-w-md mx-auto flex items-center justify-center space-x-2.5 px-8 py-4 bg-gold-gradient text-blue-deep hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-base font-bold rounded-[12px] transition-all duration-300 shadow-gold-btn cursor-pointer"
              id="haiti-inscription-submit-btn"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Envoi en cours...</span>
                </>
              ) : (
                <>
                  <span>Soumettre ma demande</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
            <p className="mt-3 text-xs text-slate-400">
              En soumettant ce formulaire, vous certifiez l'exactitude des justificatifs fournis.
            </p>
          </div>

        </form>

      </div>
    </div>
  );
}
