import React, { createContext, useContext, useEffect, useState } from 'react';

type Language = 'fr' | 'ht';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// A comprehensive translations dictionary for key sections
const translations: Record<Language, Record<string, string>> = {
  fr: {
    // Navbar
    'nav.home': 'Accueil',
    'nav.preinscription': 'Pré-Inscription',
    'nav.events': 'Événements',
    'nav.blog': 'Blog',
    'nav.courses': 'Cours PDF',
    'nav.contact': 'Contact',
    'nav.login': 'Connexion',
    'nav.signup': "S'inscrire / Rejoindre",
    'nav.dashboard': 'Tableau de bord',
    'nav.console': 'Console de Gestion',
    'nav.profile': 'Mon Profil',
    'nav.payments': 'Mes Paiements',
    'nav.logout': 'Se déconnecter',
    'nav.student': 'Étudiant',
    'nav.admin': 'Administrateur',
    'nav.theme_dark': 'Mode Sombre',
    'nav.theme_light': 'Mode Clair',
    'nav.theme_title': 'Changer le thème',

    // Hero/Landing
    'hero.title_part1': 'Préparation de haut niveau pour',
    'hero.title_accent': 'les concours d\'entrée',
    'hero.title_part2': 'universitaire',
    'hero.subtitle': 'Alpha PREFAC t\'accompagne vers la réussite de tes examens d\'admission aux facultés les plus prestigieuses.',
    'hero.cta.join': 'Rejoindre la promotion',
    'hero.cta.preinsc': 'Pré-Inscription en ligne',

    // Contact
    'contact.badge': 'COMMUNICATION DIRECTE',
    'contact.title_part1': 'Contactez',
    'contact.title_accent': "l'Équipe",
    'contact.subtitle': 'Une question sur la prochaine cohorte, les modes de paiement ou les cours ? Écris-nous directement.',
    'contact.info_title': 'Informations Générales',
    'contact.office': 'Bureau Secrétariat',
    'contact.office_sub': 'Lundi au Vendredi - 8h00 à 16h00',
    'contact.email': 'Adresse Courriel',
    'contact.email_sub': 'Réponse assurée sous 24h',
    'contact.location': 'Local Des Cours',
    'contact.location_sub': 'Local institution St-vincent de Paul.',
    'contact.form_name': 'Votre Nom Complet',
    'contact.form_email': 'Votre Adresse Email',
    'contact.form_subject': 'Sujet du Message',
    'contact.form_subject_opt1': 'Information générale / Orientation',
    'contact.form_subject_opt2': 'Support technique de paiement',
    'contact.form_subject_opt3': 'Partenariat académique',
    'contact.form_message': 'Détail de votre message',
    'contact.form_send': 'Envoyer le Message',
    'contact.success': 'Message envoyé avec succès! Notre équipe vous répondra très rapidement.',

    // Blog
    'blog.badge': 'ACTUALITÉS & RESSOURCES',
    'blog.title_part1': 'Notre',
    'blog.title_accent': 'Blog',
    'blog.subtitle': "Découvrez les dernières actualités d'Alpha PREFAC, des astuces d'étude et des fiches récapitulatives de cours.",

    // Events
    'events.badge': 'AGENDA DE COHORTE',
    'events.title_part1': 'Événements',
    'events.title_accent': 'à venir',
    'events.subtitle': "Participez aux séances d'orientation gratuites, journées portes ouvertes et webinaires de préparation en direct.",

    // Auth / Login / Signup
    'auth.connect_title': 'Connectez-vous à votre espace personnel',
    'auth.no_account': 'Pas encore de compte ?',
    'auth.create_account': 'Créer un compte',
    'auth.already_account': 'Vous avez déjà un compte ?',
    'auth.email_label': 'Adresse Email',
    'auth.password_label': 'Mot de passe',
    'auth.forgot_password': 'Mot de passe oublié ?',
    'auth.login_btn': 'Se connecter',
    'auth.signup_title': 'Créez votre compte étudiant',
    'auth.signup_subtitle': 'Rejoignez la plateforme de préparation Alpha PREFAC dès aujourd\'hui',
    'auth.firstname': 'Prénom',
    'auth.lastname': 'Nom',
    'auth.phone': 'Téléphone',
    'auth.signup_btn': "S'inscrire",
  },
  ht: {
    // Navbar
    'nav.home': 'Akèy',
    'nav.preinscription': 'Pre-Enskripsyon',
    'nav.events': 'Evènman',
    'nav.blog': 'Blog',
    'nav.courses': 'Kou PDF',
    'nav.contact': 'Kontak',
    'nav.login': 'Koneksyon',
    'nav.signup': 'Enskri / Rejwenn',
    'nav.dashboard': 'Tablo de bò',
    'nav.console': 'Konsòl Administrasyon',
    'nav.profile': 'Pwofil Mwen',
    'nav.payments': 'Peman Mwen',
    'nav.logout': 'Dekonekte',
    'nav.student': 'Etidyan',
    'nav.admin': 'Administratè',
    'nav.theme_dark': 'Mòd Somb',
    'nav.theme_light': 'Mòd Klè',
    'nav.theme_title': 'Chanje tèm nan',

    // Hero/Landing
    'hero.title_part1': 'Preparasyon wo nivo pou yo kapab',
    'hero.title_accent': 'reyisi konkou antre',
    'hero.title_part2': 'nan inivèsite',
    'hero.subtitle': 'Alpha PREFAC la pou akonpaye w nan siksè egzamen admisyon w pou w ka antre nan pi gwo fakilte yo.',
    'hero.cta.join': 'Rejwenn pwomosyon an',
    'hero.cta.preinsc': 'Pre-Enskripsyon sou Entènèt',

    // Contact
    'contact.badge': 'KOMINIKASYON DIRÈK',
    'contact.title_part1': 'Kontakte',
    'contact.title_accent': 'Ekip la',
    'contact.subtitle': 'Yon kesyon sou pwochen kòwòt la, mwayen peman yo oswa kou yo? Ekri nou dirèkteman.',
    'contact.info_title': 'Enfòmasyon Jeneral',
    'contact.office': 'Biwo Sekretarya',
    'contact.office_sub': 'Lendi pou Vandredi - 8è dimaten pou 4è nan apremidi',
    'contact.email': 'Adrès Imel',
    'contact.email_sub': 'N ap reponn ou anba 24 èdtan',
    'contact.location': 'Kote Kou yo ap Fèt',
    'contact.location_sub': 'Pòtoprens, Ayiti',
    'contact.form_name': 'Non Konplè Ou',
    'contact.form_email': 'Adrès Imel Ou',
    'contact.form_subject': 'Sijè Mesaj la',
    'contact.form_subject_opt1': 'Enfòmasyon jeneral / Oryantasyon',
    'contact.form_subject_opt2': 'Sipò teknik pou peman',
    'contact.form_subject_opt3': 'Patenarya akademik',
    'contact.form_message': 'Detay mesaj ou a',
    'contact.form_send': 'Voye Mesaj la',
    'contact.success': 'Mesaj la voye byen! Ekip nou an ap reponn ou byen vit.',

    // Blog
    'blog.badge': 'NOUVÈL AK RESOUS YO',
    'blog.title_part1': 'Blog',
    'blog.title_accent': 'Nou',
    'blog.subtitle': 'Dekouvri dènye nouvèl sou Alpha PREFAC, konsèy pou aprann pi byen ak rezime kou enpòtan yo.',

    // Events
    'events.badge': 'ALMANAK KÒWÒT LA',
    'events.title_part1': 'Evènman',
    'events.title_accent': 'k ap vini',
    'events.subtitle': 'Patisipe nan seyans oryantasyon gratis, jou pòt louvri ak konferans preparasyon sou entènèt an dirèk.',

    // Auth / Login / Signup
    'auth.connect_title': 'Konekte sou espas pèsonèl ou',
    'auth.no_account': 'Ou poko gen kont?',
    'auth.create_account': 'Kreye yon kont',
    'auth.already_account': 'Ou deja gen yon kont?',
    'auth.email_label': 'Adrès Imel',
    'auth.password_label': 'Modpas',
    'auth.forgot_password': 'Modpas bliye?',
    'auth.login_btn': 'Konekte',
    'auth.signup_title': 'Kreye kont etidyan ou',
    'auth.signup_subtitle': 'Rejwenn platfòm preparasyon Alpha PREFAC la jodi a',
    'auth.firstname': 'Prenon',
    'auth.lastname': 'Siyati',
    'auth.phone': 'Telefòn',
    'auth.signup_btn': 'Enskri kounye a',
  }
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('app_language');
    return (saved === 'fr' || saved === 'ht') ? saved : 'fr';
  });

  useEffect(() => {
    localStorage.setItem('app_language', language);
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === 'fr' ? 'ht' : 'fr'));
  };

  const t = (key: string): string => {
    return translations[language][key] || translations['fr'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
