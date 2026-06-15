import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { 
  BookOpen, 
  User, 
  Download, 
  Search, 
  AlertCircle, 
  FileText, 
  Coins, 
  GraduationCap 
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface CourseRecord {
  id: string;
  title: string;
  description: string;
  instructor_name: string;
  price: number | string;
  pdf_url?: string;
  image_url?: string;
  created_at: string;
}

export default function CoursesPage() {
  const { session } = useAuth();
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadCourses = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setCourses(data || []);
    } catch (err) {
      console.error('Erreur chargement cours:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const filteredCourses = courses.filter(course => 
    course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.instructor_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatPrice = (price: number | string) => {
    const num = typeof price === 'number' ? price : parseFloat(price);
    if (isNaN(num) || num === 0) return 'Gratuit';
    return new Intl.NumberFormat('fr-FR').format(num) + ' HTG';
  };

  return (
    <div className="min-h-screen bg-black-pure font-sans text-slate-100 pt-24 pb-16">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-[#0D1E5A]/60 border border-gold-primary/30 text-gold-primary text-xs font-mono font-medium tracking-wide mb-4 rounded-full">
            <GraduationCap className="h-3 w-3" />
            <span>ACCÈS ILLIMITÉ AUX SUPPORTS DE COURS</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold font-display text-white mb-4">
            Bibliothèque de <span className="text-gold-gradient font-black">Cours & Syllabus</span>
          </h1>
          <div className="separator-gold" />
          <p className="text-slate-300 text-base max-w-xl mx-auto">
            Télécharge les polys officiels, les récapitulatifs de formules mathématiques et physiques pour exceller à tes examens d'admission.
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-md mx-auto mb-12">
          <div className="relative rounded-xl shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-slate-500" />
            </div>
            <input
              type="text"
              placeholder="Rechercher par matière, cours, enseignant..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-4 py-3 bg-black-pure/80 border border-gold-primary/20 rounded-xl focus:ring-gold-primary focus:border-gold-primary sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
              id="search-courses-input"
            />
          </div>
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-primary mb-2" />
            <span className="text-xs text-slate-500 font-mono">Chargement des fiches de cours...</span>
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-16 bg-[#0D1E5A]/30 rounded-2xl border border-gold-primary/15 max-w-xl mx-auto" id="empty-courses">
            <AlertCircle className="h-8 w-8 text-gold-primary mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-1">Aucun cours disponible</h3>
            <p className="text-slate-400 text-sm">Nos professeurs publient actuellement les prochains supports d'entraînement.</p>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="text-center py-16 bg-[#0D1E5A]/30 rounded-2xl border border-gold-primary/15 max-w-xl mx-auto" id="no-courses-found">
            <AlertCircle className="h-8 w-8 text-gold-primary mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-1">Aucun cours trouvé</h3>
            <p className="text-slate-400 text-sm">Essayez de modifier vos termes de recherche.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-[16px] border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-md group"
                id={`course-card-${course.id}`}
              >
                <div>
                  {/* Course Image Banner */}
                  <div className="relative h-48 w-full overflow-hidden bg-[#050D1F] border-b border-gold-primary/15">
                    <img
                      src={course.image_url || 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=640&auto=format&fit=crop'}
                      alt={course.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 right-3 bg-black-pure/90 backdrop-blur-md px-3 py-1 rounded-full border border-gold-primary/30 text-xs font-mono font-bold text-gold-primary flex items-center space-x-1">
                      <Coins className="h-3 w-3 text-gold-primary" />
                      <span>{formatPrice(course.price)}</span>
                    </div>
                  </div>

                  {/* Course Content Details */}
                  <div className="p-6">
                    {/* Instructor Metadata */}
                    <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-mono mb-3">
                      <User className="h-3.5 w-3.5 text-gold-primary" />
                      <span className="truncate">Par: {course.instructor_name || 'Enseignant PREFAC'}</span>
                    </div>

                    <h3 className="text-lg font-semibold text-white group-hover:text-gold-primary transition-colors mb-3 line-clamp-2 font-display">
                      {course.title}
                    </h3>

                    <p className="text-slate-300 text-xs sm:text-sm line-clamp-4 leading-relaxed">
                      {course.description}
                    </p>
                  </div>
                </div>

                {/* PDF Download Button if pdf_url is available */}
                <div className="p-6 pt-0 mt-auto">
                  {course.pdf_url ? (
                    <a
                      href={course.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-[12px] text-xs sm:text-sm font-bold bg-gold-gradient text-blue-deep shadow-gold-btn transition-all font-sans text-center hover:scale-[1.02] active:scale-[0.98]"
                      id={`course-download-btn-${course.id}`}
                    >
                      <Download className="h-4 w-4" />
                      <span>Télécharger PDF</span>
                    </a>
                  ) : (
                    <div className="w-full py-2.5 text-center text-xs font-mono text-slate-400 border border-dashed border-gold-primary/20 rounded-xl bg-black-pure/20">
                      Support papier requis
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
