import { createClient } from '@supabase/supabase-js';

// Normalize the URL: trim whitespace and drop any trailing slashes so that
// "https://xyz.supabase.co/" and "https://xyz.supabase.co" behave the same.
const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
export const supabaseUrl = rawUrl.replace(/\/+$/, '');
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const missingSupabaseEnv: string[] = [
  ...(supabaseUrl ? [] : ['VITE_SUPABASE_URL']),
  ...(supabaseAnonKey ? [] : ['VITE_SUPABASE_ANON_KEY']),
];

export const isSupabaseConfigured = missingSupabaseEnv.length === 0;

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);
