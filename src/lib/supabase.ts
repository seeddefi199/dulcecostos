import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

/**
 * La nube solo se activa cuando existen las dos variables de entorno.
 * Sin ellas (por ejemplo en pruebas o desarrollo sin conexión) la app
 * funciona en modo local con localStorage, como antes.
 */
export const isCloudConfigured =
  supabaseUrl.length > 0 && supabaseAnonKey.length > 0

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
