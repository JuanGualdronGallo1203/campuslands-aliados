import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Detecta cuando el refresh token es inválido o la sesión expira sin posibilidad
// de renovarse. En ese caso Supabase emite SIGNED_OUT con session=null.
// Forzamos un signOut limpio para que el cliente no quede en estado limbo
// intentando refrescar indefinidamente (que es lo que causa el delay en admin).
// IMPORTANTE: solo actuamos cuando session es null para no interferir con
// logouts normales iniciados por el usuario desde el AuthContext.
supabase.auth.onAuthStateChange((event, session) => {
  if (
    event === 'TOKEN_REFRESHED' &&
    session === null &&
    navigator.onLine
  ) {
    // Solo actuamos en TOKEN_REFRESHED fallido para evitar bucles en logout manual (SIGNED_OUT)
    supabase.auth.signOut({ scope: 'local' }).catch(() => {
      // Ignorar errores
    })
  }
})
