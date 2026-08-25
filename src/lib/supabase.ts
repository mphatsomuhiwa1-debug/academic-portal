import { createClient } from '@supabase/supabase-js';

// Log what we're getting (helps debug)
console.log('Supabase URL:', import.meta.env.VITE_SUPABASE_URL);
console.log('Supabase Anon Key exists:', !!import.meta.env.VITE_SUPABASE_ANON_KEY);

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
 console.error(' Missing Supabase environment variables!');
 console.error('VITE_SUPABASE_URL:', supabaseUrl);
 console.error('VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? ' Present' : ' Missing');
 throw new Error(
 'Missing Supabase environment variables!\n' +
 'Make sure you have a .env file with:\n' +
 'VITE_SUPABASE_URL=https://your-project.supabase.co\n' +
 'VITE_SUPABASE_ANON_KEY=your-anon-key'
 );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);