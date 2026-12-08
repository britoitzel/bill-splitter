import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// True once .env.local has the project URL and anon key.
export const isSupabaseConfigured = Boolean(url && anonKey);

// One shared browser client. The login session is kept in localStorage.
export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null;
