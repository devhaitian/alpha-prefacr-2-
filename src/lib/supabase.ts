import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 
  import.meta.env.VITE_SUPABASE_URL || 
  'https://mujlzptmcpcjeoznoizz.supabase.co';

const supabaseKey = 
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im11amx6cHRtY3BjamVvem5vaXp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyODg5NzUsImV4cCI6MjA5Njg2NDk3NX0.NFhGkq8fpoJUoN12CVrxAocjRrlc-zcOFbiEhneac6U';

export const supabase = createClient(
  supabaseUrl,
  supabaseKey,
  {
    realtime: {
      params: {
        eventsPerSecond: 10
      }
    }
  }
);

