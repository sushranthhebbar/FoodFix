import { createClient } from '@supabase/supabase-js';

// Prioritize environment variables, then fall back to localStorage
const supabaseUrl = ((import.meta as any).env.VITE_SUPABASE_URL as string) || localStorage.getItem('supabase_url') || '';
const supabaseAnonKey = ((import.meta as any).env.VITE_SUPABASE_ANON_KEY as string) || localStorage.getItem('supabase_anon_key') || '';

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const isSupabaseConfigured = (): boolean => {
  return !(!supabaseUrl || !supabaseAnonKey);
};

export const saveSupabaseCredentials = (url: string, anonKey: string): void => {
  localStorage.setItem('supabase_url', url.trim());
  localStorage.setItem('supabase_anon_key', anonKey.trim());
};

export const clearSupabaseCredentials = (): void => {
  localStorage.removeItem('supabase_url');
  localStorage.removeItem('supabase_anon_key');
};
