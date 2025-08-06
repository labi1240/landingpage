import { createClient } from "@supabase/supabase-js"

// This is a server-side only client that can be used in API routes
// It uses the service role key which bypasses RLS - use with caution!
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Log environment variable status (without exposing sensitive values)
console.log('Supabase Config:', {
  hasSupabaseUrl: !!supabaseUrl,
  supabaseUrl: supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : 'Not set',
  hasServiceKey: !!supabaseServiceKey,
  serviceKeySuffix: supabaseServiceKey ? `...${supabaseServiceKey.slice(-4)}` : 'Not set',
  nodeEnv: process.env.NODE_ENV
});

if (!supabaseUrl || !supabaseServiceKey) {
  const error = new Error(
    'Missing required Supabase environment variables. ' +
    'Please check that NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are properly set.'
  );
  console.error('Configuration Error:', {
    error: error.message,
    hasSupabaseUrl: !!supabaseUrl,
    hasServiceKey: !!supabaseServiceKey,
    nodeEnv: process.env.NODE_ENV
  });
  throw error;
}

export const supabaseServer = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  },
  global: {
    headers: {
      'X-Client-Info': 'crescents-landing-server',
    },
  },
})

// Helper function to create a server client with the user's auth token
export const createServerClient = (accessToken: string) => {
  return createClient(supabaseUrl, supabaseServiceKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
