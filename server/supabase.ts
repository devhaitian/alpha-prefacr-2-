import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://mujlzptmcpcjeoznoizz.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im11amx6cHRtY3BjamVvem5vaXp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyODg5NzUsImV4cCI6MjA5Njg2NDk3NX0.NFhGkq8fpoJUoN12CVrxAocjRrlc-zcOFbiEhneac6U';

export const supabase = createClient(supabaseUrl, supabaseKey);

console.log('[Supabase Server Client] Initialized with URL:', supabaseUrl);
