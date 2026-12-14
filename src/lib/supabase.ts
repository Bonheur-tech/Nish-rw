import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.error(
    "Missing Supabase environment variables. Create a .env file with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example)."
  );
}

// Placeholder values keep the import from crashing; main.tsx shows a setup
// screen instead of the app when the real values are missing.
export const supabase = createClient(
  supabaseUrl || 'http://localhost:54321',
  supabaseAnonKey || 'missing-anon-key'
);

/** Shown when Supabase silently ignores a delete because no Row Level Security rule allows it. */
export const DELETE_BLOCKED_HELP =
  "The database blocked this delete. Run supabase/live-updates.sql once in Supabase → SQL Editor, then try again.";
