import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, User, Search, BookOpen, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface BlogPost {
  id: string;
  title: string;
  content: string;
  cover_image_url?: string;
  published: boolean;
  created_at: string;
  author?: {
    first_name?: string;
    last_name?: string;
  };
}

export default function BlogPage() {
  const { session } = useAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  const loadPosts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('published', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setPosts(data || []);
    } catch (err) {
      console.error('Erreur chargement blog:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const filteredPosts = posts.filter(post => 
    post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    post.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-black-pure font-sans text-slate-100 pt-24 pb-16">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Detail view of post */}
        {selectedPost ? (
          <article className="max-w-4xl mx-auto bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-[16px] p-6 sm:p-10 border border-gold-primary/15 relative shadow-2xl">
            <button
              onClick={() => setSelectedPost(null)}
              className="inline-flex items-center space-x-2 text-gold-primary hover:text-gold-light font-medium mb-8 text-sm focus:outline-none"
              id="blog-back-to-list"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Retourner aux articles</span>
            </button>

            {selectedPost.cover_image_url && (
              <img
                src={selectedPost.cover_image_url}
                alt={selectedPost.title}
                referrerPolicy="no-referrer"
                className="w-full h-64 sm:h-96 object-cover rounded-2xl mb-8 border border-gold-primary/20"
              />
            )}

            <div className="flex flex-wrap items-center space-x-6 text-xs sm:text-sm text-slate-400 font-mono mb-4">
              <span className="flex items-center space-x-1.5">
                <Calendar className="h-4 w-4 text-gold-primary" />
                <span>{formatDate(selectedPost.created_at)}</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <User className="h-4 w-4 text-gold-primary" />
                <span>
                  Admin: {selectedPost.author?.first_name || 'Coach'} {selectedPost.author?.last_name || 'Alpha'}
                </span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold font-display text-white mb-6 leading-tight">
              {selectedPost.title}
            </h1>

            <div className="h-px bg-gold-primary/15 my-6" />

            <div className="text-slate-300 text-base sm:text-lg whitespace-pre-wrap leading-relaxed space-y-4">
              {selectedPost.content}
            </div>

            <div className="h-px bg-gold-primary/15 my-8" />

            <div className="bg-[#050D1F]/50 border border-gold-primary/20 hover:border-gold-primary/40 p-6 rounded-[16px] flex flex-col sm:flex-row items-center justify-between">
              <div>
                <h4 className="text-white font-semibold text-base mb-1">Besoin d'un accompagnement personnalisé ?</h4>
                <p className="text-xs sm:text-sm text-slate-400">Rejoins la cohorte d'Alpha PREFAC dès aujourd'hui pour t'entraîner avec nous.</p>
              </div>
              <Link
                to="/signup"
                className="mt-4 sm:mt-0 px-6 py-2.5 bg-gold-gradient text-blue-deep font-bold rounded-[12px] text-xs sm:text-sm transition-all shadow-gold-btn hover:scale-[1.02]"
                id="blog-post-cta"
              >
                Intégrer la prépa
              </Link>
            </div>
          </article>
        ) : (
          <>
            {/* Header section */}
            <div className="text-center max-w-3xl mx-auto mb-16">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#0D1E5A]/60 border border-gold-primary/30 text-gold-primary text-xs font-mono font-medium tracking-wide mb-4">
                <BookOpen className="h-3 w-3" />
                <span>BULLETIN & RESSOURCES ACADÉMIQUES</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold font-display text-white mb-4">
                Le Blog d'Alpha <span className="text-gold-gradient font-black">PREFAC</span>
              </h1>
              <div className="separator-gold" />
              <p className="text-slate-300 text-base max-w-xl mx-auto">
                Conseils méthodologiques, clés d'examens et guides d'orientation rédigés par l'équipe administrative de la prépa.
              </p>
            </div>

            {/* Search tool block */}
            <div className="max-w-md mx-auto mb-12">
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  type="text"
                  placeholder="Rechercher des techniques de travail ou guides..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-4 py-3 bg-black-pure/80 border border-gold-primary/20 rounded-xl focus:ring-gold-primary focus:border-gold-primary sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
                  id="search-blog-input"
                />
              </div>
            </div>

            {/* Loading Indicator */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-primary mb-2" />
                <span className="text-xs text-slate-500 font-mono">Chargement des articles de blog...</span>
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center py-16 bg-[#0D1E5A]/30 rounded-2xl border border-gold-primary/15 max-w-xl mx-auto" id="empty-blog-posts">
                <AlertCircle className="h-8 w-8 text-gold-primary mx-auto mb-3" />
                <h3 className="text-white font-semibold mb-1">Aucun article publié pour le moment</h3>
                <p className="text-slate-400 text-sm">Revenez plus tard pour lire nos derniers conseils méthodologiques.</p>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="text-center py-16 bg-[#0D1E5A]/30 rounded-2xl border border-gold-primary/15 max-w-xl mx-auto" id="no-search-results">
                <AlertCircle className="h-8 w-8 text-gold-primary mx-auto mb-3" />
                <h3 className="text-white font-semibold mb-1">Aucun article trouvé</h3>
                <p className="text-slate-400 text-sm">Essayez de modifier votre requête.</p>
              </div>
            ) : (
              /* Grid layouts */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredPosts.map((post) => (
                  <div
                    key={post.id}
                    className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-[16px] border border-gold-primary/15 hover:border-gold-primary/40 hover:-translate-y-1 hover:shadow-gold-btn transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-md group"
                    id={`blog-card-${post.id}`}
                  >
                    <div>
                      {post.cover_image_url && (
                        <div className="overflow-hidden h-48 w-full border-b border-gold-primary/15">
                          <img
                            src={post.cover_image_url}
                            alt={post.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      
                      <div className="p-6">
                        <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-mono mb-3">
                          <Calendar className="h-3.5 w-3.5 text-gold-primary" />
                          <span>{formatDate(post.created_at)}</span>
                        </div>

                        <h3 className="text-lg font-semibold text-white group-hover:text-gold-primary transition-colors mb-3 line-clamp-2">
                          {post.title}
                        </h3>

                        <p className="text-slate-400 text-xs sm:text-sm line-clamp-3 leading-relaxed mb-4">
                          {post.content.replace(/[#*`]/g, '')}
                        </p>
                      </div>
                    </div>

                    <div className="p-6 pt-0">
                      <button
                        onClick={() => setSelectedPost(post)}
                        className="inline-flex items-center text-xs font-semibold text-gold-primary group-hover:text-gold-light hover:underline"
                        id={`blog-read-btn-${post.id}`}
                      >
                        <span>Lire la suite</span>
                        <ArrowRight className="h-3 w-3 ml-1" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
