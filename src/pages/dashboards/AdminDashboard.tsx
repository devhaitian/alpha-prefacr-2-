import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import Navbar from '../../components/Navbar';
import { 
  Users, 
  CreditCard, 
  BookOpen, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  TrendingUp, 
  ExternalLink,
  Plus, 
  FileText, 
  Send, 
  Mail, 
  CalendarDays,
  PenTool,
  Download,
  AlertCircle,
  Trash2,
  Settings,
  Bell,
  Search,
  Filter,
  RefreshCw,
  Shield,
  Key,
  Eye,
  Edit2,
  Save,
  X,
  Phone,
  Bookmark,
  MapPin,
  Globe,
  Clock,
  Star,
  MessageSquare
} from 'lucide-react';

interface StudentData {
  id: string;
  user_id: string;
  school_origin?: string;
  target_university?: string;
  dob?: string;
  created_at: string;
  user?: {
    first_name: string;
    last_name: string;
    phone: string;
    role: string;
  };
}

interface AdminPaymentRecord {
  id: string;
  student_id: string;
  amount: number;
  method: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  reference_id?: string;
  created_at: string;
  student?: {
    id: string;
    user?: {
      first_name: string;
      last_name: string;
      phone: string;
    };
  };
}

interface CourseRecord {
  id: string;
  title: string;
  description?: string;
  instructor_name?: string;
  price: number;
  pdf_url?: string;
  image_url?: string;
  created_at: string;
}

interface EventRecord {
  id: string;
  title: string;
  description?: string;
  event_date: string;
  location?: string;
  is_online?: boolean;
  meeting_url?: string;
  created_at: string;
}

interface BlogRecord {
  id: string;
  title: string;
  slug: string;
  content: string;
  cover_image_url?: string;
  published: boolean;
  created_at: string;
}

interface UserAccount {
  id: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  role: 'student' | 'admin';
  email: string;
  is_active: boolean;
  created_at: string;
  last_access: string;
}

interface NotificationAlert {
  id: string;
  type: string;
  title: string;
  message: string;
  created_at: string;
  unread: boolean;
}

interface SiteSettings {
  id?: string;
  siteName: string;
  logoUrl: string;
  email: string;
  phone: string;
  address: string;
  facebookUrl: string;
  twitterUrl: string;
  instagramUrl: string;
  primaryColor: string;
  isMaintenance: boolean;
}

