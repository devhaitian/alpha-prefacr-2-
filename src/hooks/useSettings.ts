import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface Settings {
  id?: string;
  site_name: string;
  email: string;
  telephone: string;
  adresse: string;
  facebook_url: string;
  instagram_url: string;
  twitter_url: string;
  logo_url: string;
  description: string;
}

export const useSettings = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .maybeSingle();

      if (error) throw error;
      
      if (data) {
        setSettings(data);
      } else {
        // Fallback default info if table is empty or missing settings entry
        setSettings({
          site_name: 'Alpha PREFAC',
          email: 'alphaprefac@gmail.com',
          telephone: '+509 4463 2467',
          adresse: 'Local institution St-vincent de Paul.',
          facebook_url: 'https://facebook.com/alphaprefac',
          instagram_url: 'https://instagram.com/alphaprefac',
          twitter_url: 'https://twitter.com/alphaprefac',
          logo_url: 'https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg',
          description: 'Syllabus complet méthodologique de préparation aux concours d\'admissions.'
        });
      }
    } catch (err) {
      console.error('Erreur settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  return { settings, loading, refetch: loadSettings };
};
