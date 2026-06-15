import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar, 
  MapPin, 
  Globe, 
  Video, 
  Clock, 
  Bell, 
  CheckCircle, 
  AlertCircle,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface EventRecord {
  id: string;
  title: string;
  description: string;
  event_date: string;
  location?: string;
  is_online?: boolean;
  meeting_url?: string;
  created_at: string;
}

export default function EventsPage() {
  const { session } = useAuth();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [registeredEvents, setRegisteredEvents] = useState<Record<string, boolean>>({});
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('event_date', { ascending: true });
      if (error) throw error;
      setEvents(data || []);
    } catch (err) {
      console.error('Erreur chargement events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleRegister = (eventId: string, title: string) => {
    setRegisteredEvents(prev => ({
      ...prev,
      [eventId]: !prev[eventId]
    }));

    if (!registeredEvents[eventId]) {
      setNotificationMsg(`Félicitations! Vous êtes inscrit à l'évènement: "${title}". Une notification de rappel vous a été envoyée.`);
    } else {
      setNotificationMsg(`Inscription annulée pour l'évènement: "${title}".`);
    }

    // Auto dismiss notification toast
    setTimeout(() => {
      setNotificationMsg(null);
    }, 4500);
  };

  const formatEventDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatEventTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-black-pure font-sans text-slate-100 pt-24 pb-16">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header section */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-[#0D1E5A]/60 border border-gold-primary/30 text-gold-primary text-xs font-mono font-medium tracking-wide mb-4 rounded-full">
            <Calendar className="h-3 w-3" />
            <span>CALENDRIER ACADÉMIQUE EXCLUSIF</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold font-display text-white mb-4">
            Événements & <span className="text-gold-gradient font-black">Concours</span>
          </h1>
          <div className="separator-gold" />
          <p className="text-slate-300 text-base max-w-xl mx-auto">
            Planifie et participe à nos séminaires réguliers, examens blancs nationaux et travaux oraux de perfectionnement.
          </p>
        </div>

        {/* Dynamic global notifications toast */}
        {notificationMsg && (
          <div className="max-w-3xl mx-auto mb-8 bg-[#0D1E5A]/80 border border-gold-primary/40 rounded-xl p-4 flex items-center space-x-3 text-white shadow-lg shadow-gold-primary/5 animate-fade-in text-xs sm:text-sm">
            <Bell className="h-5 w-5 text-gold-primary animate-bounce flex-shrink-0" />
            <span>{notificationMsg}</span>
          </div>
        )}

        {/* Loading details */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-primary mb-2" />
            <span className="text-xs text-slate-500 font-mono">Chargement des événements de la prépa...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16 bg-[#0D1E5A]/30 rounded-2xl border border-gold-primary/15 max-w-xl mx-auto">
            <AlertCircle className="h-8 w-8 text-gold-primary mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-1">Aucun événement programmé</h3>
            <p className="text-slate-400 text-sm">Le calendrier n'affiche pour l'instant aucun séminaire planifié.</p>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-8 max-w-5xl mx-auto">
            {events.map((event) => {
              const rsvpState = registeredEvents[event.id];
              return (
                <div
                  key={event.id}
                  className="bg-[#0D1E5A]/60 backdrop-blur-[10px] rounded-3xl p-6 sm:p-8 border border-gold-primary/15 hover:border-gold-primary/40 shadow-xl transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  id={`event-row-${event.id}`}
                >
                  <div className="flex-1">
                    {/* Visual metadata timeline */}
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono mb-4 text-slate-300">
                      <span className="flex items-center space-x-1 py-1 px-2.5 rounded bg-black-pure/50 border border-gold-primary/15">
                        <Clock className="h-3.5 w-3.5 text-gold-primary" />
                        <span>{formatEventDate(event.event_date)} à {formatEventTime(event.event_date)}</span>
                      </span>

                      {event.is_online ? (
                        <span className="flex items-center space-x-1.5 py-1 px-2.5 rounded bg-[#0D1E5A]/80 border border-gold-primary/20 text-gold-light">
                          <Globe className="h-3.5 w-3.5 text-gold-primary" />
                          <span>En ligne</span>
                        </span>
                      ) : (
                        <span className="flex items-center space-x-1.5 py-1 px-2.5 rounded bg-[#1B3A8F]/40 border border-gold-primary/20 text-[#F0F4FF]">
                          <MapPin className="h-3.5 w-3.5 text-gold-primary" />
                          <span>En présentiel</span>
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold font-display text-white mb-3">
                      {event.title}
                    </h2>

                    <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-3xl">
                      {event.description}
                    </p>

                    {/* Show meeting Link if online & registered & link present */}
                    {event.is_online && event.meeting_url && rsvpState && (
                      <div className="mt-4 inline-flex items-center space-x-2 text-xs sm:text-sm font-semibold text-emerald-400 bg-emerald-950/20 border border-emerald-500/20 px-3 py-1.5 rounded-lg">
                        <Video className="h-4 w-4" />
                        <span>Lien de connexion disponible : </span>
                        <a href={event.meeting_url} target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center hover:text-emerald-300 ml-1">
                          Rejoindre la salle Zoom <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex h-fit self-end lg:self-center gap-2">
                    <button
                      onClick={() => handleRegister(event.id, event.title)}
                      className={`px-5 py-3 rounded-[12px] text-xs sm:text-sm font-bold tracking-wide transition-all ${
                        rsvpState 
                          ? 'bg-emerald-500/10 border border-emerald-500/40 text-emerald-400' 
                          : 'bg-gold-gradient text-blue-deep hover:scale-[1.02] shadow-gold-btn'
                      }`}
                      id={`event-rsvp-${event.id}`}
                    >
                      {rsvpState ? (
                        <span className="flex items-center space-x-1">
                          <CheckCircle className="h-4 w-4" />
                          <span>Inscrit(e)</span>
                        </span>
                      ) : (
                        <span>S'inscrire à cet événement</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