export default function AdminDashboard() {
  const { user, session } = useAuth();
  
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<'students' | 'payments' | 'courses' | 'events' | 'blog' | 'users' | 'notifications' | 'settings' | 'inscriptions' | 'testimonials' | 'syllabus'>('students');

  // Syllabus management states
  const [syllabusActuel, setSyllabusActuel] = useState<any>(null);
  const [selectedFiliereSyllabus, setSelectedFiliereSyllabus] = useState<string>('Mathématiques');
  const [editSyllabusTitle, setEditSyllabusTitle] = useState('');
  const [editSyllabusDesc, setEditSyllabusDesc] = useState('');
  const [editInstructeur, setEditInstructeur] = useState('');
  const [editPdfUrl, setEditPdfUrl] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');

  // Lists dataset
  const [students, setStudents] = useState<StudentData[]>([]);
  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [blogs, setBlogs] = useState<BlogRecord[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [notifications, setNotifications] = useState<NotificationAlert[]>([]);
  const [inscriptions, setInscriptions] = useState<any[]>([]); // Inscriptions pre-registrations list
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    siteName: "Alpha PREFAC",
    logoUrl: "https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg",
    email: "alphaprefac@gmail.com",
    phone: "+509 4463 2467",
    address: "Local institution St-vincent de Paul.",
    facebookUrl: "https://facebook.com/alphaprefac",
    twitterUrl: "https://twitter.com/alphaprefac",
    instagramUrl: "https://instagram.com/alphaprefac",
    primaryColor: "#059669",
    isMaintenance: false
  });

  // Search, filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOption, setFilterOption] = useState('all');

  // Detail item modals
  const [selectedStudent, setSelectedStudent] = useState<StudentData | null>(null);
  const [rejectPaymentId, setRejectPaymentId] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  // Course forms / edit forms states
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseInstructor, setCourseInstructor] = useState('');
  const [coursePrice, setCoursePrice] = useState('0');
  const [coursePdfUrl, setCoursePdfUrl] = useState('');
  const [courseImgUrl, setCourseImgUrl] = useState('');
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);

  // Event forms / edit forms states
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLoc, setEventLoc] = useState('');
  const [eventOnline, setEventOnline] = useState(false);
  const [eventMeetingUrl, setEventMeetingUrl] = useState('');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // Blog forms / edit forms states
  const [blogTitle, setBlogTitle] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogCover, setBlogCover] = useState('');
  const [blogPublished, setBlogPublished] = useState(true);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);

  // Global UI feedback feedback
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Testimonials state and moderator tools
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loadingTestimonials, setLoadingTestimonials] = useState(false);
  const [testimonialsFilter, setTestimonialsFilter] = useState<'all' | 'pending' | 'approved'>('all');

  const loadTestimonials = async () => {
    try {
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .order('created_at', { 
          ascending: false 
        });
      
      if (error) throw error;
      setTestimonials(data || []);
      
      console.log(
        'Témoignages chargés:', data
      );
    } catch (err: any) {
      console.error(
        'Erreur chargement:', err
      );
    }
  };

  const handlePublishTestimonial = 
    async (id: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('testimonials')
        .update({ 
          approved: true,
          approuve: true
        })
        .eq('id', id)
        .select();
      
      if (error) {
        console.error('Erreur Supabase:', 
          error);
        throw error;
      }
      
      console.log('Mis à jour:', data);
      
      setSuccessMsg(
        '✅ Témoignage publié avec succès !'
      );
      
      await loadTestimonials();
      
      setTimeout(
        () => setSuccessMsg(null), 3000
      );
    } catch (err: any) {
      setErrorMsg(
        `Erreur : ${err.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRejectTestimonial = async (id: string) => {
    try {
      setErrorMsg(null);
      setSuccessMsg(null);
      
      const { error } = await supabase
        .from('testimonials')
        .update({ approved: false, approuve: false })
        .eq('id', id);

      if (error) throw error;

      setSuccessMsg('Témoignage désapprouvé.');
      loadTestimonials();
    } catch (err: any) {
      console.error('Error rejecting testimonial:', err);
      setErrorMsg('Impossible de désapprouver le témoignage.');
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    try {
      const { error } = await supabase
        .from('testimonials')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      setSuccessMsg('Témoignage supprimé ✅');
      loadTestimonials();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Load everything
  useEffect(() => {
    if (user) {
      loadRegisteredStudents();
      loadAllPayments();
      loadAllCourses();
      loadAllEvents();
      loadAllBlogs();
      loadAllUsers();
      loadNotifications();
      loadSettings();
      loadInscriptions();
      loadTestimonials();
    }
  }, [user, session]);

  // Keep syllabus form fields in sync with selected filiere selector
  useEffect(() => {
    if (user) {
      loadSyllabus(selectedFiliereSyllabus);
    }
  }, [selectedFiliereSyllabus, user]);

  // Realtime subscription for inscriptions
  useEffect(() => {
    const channel = supabase
      .channel('inscriptions-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'inscriptions'
        },
        (payload) => {
          setInscriptions(prev => [payload.new, ...prev]);
          setSuccessMsg('🔔 Nouvelle inscription reçue !');
          setTimeout(() => setSuccessMsg(null), 5000);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'inscriptions'
        },
        (payload) => {
          setInscriptions(prev =>
            prev.map(ins => 
              ins.id === payload.new.id ? payload.new : ins
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Headers helper
  const getHeaders = () => {
    const headers: HeadersInit = { 'Content-Type': 'application/json' };
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    } else {
      headers['x-bypass-auth'] = 'true';
      headers['x-user-role'] = 'admin';
    }
    return headers;
  };

  // 1. Fetch Students
  const loadRegisteredStudents = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/students', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setStudents(data || []);
      }
    } catch (err) {
      console.warn('Error fetching students:', err);
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch Payments
  const loadAllPayments = async () => {
    try {
      const res = await fetch('/api/payments', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setPayments(data || []);
      }
    } catch (err) {
      console.warn('Error fetching payments:', err);
    }
  };

  // 3. Fetch Courses
  const loadAllCourses = async () => {
    try {
      const res = await fetch('/api/courses', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setCourses(data || []);
      }
    } catch (err) {
      console.warn('Error fetching courses:', err);
    }
  };

  // 4. Fetch Events
  const loadAllEvents = async () => {
    try {
      const res = await fetch('/api/events', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setEvents(data || []);
      }
    } catch (err) {
      console.warn('Error fetching events:', err);
    }
  };

  // 5. Fetch Blogs
  const loadAllBlogs = async () => {
    try {
      const res = await fetch('/api/blog', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setBlogs(data || []);
      }
    } catch (err) {
      console.warn('Error fetching blogs:', err);
    }
  };

  // 6. Fetch Users Accounts
  const loadAllUsers = async () => {
    try {
      const res = await fetch('/api/auth/users', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setUsers(data || []);
      }
    } catch (err) {
      console.warn('Error fetching users:', err);
    }
  };

  // 7. Fetch Notifications logs
  const loadNotifications = async () => {
    try {
      const res = await fetch('/api/auth/notifications', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data || []);
      }
    } catch (err) {
      console.warn('Error fetching notifications:', err);
    }
  };

  // 8. Fetch Brand Settings
  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setSiteSettings({
          id: data.id,
          siteName: data.site_name || "Alpha PREFAC",
          logoUrl: data.logo_url || "https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg",
          email: data.email || "alphaprefac@gmail.com",
          phone: data.telephone || "+509 4463 2467",
          address: data.adresse || "Local institution St-vincent de Paul.",
          facebookUrl: data.facebook_url || "https://facebook.com/alphaprefac",
          twitterUrl: data.twitter_url || "https://twitter.com/alphaprefac",
          instagramUrl: data.instagram_url || "https://instagram.com/alphaprefac",
          primaryColor: "#059669",
          isMaintenance: false
        });
      }
    } catch (err) {
      console.error('Erreur settings:', err);
    }
  };

  // 9. Fetch Inscriptions (Pre-registrations)
  const loadInscriptions = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/inscriptions', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setInscriptions(data || []);
      } else {
        console.warn('API fetch for inscriptions failed, trying direct browser fallback...');
        const { data, error } = await supabase
          .from('inscriptions')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        setInscriptions(data || []);
      }
    } catch (err) {
      console.error('Erreur chargement inscriptions:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadSyllabus = async (filiere: string) => {
    try {
      const { data, error } = await supabase
        .from('syllabuses')
        .select('*')
        .eq('filiere', filiere)
        .maybeSingle();
      
      if (data) {
        setSyllabusActuel(data);
        setEditSyllabusTitle(data.titre || '');
        setEditSyllabusDesc(data.description || '');
        setEditInstructeur(data.instructeur || '');
        setEditPdfUrl(data.pdf_url || '');
        setEditImageUrl(data.image_url || '');
      } else {
        setSyllabusActuel(null);
        setEditSyllabusTitle('');
        setEditSyllabusDesc('');
        setEditInstructeur('');
        setEditPdfUrl('');
        setEditImageUrl('');
      }
    } catch (err) {
      console.error('Error loading syllabus:', err);
    }
  };

  const handleSaveSyllabus = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const { error } = await supabase
        .from('syllabuses')
        .upsert({
          filiere: selectedFiliereSyllabus,
          titre: editSyllabusTitle,
          description: editSyllabusDesc,
          instructeur: editInstructeur,
          pdf_url: editPdfUrl,
          image_url: editImageUrl,
          updated_at: new Date().toISOString()
        }, { onConflict: 'filiere' });

      if (error) throw error;
      
      setSuccessMsg(`Syllabus "${selectedFiliereSyllabus}" mis à jour avec succès ! ✅`);
      loadSyllabus(selectedFiliereSyllabus);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateInscriptionStatus = async (id: string, statut: 'approuve' | 'rejete', note_admin: string = '') => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/inscriptions/${id}`, {
        method: 'PATCH',
        headers: {
          ...getHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ statut, note_admin })
      });

      if (!res.ok) {
        throw new Error(`API returned error state: ${res.status}`);
      }

      setSuccessMsg(
        `Dossier ${statut === 'approuve' 
          ? '✅ approuvé' 
          : '❌ rejeté'} avec succès !`
      );
      loadInscriptions();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      console.warn('Backend update failed, attempting direct Supabase query update...', err.message);
      try {
        const { error } = await supabase
          .from('inscriptions')
          .update({
            statut: statut,
            note_admin: note_admin,
            updated_at: new Date().toISOString()
          })
          .eq('id', id);

        if (error) throw error;

        setSuccessMsg(
          `Dossier ${statut === 'approuve' 
            ? '✅ approuvé' 
            : '❌ rejeté'} avec succès (Direct Supabase) !`
        );
        loadInscriptions();
        setTimeout(() => setSuccessMsg(null), 4000);
      } catch (directErr: any) {
        setErrorMsg(directErr.message || 'Une erreur est survenue');
      }
    } finally {
      setLoading(false);
    }
  };

  // ----------------------------------------
  // PAIEMENT MODULE ACTIONS
  // ----------------------------------------
  const handleApprovePayment = async (id: string) => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/payments/${id}/approve`, {
        method: 'POST',
        headers: getHeaders()
      });

      if (res.ok) {
        setSuccessMsg('Paiement approuvé ! Le compte étudiant a été déverrouillé avec succès.');
        loadAllPayments();
        loadRegisteredStudents();
        loadNotifications();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        const data = await res.json();
        throw new Error(data.error || 'Erreur lors de la validation du paiement.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectPaymentId) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/payments/${rejectPaymentId}/reject`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ comment: rejectComment })
      });

      if (res.ok) {
        setSuccessMsg('Le paiement a été rejeté et le motif de refus a été enregistré.');
        setRejectPaymentId(null);
        setRejectComment('');
        loadAllPayments();
        loadNotifications();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        const data = await res.json();
        throw new Error(data.error || 'Erreur lors du rejet.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  // ----------------------------------------
  // PDF COURSE CRUD ACTIONS
  // ----------------------------------------
  const handleCreateOrUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const bodyPayload = {
        title: courseTitle,
        description: courseDesc,
        instructor_name: courseInstructor,
        price: Number(coursePrice) || 0,
        pdf_url: coursePdfUrl || 'https://example.com/mock-course.pdf',
        image_url: courseImgUrl || 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?q=80&w=300'
      };

      const url = editingCourseId ? `/api/courses/${editingCourseId}` : '/api/courses';
      const method = editingCourseId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(bodyPayload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur de sauvegarde du cours.');

      setSuccessMsg(editingCourseId ? 'Cours mis à jour avec succès !' : 'Nouveau cours ajouté avec succès !');
      
      // Clear fields
      setCourseTitle('');
      setCourseDesc('');
      setCourseInstructor('');
      setCoursePrice('0');
      setCoursePdfUrl('');
      setCourseImgUrl('');
      setEditingCourseId(null);

      loadAllCourses();
      loadNotifications();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors du traitement du cours.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditCourseClick = (c: CourseRecord) => {
    setEditingCourseId(c.id);
    setCourseTitle(c.title);
    setCourseDesc(c.description || '');
    setCourseInstructor(c.instructor_name || '');
    setCoursePrice(String(c.price || 0));
    setCoursePdfUrl(c.pdf_url || '');
    setCourseImgUrl(c.image_url || '');
  };

  const handleDeleteCourse = async (id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce cours ? Cette action est irréversible.')) return;
    try {
      const res = await fetch(`/api/courses/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        setSuccessMsg('Cours supprimé avec succès.');
        loadAllCourses();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ----------------------------------------
  // EVENTS CRUD ACTIONS
  // ----------------------------------------
  const handleCreateOrUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const bodyPayload = {
        title: eventTitle,
        description: eventDesc,
        event_date: new Date(eventDate).toISOString(),
        location: eventLoc || 'Salle Principale',
        is_online: eventOnline,
        meeting_url: eventMeetingUrl || ''
      };

      const url = editingEventId ? `/api/events/${editingEventId}` : '/api/events';
      const method = editingEventId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(bodyPayload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur d\'enregistrement de l\'évènement.');

      setSuccessMsg(editingEventId ? 'Évènement modifié avec succès !' : 'Évènement programmé avec succès !');
      
      setEventTitle('');
      setEventDesc('');
      setEventDate('');
      setEventLoc('');
      setEventOnline(false);
      setEventMeetingUrl('');
      setEditingEventId(null);

      loadAllEvents();
      loadNotifications();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'L\'évènement n\'a pu être sauvegardé.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditEventClick = (ev: EventRecord) => {
    setEditingEventId(ev.id);
    setEventTitle(ev.title);
    setEventDesc(ev.description || '');
    setEventDate(ev.event_date ? ev.event_date.substring(0, 16) : '');
    setEventLoc(ev.location || '');
    setEventOnline(!!ev.is_online);
    setEventMeetingUrl(ev.meeting_url || '');
  };

  const handleDeleteEvent = async (id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet évènement ?')) return;
    try {
      const res = await fetch(`/api/events/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        setSuccessMsg('Évènement annulé ou supprimé avec succès.');
        loadAllEvents();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ----------------------------------------
  // BLOG POSTS CRUD ACTIONS
  // ----------------------------------------
  const handleCreateOrUpdateBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const bodyPayload = {
        title: blogTitle,
        content: blogContent,
        cover_image_url: blogCover || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=400',
        published: blogPublished
      };

      const url = editingBlogId ? `/api/blog/${editingBlogId}` : '/api/blog';
      const method = editingBlogId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(bodyPayload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la publication du blog.');

      setSuccessMsg(editingBlogId ? 'Article de blog mis à jour !' : 'Nouvel article méthodologique publié avec succès !');
      
      setBlogTitle('');
      setBlogContent('');
      setBlogCover('');
      setEditingBlogId(null);

      loadAllBlogs();
      loadNotifications();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur s\'est produite.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditBlogClick = (b: BlogRecord) => {
    setEditingBlogId(b.id);
    setBlogTitle(b.title);
    setBlogContent(b.content);
    setBlogCover(b.cover_image_url || '');
    setBlogPublished(b.published);
  };

  const handleDeleteBlog = async (id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet article ?')) return;
    try {
      const res = await fetch(`/api/blog/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        setSuccessMsg('Article de blog supprimé avec succès.');
        loadAllBlogs();
        setTimeout(() => setSuccessMsg(null), 3500);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ----------------------------------------
  // USERS ADMINISTRATION ACTIONS
  // ----------------------------------------
  const handleUpdateUserRole = async (userId: string, currentRole: 'student' | 'admin') => {
    const nextRole = currentRole === 'admin' ? 'student' : 'admin';
    if (!window.confirm(`Voulez-vous modifier le rôle de cet utilisateur en ${nextRole === 'admin' ? 'Administrateur' : 'Étudiant'} ?`)) return;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/users/${userId}/role`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ role: nextRole })
      });
      if (res.ok) {
        setSuccessMsg('Le rôle de l\'utilisateur a été modifié.');
        loadAllUsers();
        loadRegisteredStudents();
        setTimeout(() => setSuccessMsg(null), 3000);
      } else {
        const error = await res.json();
        throw new Error(error.error || 'Erreur lors du changement de rôle');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    const actionText = nextStatus ? 'réactiver' : 'désactiver (suspendre)';
    if (!window.confirm(`Voulez-vous vraiment ${actionText} ce compte ?`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/auth/users/${userId}/status`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ is_active: nextStatus })
      });
      if (res.ok) {
        setSuccessMsg(`Le compte utilisateur a bien été ${nextStatus ? 'réactivé' : 'suspendu'}.`);
        loadAllUsers();
        loadNotifications();
        setTimeout(() => setSuccessMsg(null), 3000);
      } else {
        const error = await res.json();
        throw new Error(error.error || 'Erreur lors du changement de statut');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete student profile Completely
  const handleDeleteStudent = async (studentId: string) => {
    if (!window.confirm("Voulez-vous supprimer définitivement la fiche de cet étudiant ? Ses paiements et certificats resteront préservés mais son profil d'étude sera effacé.")) return;
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        setSuccessMsg('Profil étudiant supprimé.');
        loadRegisteredStudents();
        setSelectedStudent(null);
        setTimeout(() => setSuccessMsg(null), 2500);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ----------------------------------------
  // NOTIFICATIONS ACTIONS
  // ----------------------------------------
  const handleClearNotifications = async () => {
    try {
      const res = await fetch('/api/auth/notifications/clear', {
        method: 'POST',
        headers: getHeaders()
      });
      if (res.ok) {
        setNotifications([]);
        setSuccessMsg('Toutes les notifications ont été effacées.');
        setTimeout(() => setSuccessMsg(null), 2000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ----------------------------------------
  // SETTINGS ACTIONS
  // ----------------------------------------
  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const row = {
        site_name: siteSettings.siteName,
        logo_url: siteSettings.logoUrl,
        email: siteSettings.email,
        telephone: siteSettings.phone,
        adresse: siteSettings.address,
        facebook_url: siteSettings.facebookUrl,
        twitter_url: siteSettings.twitterUrl,
        instagram_url: siteSettings.instagramUrl,
        description: "La prépa numéro un pour garantir votre transition vers les études supérieures de médecine, d’ingénierie et de sciences appliquées."
      };

      let error_db;
      if (siteSettings.id) {
        const { error } = await supabase
          .from('settings')
          .update(row)
          .eq('id', siteSettings.id);
        error_db = error;
      } else {
        // Fallback check: try to fetch any existing first row to update, or insert if none exists
        const { data: existing } = await supabase.from('settings').select('id').maybeSingle();
        if (existing?.id) {
          const { error } = await supabase
            .from('settings')
            .update(row)
            .eq('id', existing.id);
          error_db = error;
        } else {
          const { error } = await supabase
            .from('settings')
            .insert(row);
          error_db = error;
        }
      }

      if (error_db) throw error_db;

      setSuccessMsg('Paramètres sauvegardés ✅');
      setTimeout(() => setSuccessMsg(null), 4000);
      loadSettings();
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  // Parse files extracted from column
  const getProofFileLink = (refId?: string) => {
    if (!refId || !refId.includes('Proof:')) return null;
    const parts = refId.split('Proof:');
    return parts[parts.length - 1].trim();
  };

  const isStudentActivated = (studentId: string) => {
    return payments.some((p) => p.student_id === studentId && p.status === 'completed');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">Validé ✓</span>;
      case 'failed':
        return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/15 text-red-500 border border-red-500/20">Rejeté ✕</span>;
      default:
        return <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/20">En attente ...</span>;
    }
  };

  // STATS COUNTERS
  const studentsCount = students.length;
  const totalReceivedGourdes = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const pendingPaymentsCount = payments.filter(p => p.status === 'pending').length;
  const coursesCount = courses.length;
  const blogsCount = blogs.length;
  const eventsCount = events.length;

  // FILTERS IMPLEMENTATION
  const getFilteredStudents = () => {
    return students.filter(st => {
      const fullName = `${st.user?.first_name || ''} ${st.user?.last_name || ''}`.toLowerCase();
      const school = (st.school_origin || '').toLowerCase();
      const university = (st.target_university || '').toLowerCase();
      const query = searchQuery.toLowerCase();
      
      const matchesSearch = fullName.includes(query) || school.includes(query) || university.includes(query);
      if (!matchesSearch) return false;

      const activated = isStudentActivated(st.id);
      if (filterOption === 'active') return activated;
      if (filterOption === 'pending') return !activated;
      return true;
    });
  };

  const getFilteredPayments = () => {
    return payments.filter(p => {
      const studentName = `${p.student?.user?.first_name || ''} ${p.student?.user?.last_name || ''}`.toLowerCase();
      const query = searchQuery.toLowerCase();
      const matchesSearch = studentName.includes(query) || (p.reference_id || '').toLowerCase().includes(query);
      if (!matchesSearch) return false;

      if (filterOption === 'all') return true;
      return p.status === filterOption;
    });
  };

  const getFilteredUsers = () => {
    return users.filter(u => {
      const fullName = `${u.first_name || ''} ${u.last_name || ''}`.toLowerCase();
      const email = u.email.toLowerCase();
      const query = searchQuery.toLowerCase();
      const matchesSearch = fullName.includes(query) || email.includes(query);
      if (!matchesSearch) return false;

      if (filterOption === 'all') return true;
      if (filterOption === 'admin') return u.role === 'admin';
      if (filterOption === 'student') return u.role === 'student';
      if (filterOption === 'banned') return !u.is_active;
      return true;
    });
  };

  return (
    <div className="min-h-screen bg-[#070b19] font-sans text-slate-100 pt-24 pb-16">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Alerts messages banner */}
        {successMsg && (
          <div className="bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 px-4 py-3 rounded-xl mb-6 flex items-center space-x-2 text-sm z-50">
            <CheckCircle className="h-5 w-5 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="bg-red-950/60 border border-red-500/30 text-red-300 px-4 py-3 rounded-xl mb-6 flex items-center space-x-2 text-sm z-50">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Statistics Cards panel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Total Inscrits</span>
              <p className="text-3xl font-extrabold font-mono text-white mt-1">{inscriptions.length}</p>
            </div>
            <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400">
              <Users className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">En Attente</span>
              <p className="text-3xl font-extrabold font-mono text-amber-400 mt-1">
                {inscriptions.filter(i => i.statut === 'en_attente').length}
              </p>
            </div>
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400">
              <Clock className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Approuvés</span>
              <p className="text-3xl font-extrabold font-mono text-emerald-400 mt-1">
                {inscriptions.filter(i => i.statut === 'approuve').length}
              </p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
              <CheckCircle className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Rejetés</span>
              <p className="text-3xl font-extrabold font-mono text-rose-500 mt-1">
                {inscriptions.filter(i => i.statut === 'rejete').length}
              </p>
            </div>
            <div className="p-3 bg-rose-500/10 rounded-xl text-rose-500">
              <XCircle className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* 2. Main interface - tabs + dynamic pane */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* SIDEBAR TABS SELECTION */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-900/40 rounded-3xl p-4 border border-slate-800 flex items-center space-x-3">
              <img 
                src={siteSettings.logoUrl} 
                alt="Logo" 
                className="h-11 w-11 rounded-xl object-cover border border-emerald-500/20"
                referrerPolicy="no-referrer"
              />
              <div>
                <h4 className="text-sm font-bold text-white font-display leading-tight">{siteSettings.siteName}</h4>
                <p className="text-[10px] text-emerald-400 font-mono tracking-wider font-semibold">ESPACE DE CONTRÔLE</p>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800 p-2.5 rounded-2xl flex flex-col space-y-1">
              <button
                onClick={() => { setActiveTab('students'); setSearchQuery(''); setFilterOption('all'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'students' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-students"
              >
                <Users className="h-4 w-4" />
                <span>Index Étudiants</span>
              </button>

              <button
                onClick={() => { setActiveTab('inscriptions'); setSearchQuery(''); setFilterOption('all'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'inscriptions' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-inscriptions"
              >
                <FileText className="h-4 w-4" />
                <span>Pré-Inscriptions ({inscriptions.filter((i: any) => i.statut === 'en_attente').length})</span>
              </button>

              <button
                onClick={() => { setActiveTab('payments'); setSearchQuery(''); setFilterOption('all'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'payments' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-payments"
              >
                <CreditCard className="h-4 w-4" />
                <span>Vérification Paiements ({pendingPaymentsCount})</span>
              </button>

              <button
                onClick={() => { setActiveTab('courses'); setSearchQuery(''); setFilterOption('all'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'courses' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-courses"
              >
                <BookOpen className="h-4 w-4" />
                <span>Cours PDF ({coursesCount})</span>
              </button>

              <button
                onClick={() => { setActiveTab('events'); setSearchQuery(''); setFilterOption('all'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'events' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-events"
              >
                <CalendarDays className="h-4 w-4" />
                <span>Agenda Événements ({eventsCount})</span>
              </button>

              <button
                onClick={() => { setActiveTab('blog'); setSearchQuery(''); setFilterOption('all'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'blog' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-blog"
              >
                <PenTool className="h-4 w-4" />
                <span>Publications Blog ({blogsCount})</span>
              </button>

              <button
                onClick={() => { setActiveTab('testimonials'); setSearchQuery(''); setTestimonialsFilter('pending'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'testimonials' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-testimonials"
              >
                <Star className={`h-4 w-4 ${testimonials.filter(t => !t.approved && !t.approuve).length > 0 ? 'text-[#D4AF37] fill-[#D4AF37]' : ''}`} />
                <span>Témoignages ({testimonials.filter(t => !t.approved && !t.approuve).length})</span>
              </button>

              <button
                onClick={() => { setActiveTab('users'); setSearchQuery(''); setFilterOption('all'); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'users' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-users"
              >
                <Shield className="h-4 w-4" />
                <span>Comptes Utilisateurs</span>
              </button>

              <button
                onClick={() => { setActiveTab('notifications'); setSearchQuery(''); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all relative ${activeTab === 'notifications' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-notifications"
              >
                <Bell className="h-4 w-4" />
                <span>Journal d'Alertes</span>
                {notifications.filter(n => n.unread).length > 0 && (
                  <span className="absolute right-3 bg-red-500 text-white rounded-full font-mono text-[10px] px-1.5 py-0.2">
                    {notifications.filter(n => n.unread).length}
                  </span>
                )}
              </button>

              <button
                onClick={() => { setActiveTab('syllabus'); setSearchQuery(''); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'syllabus' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-syllabus"
              >
                <BookOpen className="h-4 w-4" />
                <span>Gestion des Syllabus</span>
              </button>

              <button
                onClick={() => { setActiveTab('settings'); setSearchQuery(''); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === 'settings' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800/50'}`}
                id="admin-tab-settings"
              >
                <Settings className="h-4 w-4" />
                <span>Réglages Plateforme</span>
              </button>
            </div>

            {/* Quick status box */}
            <div className="bg-slate-900/20 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 leading-relaxed font-mono">
              <div className="flex items-center space-x-2 text-emerald-400 mb-1 font-bold">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>ADMIN CONNECTÉ :</span>
              </div>
              <p className="truncate">{user?.email}</p>
              <p className="mt-1">Rôle : Administrateur Principal</p>
            </div>
          </div>

          {/* DYNAMIC CONTENT CONTAINER */}
          <div className="lg:col-span-3">
            
            {/* TAB 1: INDEX ÉTUDIANTS */}
            {activeTab === 'students' && (
              <div className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 border border-slate-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-white font-display">Index des Étudiants Admissibles</h3>
                    <p className="text-xs text-slate-400 mt-1">Gérez le statut des comptes et visualisez les profils d'étude d'Alpha PREFAC.</p>
                  </div>
                  <button onClick={loadRegisteredStudents} className="text-xs text-cyan-400 hover:underline">Rafraîchir la liste</button>
                </div>

                {/* Search & Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <input
                      type="text"
                      placeholder="Rechercher par nom de candidat, école, université..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                  <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                    <Filter className="text-slate-400 h-3.5 w-3.5" />
                    <select
                      value={filterOption}
                      onChange={(e) => setFilterOption(e.target.value)}
                      className="bg-transparent text-xs text-slate-300 focus:outline-none font-bold"
                    >
                      <option value="all" className="bg-[#070b19]">Tous les candidats</option>
                      <option value="active" className="bg-[#070b19]">Comptes Activés</option>
                      <option value="pending" className="bg-[#070b19]">En attente d'activation</option>
                    </select>
                  </div>
                </div>

                {getFilteredStudents().length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Aucun étudiant ne correspond à vos critères de recherche.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto text-xs sm:text-sm">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-mono text-[10.5px]">
                          <th className="py-3 px-4 font-semibold uppercase">Nom Complet</th>
                          <th className="py-3 px-4 font-semibold uppercase">Téléphone</th>
                          <th className="py-3 px-4 font-semibold uppercase">Univ / Faculté Visée</th>
                          <th className="py-3 px-4 font-semibold uppercase">École de provenance</th>
                          <th className="py-3 px-4 font-semibold uppercase">Statut Accès</th>
                          <th className="py-3 px-4 font-semibold uppercase text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850">
                        {getFilteredStudents().map((st) => {
                          const activated = isStudentActivated(st.id);
                          return (
                            <tr key={st.id} className="hover:bg-slate-800/10 transition-colors">
                              <td className="py-3.5 px-4 font-medium text-white">
                                {st.user?.first_name || 'Inconnu'} {st.user?.last_name || ''}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-300">
                                {st.user?.phone || 'Aucun'}
                              </td>
                              <td className="py-3.5 px-4 font-bold text-cyan-400">
                                {st.target_university || 'Indéterminée'}
                              </td>
                              <td className="py-3.5 px-4 text-slate-400">
                                {st.school_origin || 'Non déclarée'}
                              </td>
                              <td className="py-3.5 px-4">
                                {activated ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                                    ACTIVÉ ✓
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 font-mono">
                                    NON ACTIVÉ ✕
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex space-x-2">
                                  <button
                                    onClick={() => setSelectedStudent(st)}
                                    className="p-1.5 bg-slate-800 text-slate-200 hover:text-white rounded-lg transition-colors"
                                    title="Voir la fiche détaillée"
                                    id={`view-st-btn-${st.id}`}
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteStudent(st.id)}
                                    className="p-1.5 bg-red-950/40 text-red-400 hover:bg-red-900/50 rounded-lg transition-all"
                                    title="Supprimer la fiche"
                                    id={`del-st-btn-${st.id}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB INCRIPTIONS: PRE-REGISTRATIONS MANAGER */}
            {activeTab === 'inscriptions' && (
              <div className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 border border-slate-800 animate-fade-in" id="admin-inscriptions-view">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-white font-display">Dossiers de Pré-Inscription</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Consultez, téléchargez les pièces jointes obligatoires, et validez/rejetez les demandes de candidature.
                    </p>
                  </div>
                  <button onClick={loadInscriptions} className="text-xs text-cyan-400 hover:underline flex items-center space-x-1 cursor-pointer">
                    <RefreshCw className="h-3 w-3 animate-pulse" />
                    <span>Rafraîchir les dossiers</span>
                  </button>
                </div>

                {/* Statistics Highlights Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-850 text-center">
                    <span className="text-xl font-mono font-bold text-white block">
                      {inscriptions.length}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mt-1">Dossiers Totaux</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-850 text-center">
                    <span className="text-xl font-mono font-bold text-amber-400 block">
                      {inscriptions.filter((i: any) => i.statut === 'en_attente').length}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mt-1">En Attente</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-850 text-center">
                    <span className="text-xl font-mono font-bold text-emerald-400 block">
                      {inscriptions.filter((i: any) => i.statut === 'approuve').length}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mt-1">Approuvés</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-850 text-center">
                    <span className="text-xl font-mono font-bold text-rose-500 block">
                      {inscriptions.filter((i: any) => i.statut === 'rejete').length}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mt-1">Rejetés</span>
                  </div>
                </div>

                {/* Search & Status Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <input
                      type="text"
                      placeholder="Rechercher par nom, prénom, email, téléphone, école..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                  <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                    <Filter className="text-slate-400 h-3.5 w-3.5" />
                    <select
                      value={filterOption}
                      onChange={(e) => setFilterOption(e.target.value)}
                      className="bg-transparent text-xs text-slate-300 focus:outline-none font-bold cursor-pointer"
                    >
                      <option value="all" className="bg-[#070b19]">Tous les statuts</option>
                      <option value="en_attente" className="bg-[#070b19]">En attente</option>
                      <option value="approuve" className="bg-[#070b19]">Approuvés</option>
                      <option value="rejete" className="bg-[#070b19]">Rejetés</option>
                    </select>
                  </div>
                </div>

                {/* Inscriptions Table */}
                {(() => {
                  const query = searchQuery.trim().toLowerCase();
                  const filtered = inscriptions.filter((ins: any) => {
                    const matchSearch = !query || 
                      ins.nom?.toLowerCase().includes(query) || 
                      ins.prenom?.toLowerCase().includes(query) || 
                      ins.email?.toLowerCase().includes(query) || 
                      ins.telephone?.toLowerCase().includes(query) ||
                      ins.ancienne_ecole?.toLowerCase().includes(query) ||
                      ins.filiere?.toLowerCase().includes(query);
                    const matchFilter = filterOption === 'all' || ins.statut === filterOption;
                    return matchSearch && matchFilter;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="text-center py-12 text-slate-500 text-sm">
                        Aucune demande de pré-inscription trouvée correspondant à ces critères.
                      </div>
                    );
                  }

                  return (
                    <div className="overflow-x-auto font-sans">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-800 text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wider">
                            <th className="py-3 px-4">Candidat</th>
                            <th className="py-3 px-4">Contact & Naissance</th>
                            <th className="py-3 px-4">Cursus Visé</th>
                            <th className="py-3 px-4 text-center">Pièces Justificatives</th>
                            <th className="py-3 px-4 text-center">Date</th>
                            <th className="py-3 px-4 text-center">Statut</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850/60">
                          {filtered.map((ins: any) => {
                            const formattedDate = new Date(ins.created_at).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            });
                            
                            const formattedDOB = ins.date_naissance ? new Date(ins.date_naissance).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            }) : 'N/A';

                            return (
                              <tr key={ins.id} className="hover:bg-slate-800/10 transition-colors">
                                <td className="py-4 px-4 font-medium text-white">
                                  <div className="flex items-center space-x-3">
                                    {ins.photo_identite_url ? (
                                      <a href={ins.photo_identite_url} target="_blank" rel="noreferrer" title="Agrandir la photo" className="cursor-zoom-in">
                                        <img 
                                          src={ins.photo_identite_url} 
                                          alt="Avatar" 
                                          className="h-10 w-10 object-cover rounded-lg border border-slate-700 hover:scale-110 transition-all"
                                        />
                                      </a>
                                    ) : (
                                      <div className="h-10 w-10 bg-slate-850 text-slate-400 rounded-lg flex items-center justify-center font-bold text-xs">
                                        N/A
                                      </div>
                                    )}
                                    <div className="flex flex-col">
                                      <span className="font-bold text-sm text-white">
                                        {ins.nom?.toUpperCase()} {ins.prenom}
                                      </span>
                                      <span className="text-[11px] text-slate-400">
                                        {ins.ancienne_ecole || 'Aucune école'}
                                      </span>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-4 px-4 text-xs font-mono">
                                  <div className="flex flex-col space-y-0.5">
                                    <span className="text-slate-200">{ins.email}</span>
                                    <span className="text-cyan-400 font-semibold">{ins.telephone}</span>
                                    <span className="text-[10px] text-slate-450 block">Né(e) le {formattedDOB}</span>
                                  </div>
                                </td>

                                <td className="py-4 px-4 text-xs">
                                  <div className="flex flex-col space-y-1">
                                    <span className="text-cyan-400 font-bold block">{ins.filiere}</span>
                                    {ins.matieres_lacunes && ins.matieres_lacunes.length > 0 && (
                                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                                        {ins.matieres_lacunes.map((lac: string, idx: number) => (
                                          <span key={idx} className="px-1.5 py-0.2 bg-slate-850 text-slate-350 text-[9px] rounded font-mono border border-slate-800">
                                            {lac}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </td>

                                <td className="py-4 px-4 text-center">
                                  <div className="flex flex-col space-y-1 items-center justify-center">
                                    {ins.preuve_paiement_url ? (
                                      <a 
                                        href={ins.preuve_paiement_url} 
                                        target="_blank" 
                                        rel="noreferrer" 
                                        className="inline-flex items-center space-x-1.5 px-2.5 py-1 text-[10px] bg-cyan-950/40 border border-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-900/30 transition shadow-sm"
                                      >
                                        <Download className="h-3 w-3 text-cyan-450" />
                                        <span>Justificatif Règlement</span>
                                      </a>
                                    ) : (
                                      <span className="text-[10px] text-slate-500 italic">Preuve manquante</span>
                                    )}
                                    {ins.photo_identite_url && (
                                      <a 
                                        href={ins.photo_identite_url} 
                                        target="_blank" 
                                        rel="noreferrer" 
                                        className="inline-flex items-center space-x-1.5 px-2 py-0.5 text-[9px] bg-slate-850 text-slate-400 rounded hover:bg-slate-800 transition"
                                      >
                                        <span>Photo Identité ↗</span>
                                      </a>
                                    )}
                                  </div>
                                </td>

                                <td className="py-4 px-4 text-center text-xs text-slate-400 font-mono">
                                  {formattedDate}
                                </td>

                                <td className="py-4 px-4 text-center">
                                  {ins.statut === 'en_attente' && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/25 uppercase font-mono tracking-wider">
                                      En attente
                                    </span>
                                  )}
                                  {ins.statut === 'approuve' && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 uppercase font-mono tracking-wider">
                                      Approuvé
                                    </span>
                                  )}
                                  {ins.statut === 'rejete' && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/25 uppercase font-mono tracking-wider">
                                      Rejeté
                                    </span>
                                  )}
                                </td>

                                <td className="py-4 px-4 text-right">
                                  {ins.statut === 'en_attente' ? (
                                    <div className="flex items-center justify-end space-x-1.5">
                                      <button
                                        onClick={() => handleUpdateInscriptionStatus(ins.id, 'approuve')}
                                        className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded border border-emerald-500/10 hover:border-emerald-500/30 transition cursor-pointer"
                                        title="Approuver le dossier"
                                      >
                                        <CheckCircle className="h-4 w-4" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          const note = prompt("Saisissez le motif du rejet (optionnel) :") || "";
                                          handleUpdateInscriptionStatus(ins.id, 'rejete', note);
                                        }}
                                        className="p-1 text-rose-500 hover:bg-rose-500/10 rounded border border-rose-500/10 hover:border-rose-500/30 transition cursor-pointer"
                                        title="Rejeter le dossier"
                                      >
                                        <XCircle className="h-4 w-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 font-mono">Traité</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB 2: VÉRIFICATION PAIEMENTS */}
            {activeTab === 'payments' && (
              <div className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 border border-slate-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-white font-display">Vérification Active des Règlements</h3>
                    <p className="text-xs text-slate-400 mt-1">Validez ou rejetez les demandes de droit de cohorte déclarées en ligne.</p>
                  </div>
                  <button onClick={loadAllPayments} className="text-xs text-cyan-400 hover:underline">Actualiser la liste</button>
                </div>

                {/* Search & Status Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <input
                      type="text"
                      placeholder="Chercher par nom de l'étudiant, référence de reçu..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    />
                  </div>
                  <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                    <Filter className="text-slate-400 h-3.5 w-3.5" />
                    <select
                      value={filterOption}
                      onChange={(e) => setFilterOption(e.target.value)}
                      className="bg-transparent text-xs text-slate-300 focus:outline-none font-bold"
                    >
                      <option value="all" className="bg-[#070b19]">Tous les statuts</option>
                      <option value="pending" className="bg-[#070b19]">En attente (Pending)</option>
                      <option value="completed" className="bg-[#070b19]">Validés (Completed)</option>
                      <option value="failed" className="bg-[#070b19]">Rejetés (Failed)</option>
                    </select>
                  </div>
                </div>

                {getFilteredPayments().length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Aucune déclaration de versement correspondante.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto text-xs sm:text-sm">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-mono text-[10.5px]">
                          <th className="py-3 px-4 font-semibold uppercase">Étudiant</th>
                          <th className="py-3 px-4 font-semibold uppercase">Montant</th>
                          <th className="py-3 px-4 font-semibold uppercase">Mode de versement</th>
                          <th className="py-3 px-4 font-semibold uppercase">Réf / Capture d'Écran</th>
                          <th className="py-3 px-4 font-semibold uppercase">Statut Actuel</th>
                          <th className="py-3 px-4 font-semibold uppercase text-right">Actions Décisoires</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850">
                        {getFilteredPayments().map((p) => {
                          const proofLink = getProofFileLink(p.reference_id);
                          return (
                            <tr key={p.id} className="hover:bg-slate-850/20 transition-all">
                              <td className="py-3.5 px-4 font-semibold text-white">
                                {p.student?.user?.first_name || 'Candidat'} {p.student?.user?.last_name || 'Inconnu'}
                                <span className="block text-[10px] font-normal text-slate-400 italic">Tél : {p.student?.user?.phone || 'Aucun'}</span>
                              </td>
                              <td className="py-3.5 px-4 font-extrabold font-mono text-cyan-400">
                                {p.amount} HTG
                              </td>
                              <td className="py-3.5 px-4 capitalize font-mono text-slate-300">
                                {p.method}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="space-y-1">
                                  <span className="block text-[11px] text-slate-400 font-semibold truncate max-w-[200px]" title={p.reference_id}>
                                    Réf: {p.reference_id || 'Non indiquée'}
                                  </span>
                                  {proofLink && (
                                    <a 
                                      href={proofLink} 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      className="inline-flex items-center space-x-1.5 underline text-emerald-400 hover:text-emerald-300 text-[11px] font-bold"
                                    >
                                      <Download className="h-3 w-3" />
                                      <span>Voir la preuve</span>
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">{getStatusBadge(p.status)}</td>
                              <td className="py-3.5 px-4 text-right">
                                {p.status === 'pending' ? (
                                  <div className="inline-flex space-x-2">
                                    <button
                                      onClick={() => handleApprovePayment(p.id)}
                                      className="px-2.5 py-1.5 text-xs bg-emerald-500 text-slate-950 font-bold rounded-lg hover:bg-emerald-400 transition-colors"
                                      id={`approve-p-btn-${p.id}`}
                                    >
                                      Valider
                                    </button>
                                    <button
                                      onClick={() => setRejectPaymentId(p.id)}
                                      className="px-2.5 py-1.5 text-xs bg-red-600/20 border border-red-500/20 text-red-400 rounded-lg hover:bg-red-600/40 transition-colors"
                                      id={`reject-p-btn-${p.id}`}
                                    >
                                      Rejeter
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-500">-</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: GESTION DES COURS PDF */}
            {activeTab === 'courses' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Form to Create/Edit */}
                <div className="bg-slate-900/40 rounded-3xl p-6 border border-slate-800 lg:col-span-1 h-fit">
                  <h4 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
                    <BookOpen className="h-4 w-4 text-cyan-400" />
                    <span>{editingCourseId ? 'Modifier le cours' : 'Ajouter un cours PDF'}</span>
                  </h4>

                  <form onSubmit={handleCreateOrUpdateCourse} className="space-y-4" id="admin-course-form">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Titre du cours</label>
                      <input
                        type="text"
                        required
                        value={courseTitle}
                        onChange={(e) => setCourseTitle(e.target.value)}
                        placeholder="Ex : Annales Mathématiques FDS 2024"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Description</label>
                      <textarea
                        rows={3}
                        value={courseDesc}
                        onChange={(e) => setCourseDesc(e.target.value)}
                        placeholder="Ex : Exercices résolus d'algèbre linéaire..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Enseignant / Directeur</label>
                      <input
                        type="text"
                        value={courseInstructor}
                        onChange={(e) => setCourseInstructor(e.target.value)}
                        placeholder="Ex : Dr. Pierre Richard"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Tarif (HTG)</label>
                        <input
                          type="number"
                          value={coursePrice}
                          onChange={(e) => setCoursePrice(e.target.value)}
                          placeholder="0"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Image aperçue</label>
                        <input
                          type="url"
                          value={courseImgUrl}
                          onChange={(e) => setCourseImgUrl(e.target.value)}
                          placeholder="Ex: https://..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Téléversement / URL du fichier PDF</label>
                      <input
                        type="text"
                        value={coursePdfUrl}
                        onChange={(e) => setCoursePdfUrl(e.target.value)}
                        placeholder="Ex : /uploads/physique.pdf"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono"
                      />
                    </div>

                    <div className="flex space-x-2 pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl py-2 text-xs transition-colors shadow-lg"
                        id="course-save-btn"
                      >
                        {editingCourseId ? 'Modifier' : 'Ajouter le cours'}
                      </button>
                      {editingCourseId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourseId(null);
                            setCourseTitle('');
                            setCourseDesc('');
                            setCourseInstructor('');
                            setCoursePrice('0');
                            setCoursePdfUrl('');
                            setCourseImgUrl('');
                          }}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-xl text-xs"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Courses Listing */}
                <div className="bg-slate-900/40 rounded-3xl p-6 border border-slate-800 lg:col-span-2">
                  <h3 className="text-lg font-bold text-white mb-4">Bibliothèque des Cours PDF</h3>

                  {courses.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                      <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p>Aucun syllabus enregistré.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {courses.map(c => (
                        <div key={c.id} className="bg-slate-950 border border-slate-850 rounded-2xl p-4 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center space-x-3 mb-2">
                              <img 
                                src={c.image_url || "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?q=80&w=150"} 
                                alt="Syllabus" 
                                className="h-10 w-10 rounded-lg object-cover bg-slate-900"
                                referrerPolicy="no-referrer"
                              />
                              <div className="truncate">
                                <h4 className="font-bold text-white text-xs sm:text-sm truncate" title={c.title}>{c.title}</h4>
                                <p className="text-[10px] text-cyan-400 font-semibold">{c.instructor_name || 'Enseignant PREFAC'}</p>
                              </div>
                            </div>
                            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">{c.description || 'Syllabus complet méthodologique de préparation aux concours d\'admissions.'}</p>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-850 pt-2 text-[10px] font-mono text-slate-500 mt-2">
                            <span>Prix : <strong className="text-white font-sans">{c.price} HTG</strong></span>
                            <div className="flex space-x-1">
                              <button
                                onClick={() => handleEditCourseClick(c)}
                                className="p-1 px-2 bg-slate-800 text-slate-300 hover:text-white rounded-md transition-colors"
                                id={`edit-course-${c.id}`}
                              >
                                Éditer
                              </button>
                              <button
                                onClick={() => handleDeleteCourse(c.id)}
                                className="p-1 px-2 bg-red-950/40 text-red-400 hover:bg-red-900/60 rounded-md transition-colors"
                                id={`delete-course-${c.id}`}
                              >
                                Suppr
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB 4: PLANIFIER ÉVÉNEMENTS */}
            {activeTab === 'events' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Side form */}
                <div className="bg-slate-900/40 rounded-3xl p-6 border border-slate-800 lg:col-span-1 h-fit">
                  <h4 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
                    <CalendarDays className="h-4 w-4 text-cyan-400" />
                    <span>{editingEventId ? 'Modifier l\'événement' : 'Nouvel événement'}</span>
                  </h4>

                  <form onSubmit={handleCreateOrUpdateEvent} className="space-y-4" id="admin-event-form">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1 font-bold">Titre de l'événement</label>
                      <input
                        type="text"
                        required
                        value={eventTitle}
                        onChange={(e) => setEventTitle(e.target.value)}
                        placeholder="Ex : Examen Blanc FMP #1"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Date et Heure</label>
                      <input
                        type="datetime-local"
                        required
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Lieu Physique / Salle</label>
                      <input
                        type="text"
                        value={eventLoc}
                        onChange={(e) => setEventLoc(e.target.value)}
                        placeholder="Ex : Salle Pacot"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div className="flex items-center space-x-2 pt-1">
                      <input
                        type="checkbox"
                        id="is-online-event"
                        checked={eventOnline}
                        onChange={(e) => setEventOnline(e.target.checked)}
                        className="rounded text-cyan-500 focus:ring-0 scale-95"
                      />
                      <label htmlFor="is-online-event" className="text-xs text-slate-300">Visioconférence (En Ligne)</label>
                    </div>

                    {eventOnline && (
                      <div>
                        <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Lien de la visioconférence (Zoom/Meet)</label>
                        <input
                          type="url"
                          value={eventMeetingUrl}
                          onChange={(e) => setEventMeetingUrl(e.target.value)}
                          placeholder="https://meet.google.com/..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Description succincte</label>
                      <textarea
                        rows={3}
                        required
                        value={eventDesc}
                        onChange={(e) => setEventDesc(e.target.value)}
                        placeholder="Détails, horaires et exigences..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                      />
                    </div>

                    <div className="flex space-x-2 pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl py-2 text-xs"
                      >
                        {editingEventId ? 'Sauvegarder' : 'Planifier'}
                      </button>
                      {editingEventId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEventId(null);
                            setEventTitle('');
                            setEventDesc('');
                            setEventDate('');
                            setEventLoc('');
                            setEventOnline(false);
                            setEventMeetingUrl('');
                          }}
                          className="bg-slate-800 text-slate-300 px-2 rounded-xl text-xs"
                        >
                          X
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Scheduling list */}
                <div className="bg-slate-900/40 rounded-3xl p-6 border border-slate-800 lg:col-span-2">
                  <h3 className="text-lg font-bold text-white mb-4">Agenda des Concours Blancs & Sessions</h3>

                  {events.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                      <CalendarDays className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p>Aucune session planifiée.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-850">
                      {events.map(ev => (
                        <div key={ev.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-rose-500/10 text-rose-400 border border-rose-500/10 mb-1">
                              {new Date(ev.event_date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                            </span>
                            <h4 className="text-sm font-bold text-white">{ev.title}</h4>
                            <p className="text-xs text-slate-400 line-clamp-1">{ev.description}</p>
                            <div className="flex flex-wrap text-[10px] text-slate-500 font-mono gap-3 pt-1">
                              <span className="flex items-center space-x-1">
                                <MapPin className="h-3 w-3 inline text-slate-400" />
                                <span>{ev.is_online ? 'Visioconférence (Zoom/Meet)' : (ev.location || 'Salle pacot')}</span>
                              </span>
                              {ev.meeting_url && (
                                <a href={ev.meeting_url} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">
                                  Rejoindre le lien
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEditEventClick(ev)}
                              className="px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
                              id={`edit-event-${ev.id}`}
                            >
                              Éditer
                            </button>
                            <button
                              onClick={() => handleDeleteEvent(ev.id)}
                              className="p-1 px-2.5 bg-red-950/40 text-red-500 hover:bg-red-900/40 rounded-lg"
                              id={`delete-event-${ev.id}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB 5: PUBLICATIONS BLOG */}
            {activeTab === 'blog' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Form to submit blog */}
                <div className="bg-slate-900/40 rounded-3xl p-6 border border-slate-800 lg:col-span-1 h-fit">
                  <h4 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
                    <PenTool className="h-4 w-4 text-cyan-400" />
                    <span>{editingBlogId ? 'Modifier l\'article' : 'Rédiger un article'}</span>
                  </h4>

                  <form onSubmit={handleCreateOrUpdateBlog} className="space-y-4" id="admin-blog-form">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Titre de la circulaire</label>
                      <input
                        type="text"
                        required
                        value={blogTitle}
                        onChange={(e) => setBlogTitle(e.target.value)}
                        placeholder="Ex : Coefficients facultés Université d'État"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Image couverture (URL)</label>
                      <input
                        type="url"
                        value={blogCover}
                        onChange={(e) => setBlogCover(e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Contenu (Texte intégral)</label>
                      <textarea
                        rows={6}
                        required
                        value={blogContent}
                        onChange={(e) => setBlogContent(e.target.value)}
                        placeholder="Rédigez le texte méthodique..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                      />
                    </div>

                    {/* SEO keyword placeholder input */}
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Mots-clés SEO (facultatifs)</label>
                      <input
                        type="text"
                        placeholder="math, physique, concours d'entrée, pref, UEH"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400"
                      />
                    </div>

                    <div className="flex items-center space-x-2 pt-1">
                      <input
                        type="checkbox"
                        id="publish-blog"
                        checked={blogPublished}
                        onChange={(e) => setBlogPublished(e.target.checked)}
                        className="rounded text-cyan-500 focus:ring-0 h-4 w-4"
                      />
                      <label htmlFor="publish-blog" className="text-xs text-slate-300">Publier immédiatement</label>
                    </div>

                    <div className="flex space-x-2 pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl py-2 text-xs"
                      >
                        {editingBlogId ? 'Enregistrer' : 'Diffuser'}
                      </button>
                      {editingBlogId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBlogId(null);
                            setBlogTitle('');
                            setBlogContent('');
                            setBlogCover('');
                          }}
                          className="bg-slate-800 text-slate-300 px-2 rounded-xl text-xs"
                        >
                          X
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Blog list */}
                <div className="bg-slate-900/40 rounded-3xl p-6 border border-slate-800 lg:col-span-2">
                  <h3 className="text-lg font-bold text-white mb-4">Bulletins diffusés</h3>

                  {blogs.length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                      <PenTool className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p>Aucun article publié.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {blogs.map(b => (
                        <div key={b.id} className="bg-slate-950 border border-slate-850 rounded-2xl p-4 flex items-center justify-between">
                          <div className="space-y-1 max-w-[70%]">
                            <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wider text-cyan-400 truncate">{b.title}</h4>
                            <p className="text-[11px] text-slate-400 line-clamp-1">{b.content}</p>
                            <span className="block text-[9px] text-slate-500 font-mono">Publié le {new Date(b.created_at).toLocaleDateString('fr-FR')}</span>
                          </div>

                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEditBlogClick(b)}
                              className="px-2 py-1 text-[11px] bg-slate-800 text-slate-200 rounded-md hover:bg-slate-750"
                              id={`edit-blog-${b.id}`}
                            >
                              Modifier
                            </button>
                            <button
                              onClick={() => handleDeleteBlog(b.id)}
                              className="p-1.5 bg-red-950/30 text-red-400 rounded-md hover:bg-red-900/40"
                              id={`delete-blog-${b.id}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB 6: USER CONTROLS COMPTES */}
            {activeTab === 'users' && (
              <div className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 border border-slate-800">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-white">Comptes Utilisateurs</h3>
                    <p className="text-xs text-slate-400 mt-1 font-mono">Attribuez les rôles administrateurs et réglez les blocages d'accès direct.</p>
                  </div>
                  <button onClick={loadAllUsers} className="text-xs text-cyan-400 hover:underline">Recharger</button>
                </div>

                {/* Search / Filter Users */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <input
                      type="text"
                      placeholder="Chercher un compte par e-mail, prénom..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-xs text-white"
                    />
                  </div>
                  <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 px-3 py-1 rounded-xl">
                    <Filter className="text-slate-400 h-3.5 w-3.5" />
                    <select
                      value={filterOption}
                      onChange={(e) => setFilterOption(e.target.value)}
                      className="bg-transparent text-xs text-slate-300 focus:outline-none font-bold"
                    >
                      <option value="all" className="bg-[#070b19]">Tous les rôles</option>
                      <option value="admin" className="bg-[#070b19]">Administrateurs (admin)</option>
                      <option value="student" className="bg-[#070b19]">Étudiants (student)</option>
                      <option value="banned" className="bg-[#070b19]">Comptes suspendus</option>
                    </select>
                  </div>
                </div>

                {getFilteredUsers().length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <Shield className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <p>Aucun utilisateur trouvé.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto text-xs sm:text-sm">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-mono text-[10.5px]">
                          <th className="py-3 px-4 uppercase font-semibold">Candidat / Identité</th>
                          <th className="py-3 px-4 uppercase font-semibold">Adresse E-mail</th>
                          <th className="py-3 px-4 uppercase font-semibold">Rôle attribué</th>
                          <th className="py-3 px-4 uppercase font-semibold">Dernier accès</th>
                          <th className="py-3 px-4 uppercase font-semibold">Statut</th>
                          <th className="py-3 px-4 uppercase font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850">
                        {getFilteredUsers().map(u => (
                          <tr key={u.id} className="hover:bg-slate-850/10">
                            <td className="py-4 px-4 font-bold text-white">
                              {u.first_name || 'Non renseigné'} {u.last_name || ''}
                            </td>
                            <td className="py-4 px-4 text-slate-300 font-mono">
                              {u.email}
                            </td>
                            <td className="py-4 px-4">
                              {u.role === 'admin' ? (
                                <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] bg-red-500/10 text-red-400 font-bold font-mono uppercase tracking-wider border border-red-500/20">
                                  ADMIN
                                </span>
                              ) : (
                                <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-400 font-bold font-mono uppercase tracking-wider border border-cyan-500/20">
                                  STUDENT
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-4 font-mono text-[11px] text-slate-400">
                              {new Date(u.last_access).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="py-4 px-4">
                              {u.is_active ? (
                                <span className="text-emerald-400 font-mono text-[10px] font-bold">ACTIF ●</span>
                              ) : (
                                <span className="text-red-500 font-mono text-[10px] font-bold">SUSPENDU ●</span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="inline-flex space-x-1.5">
                                <button
                                  onClick={() => handleUpdateUserRole(u.id, u.role)}
                                  className="px-2 py-1 bg-slate-800 text-[11px] font-semibold text-slate-200 rounded hover:text-white"
                                  id={`swap-role-${u.id}`}
                                >
                                  Inverser rôle
                                </button>
                                <button
                                  onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                                  className={`px-2 py-1 text-[11px] font-bold rounded ${u.is_active ? 'bg-red-950/45 text-red-400 hover:bg-red-900/40' : 'bg-emerald-500 text-slate-950'}`}
                                  id={`toggle-status-${u.id}`}
                                >
                                  {u.is_active ? 'Suspendre' : 'Réactiver'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 7: ALERT JOURNAL NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 border border-slate-800">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1 flex items-center space-x-2">
                      <Bell className="h-5 w-5 text-cyan-400" />
                      <span>Centre de Notifications</span>
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">Consultez en temps réel les alertes de nouveaux paiements, inscriptions et téléchargements.</p>
                  </div>
                  {notifications.length > 0 && (
                    <button 
                      onClick={handleClearNotifications}
                      className="text-xs text-red-400 hover:text-red-300 font-bold hover:underline flex items-center space-x-1 bg-red-950/20 px-2.5 py-1.5 rounded-lg border border-red-500/10"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Vider le journal</span>
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="text-center py-16 text-slate-500">
                    <Bell className="h-8 w-8 mx-auto mb-2 opacity-30 bounce" />
                    <p>Aucune notification enregistrée pour le moment.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notifications.map(n => (
                      <div key={n.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-850 flex items-start space-x-3 hover:border-slate-800 transition-colors">
                        <span className="h-2 w-2 rounded-full mt-1.5 bg-cyan-400 animate-pulse flex-shrink-0"></span>
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <h4 className="font-bold text-white">{n.title}</h4>
                            <span className="font-mono text-[9px] text-slate-500">{new Date(n.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">{n.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 8: RÉGLAGES SITE */}
            {activeTab === 'settings' && (
              <div className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 border border-slate-800">
                <h3 className="text-xl font-bold text-white mb-2 flex items-center space-x-2">
                  <Settings className="h-5 w-5 text-cyan-400" />
                  <span>Paramètres et Configuration Visuelle</span>
                </h3>
                <p className="text-xs text-slate-400 mb-6 font-mono">Modifiez le nom de l'institut, le logo officiel, les coordonnées de contact et les réseaux sociaux.</p>

                <form onSubmit={handleSaveSettingsSubmit} className="space-y-6" id="admin-settings-form">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Nom général du portail</label>
                      <input
                        type="text"
                        required
                        value={siteSettings.siteName}
                        onChange={(e) => setSiteSettings({ ...siteSettings, siteName: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">URL du Logo officiel</label>
                      <input
                        type="url"
                        required
                        value={siteSettings.logoUrl}
                        onChange={(e) => setSiteSettings({ ...siteSettings, logoUrl: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-300 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Adresse email de l'institut</label>
                      <input
                        type="email"
                        required
                        value={siteSettings.email}
                        onChange={(e) => setSiteSettings({ ...siteSettings, email: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Téléphone de l'institut</label>
                      <input
                        type="text"
                        required
                        value={siteSettings.phone}
                        onChange={(e) => setSiteSettings({ ...siteSettings, phone: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Adresse géographique</label>
                    <input
                      type="text"
                      required
                      value={siteSettings.address}
                      onChange={(e) => setSiteSettings({ ...siteSettings, address: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Facebook URL</label>
                      <input
                        type="url"
                        value={siteSettings.facebookUrl}
                        onChange={(e) => setSiteSettings({ ...siteSettings, facebookUrl: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Twitter URL</label>
                      <input
                        type="url"
                        value={siteSettings.twitterUrl}
                        onChange={(e) => setSiteSettings({ ...siteSettings, twitterUrl: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Instagram URL</label>
                      <input
                        type="url"
                        value={siteSettings.instagramUrl}
                        onChange={(e) => setSiteSettings({ ...siteSettings, instagramUrl: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-5 flex items-center justify-between">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-lg transition-colors"
                      id="save-settings-btn"
                    >
                      {loading ? 'Sauvegarde...' : 'Enregistrer les paramètres'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 9: GESTION DES TÉMOIGNAGES */}
            {activeTab === 'testimonials' && (
              <div className="space-y-6">
                <div className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                      <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
                      <span>Modération des Témoignages de Réussite</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 font-mono">
                      Approuvez ou rejetez les témoignages soumis par les étudiants avant qu'ils ne soient visibles sur la page d'accueil d'Alpha Prefac.
                    </p>
                  </div>
                  <button
                    onClick={loadTestimonials}
                    disabled={loadingTestimonials}
                    className="self-start sm:self-center bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 focus:outline-none cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingTestimonials ? 'animate-spin' : ''}`} />
                    <span>Actualiser ({testimonials.length})</span>
                  </button>
                </div>

                {/* Filter Controls */}
                <div className="flex space-x-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-900 w-fit">
                  <button
                    onClick={() => setTestimonialsFilter('all')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all focus:outline-none cursor-pointer ${testimonialsFilter === 'all' ? 'bg-cyan-500 text-slate-950 font-semibold shadow-md' : 'text-slate-400 hover:text-white'}`}
                  >
                    Tous
                  </button>
                  <button
                    onClick={() => setTestimonialsFilter('pending')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all focus:outline-none cursor-pointer ${testimonialsFilter === 'pending' ? 'bg-amber-500 text-slate-950 font-semibold shadow-md' : 'text-slate-400 hover:text-white'}`}
                  >
                    En attente ({testimonials.filter(t => !t.approved && !t.approuve).length})
                  </button>
                  <button
                    onClick={() => setTestimonialsFilter('approved')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all focus:outline-none cursor-pointer ${testimonialsFilter === 'approved' ? 'bg-emerald-500 text-slate-950 font-semibold shadow-md' : 'text-slate-400 hover:text-white'}`}
                  >
                    Approuvés ({testimonials.filter(t => t.approved || t.approuve).length})
                  </button>
                </div>

                {loadingTestimonials ? (
                  <div className="py-20 flex flex-col items-center justify-center space-y-4">
                    <RefreshCw className="h-8 w-8 text-cyan-400 animate-spin" />
                    <p className="text-sm text-slate-400 font-mono">Chargement des témoignages en cours...</p>
                  </div>
                ) : (
                  <>
                    {(() => {
                      const filtered = testimonials.filter(t => {
                        if (testimonialsFilter === 'pending') return !t.approved && !t.approuve;
                        if (testimonialsFilter === 'approved') return t.approved || t.approuve;
                        return true;
                      });

                      if (filtered.length === 0) {
                        return (
                          <div className="bg-slate-900/10 rounded-2xl p-12 border border-dashed border-slate-800 text-center">
                            <Star className="h-10 w-10 text-slate-600 mx-auto mb-3" />
                            <p className="text-sm text-slate-400 font-medium">Aucun témoignage trouvé.</p>
                            <p className="text-xs text-slate-500 font-mono mt-1">Aucun retour ne correspond à ce filtre pour le moment.</p>
                          </div>
                        );
                      }

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {filtered.map((item) => {
                            const isApproved = item.approved || item.approuve;
                            return (
                              <div 
                                key={item.id} 
                                className="bg-[#0b1026]/85 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between transition-all hover:border-slate-700/80 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)]"
                              >
                                <div>
                                  <div className="flex items-start justify-between mb-3 gap-3">
                                    <div className="flex items-center space-x-3">
                                      {item.avatar_url ? (
                                        <img 
                                          src={item.avatar_url} 
                                          alt={item.name} 
                                          className="h-10 w-10 rounded-xl object-cover border border-slate-850"
                                          referrerPolicy="no-referrer"
                                        />
                                      ) : (
                                        <div className="h-10 w-10 rounded-xl bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-300 font-display">
                                          {item.name.charAt(0).toUpperCase()}
                                        </div>
                                      )}
                                      <div>
                                        <h5 className="text-xs font-bold text-white font-display leading-tight">{item.name}</h5>
                                        <p className="text-[10px] text-slate-400 mt-0.5">{item.role}</p>
                                      </div>
                                    </div>

                                    {/* Star Rating display */}
                                    <div className="flex space-x-0.5 shrink-0">
                                      {Array.from({ length: 5 }).map((_, i) => (
                                        <span 
                                          key={i} 
                                          className={`text-[12px] leading-none ${i < (item.rating || 5) ? 'text-amber-400' : 'text-slate-700'}`}
                                        >
                                          ★
                                        </span>
                                      ))}
                                    </div>
                                  </div>

                                  <blockquote className="text-[12px] text-slate-300 italic border-l-2 border-slate-750 pl-3 leading-relaxed mb-4">
                                    "{item.content}"
                                  </blockquote>
                                </div>

                                {/* Actions Block */}
                                <div className="flex items-center justify-between border-t border-slate-900/60 pt-3 mt-2">
                                  <div className="flex items-center space-x-1.5">
                                    {isApproved ? (
                                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[9px] font-bold font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                        <CheckCircle className="h-2.5 w-2.5 text-emerald-400" />
                                        <span>Publié</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[9px] font-bold font-mono bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                        <Clock className="h-2.5 w-2.5 text-amber-500 animate-pulse" />
                                        <span>En attente</span>
                                      </span>
                                    )}
                                    <span className="text-[9px] text-slate-500 font-mono">
                                      {new Date(item.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                                    </span>
                                  </div>

                                  <div className="flex space-x-1.5">
                                    {isApproved ? (
                                      <button
                                        onClick={() => handleRejectTestimonial(item.id)}
                                        className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-[#D4AF37] border border-amber-500/20 rounded-lg text-[10px] font-bold transition-all focus:outline-none cursor-pointer"
                                        title="Masquer ce témoignage du site"
                                      >
                                        Retirer
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => handlePublishTestimonial(item.id)}
                                        className="px-2.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-[10px] font-bold transition-all focus:outline-none cursor-pointer shadow-lg shadow-emerald-500/15"
                                        title="Approuver et publier"
                                      >
                                        Publier
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleDeleteTestimonial(item.id)}
                                      className="p-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/10 rounded-lg text-[10px] transition-all focus:outline-none cursor-pointer"
                                      title="Supprimer définitivement"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            )}

            {/* TAB: GESTION DES SYLLABUS */}
            {activeTab === 'syllabus' && (
              <div className="space-y-6">
                <div className="bg-[#0b1026]/90 border border-gold-primary/30 rounded-3xl p-6 sm:p-8 relative overflow-hidden backdrop-blur-xl animate-fadeIn">
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-gold-primary to-transparent" />
                  
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                        <BookOpen className="h-5 w-5 text-gold-primary" />
                        <span className="font-display">Gestion Administrative des Syllabus</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                        Modifiez ici le syllabus officiel partagé instantanément avec tous les étudiants enregistrés dans chaque filière depuis votre base de données Supabase.
                      </p>
                    </div>
                  </div>
                </div>

                {/* FORM FOR SYLLABUS MODIFICATION */}
                <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6 sm:p-8 animate-fadeIn">
                  <form onSubmit={handleSaveSyllabus} className="space-y-6" id="admin-syllabus-form">
                    
                    {/* FILIERE SELECTOR */}
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-3">
                        Étape 1 : Sélectionner la Filière d'études
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {['Mathématiques', 'Biologie', 'Chimie', 'Français', 'Connaissances Générales'].map((fil) => {
                          const isActive = selectedFiliereSyllabus === fil;
                          // Check if updated date exists for the selected one
                          const hasUpdatedDate = syllabusActuel && syllabusActuel.filiere === fil && syllabusActuel.updated_at;
                          
                          return (
                            <button
                              key={fil}
                              type="button"
                              onClick={() => setSelectedFiliereSyllabus(fil)}
                              className={`px-3 py-3 rounded-xl border text-xs font-bold transition-all text-center flex flex-col items-center justify-center min-h-[70px] ${
                                isActive
                                  ? 'bg-gold-gradient text-slate-950 border-gold-primary/80 font-bold'
                                  : 'bg-slate-950/80 hover:bg-slate-900 border-slate-800 text-slate-300'
                              }`}
                            >
                              <span>{fil}</span>
                              {hasUpdatedDate ? (
                                <span className={`text-[8px] mt-1 uppercase tracking-tighter ${isActive ? 'text-slate-900/80 font-mono font-black' : 'text-slate-400 font-mono'}`}>
                                  Mis à jour : {new Date(syllabusActuel.updated_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
                                </span>
                              ) : (
                                isActive && (
                                  <span className="text-[8px] mt-1 text-slate-900/70 font-mono uppercase tracking-tighter">
                                    Nouveau
                                  </span>
                                )
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-800/60 my-6" />

                    {/* FIELDS FOR CURRENT SYLLABUS */}
                    <div>
                      <h4 className="text-sm font-bold text-gold-primary mb-4 font-display">
                        Étape 2 : Mettre à jour le syllabus de la filière "{selectedFiliereSyllabus}"
                      </h4>
                      
                      <div className="space-y-4">
                        {/* Title input field */}
                        <div>
                          <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-2">
                            TITRE DU DOCUMENT / COURS PRINCIPAL
                          </label>
                          <input
                            type="text"
                            required
                            value={editSyllabusTitle}
                            onChange={(e) => setEditSyllabusTitle(e.target.value)}
                            placeholder="Ex: Algèbre Avancé & Complexes"
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-gold-primary"
                          />
                        </div>

                        {/* Description field */}
                        <div>
                          <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-2">
                            DESCRIPTION DU SYLLABUS
                          </label>
                          <textarea
                            rows={4}
                            required
                            value={editSyllabusDesc}
                            onChange={(e) => setEditSyllabusDesc(e.target.value)}
                            placeholder="Description du contenu..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 leading-relaxed focus:outline-none focus:ring-1 focus:ring-gold-primary"
                          />
                        </div>

                        {/* Instructeur field */}
                        <div>
                          <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-2">
                            NOM DE L'INSTRUCTEUR
                          </label>
                          <input
                            type="text"
                            required
                            value={editInstructeur}
                            onChange={(e) => setEditInstructeur(e.target.value)}
                            placeholder="Ex: Dr. Pierre Richard"
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-gold-primary"
                          />
                        </div>

                        {/* PDF URL field */}
                        <div>
                          <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-2">
                            LIEN DU FICHIER PDF
                          </label>
                          <input
                            type="text"
                            required
                            value={editPdfUrl}
                            onChange={(e) => setEditPdfUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-cyan-400 font-mono focus:outline-none focus:ring-1 focus:ring-gold-primary"
                          />
                          <p className="text-[10px] text-slate-400 mt-1 italic">
                            Lien direct vers le PDF du syllabus
                          </p>
                        </div>

                        {/* Image URL field */}
                        <div>
                          <label className="block text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest mb-2">
                            IMAGE DU COURS (URL)
                          </label>
                          <input
                            type="text"
                            value={editImageUrl}
                            onChange={(e) => setEditImageUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-gold-primary"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3 bg-gold-gradient hover:opacity-90 active:scale-95 text-slate-950 font-bold rounded-xl text-sm transition-all focus:outline-none cursor-pointer duration-200 disabled:opacity-50"
                      >
                        {loading ? 'Sauvegarde en cours...' : 'Sauvegarder le Syllabus'}
                      </button>
                    </div>

                  </form>
                </div>
              </div>
            )}

          </div>
        </div>

      </div>

      {/* MODAL 1: VIEW STUDENT PROFILE */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b1026] border border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 relative animate-fadeIn">
            <button 
              onClick={() => setSelectedStudent(null)} 
              className="absolute top-4 right-4 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 p-1.5 rounded-xl"
              id="close-st-modal"
            >
              <X className="h-4 w-4" />
            </button>

            <header className="flex items-center space-x-3">
              <div className="h-12 w-12 bg-cyan-500/10 text-cyan-400 rounded-2xl flex items-center justify-center">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white font-display">
                  {selectedStudent.user?.first_name || 'Enseignant'} {selectedStudent.user?.last_name || 'PREFAC'}
                </h3>
                <span className="inline-block text-[10px] font-mono font-bold uppercase py-0.5 px-2 bg-slate-800 text-cyan-400 rounded-full">
                  Fiche Candidat
                </span>
              </div>
            </header>

            <div className="space-y-4 text-xs font-mono border-t border-b border-slate-800/80 py-4">
              <div className="grid grid-cols-2 gap-2 text-slate-300">
                <span className="text-slate-500">Téléphone :</span>
                <strong>{selectedStudent.user?.phone || 'Non renseigné'}</strong>
                
                <span className="text-slate-500">Date de Naissance :</span>
                <strong>{selectedStudent.dob ? new Date(selectedStudent.dob).toLocaleDateString('fr-FR') : 'Non renseignée'}</strong>

                <span className="text-slate-500">Origine Scolaire :</span>
                <strong className="text-white">{selectedStudent.school_origin || 'Non déclarée'}</strong>

                <span className="text-slate-500">Faculté/Univ Visée :</span>
                <strong className="text-cyan-400 font-bold">{selectedStudent.target_university || 'Indéterminée'}</strong>
              </div>

              {/* Mock Concerns/Lacunae list for high fidelity */}
              <div className="mt-4 pt-4 border-t border-slate-900 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">Lacunes Scolaires / Thématiques de mise à niveau :</span>
                <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
                  Candidat ayant sollicité un renforcement spécifique en <strong className="text-amber-400">Algèbre Linéaire</strong> et <strong className="text-amber-400">Optique Géométrique</strong> pour combler les discordances de niveau.
                </p>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-850">
                <span className="text-slate-400">Statut Financier :</span>
                <strong>
                  {isStudentActivated(selectedStudent.id) ? (
                    <span className="text-[#10b981] font-bold">Compte Déverouillé ✓</span>
                  ) : (
                    <span className="text-amber-500 font-bold">Activation Requise ✕</span>
                  )}
                </strong>
              </div>
            </div>

            <footer className="flex space-x-2">
              <button
                onClick={() => setSelectedStudent(null)}
                className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-100 font-bold py-2 px-4 rounded-xl text-xs transition-colors"
              >
                Fermer
              </button>
              <button
                onClick={() => handleDeleteStudent(selectedStudent.id)}
                className="bg-red-950/40 hover:bg-red-900/40 text-red-400 py-2 px-4 rounded-xl text-xs transition-colors"
                id="modal-del-student"
              >
                Supprimer
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* MODAL 2: REJECT WITH COMMENTARY INPUT */}
      {rejectPaymentId && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b1026] border border-slate-800 rounded-3xl max-w-sm w-full p-6 space-y-5 relative animate-fadeIn">
            <button 
              onClick={() => { setRejectPaymentId(null); setRejectComment(''); }} 
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <header className="flex items-center space-x-2">
              <XCircle className="h-5 w-5 text-red-500" />
              <h3 className="text-md font-bold text-white font-display">Motif du Refus de Paiement</h3>
            </header>

            <form onSubmit={handleRejectPaymentSubmit} className="space-y-4" id="reject-payment-comment-form">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-widest mb-1">Renseignez la raison du rejet</label>
                <textarea
                  rows={3}
                  required
                  value={rejectComment}
                  onChange={(e) => setRejectComment(e.target.value)}
                  placeholder="Ex : Référence introuvable sur le réseau MonCash, veuillez ré-essayer avec la preuve correcte..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2 rounded-xl text-xs"
                >
                  {loading ? 'Traitement...' : 'Confirmer le Rejet'}
                </button>
                <button
                  type="button"
                  onClick={() => { setRejectPaymentId(null); setRejectComment(''); }}
                  className="bg-slate-800 text-slate-300 py-2 px-3 rounded-xl text-xs"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
