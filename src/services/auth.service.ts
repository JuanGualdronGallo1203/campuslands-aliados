import { supabase } from '../lib/supabase'
import type { LoginCredentials, RegisterCredentials, AliadoRegisterCredentials, ApiResponse } from '../types'

export async function login(credentials: LoginCredentials): Promise<ApiResponse<null>> {
  const { error } = await supabase.auth.signInWithPassword(credentials)
  return { data: null, error: error?.message ?? null }
}

export async function register(credentials: RegisterCredentials): Promise<ApiResponse<null>> {
  const { error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: { data: { nombre: credentials.nombre } },
  })
  return { data: null, error: error?.message ?? null }
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut()
}

export type Rol = 'administrador' | 'aliado' | 'comercial' | null

/**
 * Determina el rol del usuario buscando su auth_user_id
 * en las tablas de cada rol. Retorna el primer rol encontrado.
 */
export async function determinarRol(authUserId: string): Promise<Rol> {
  const [adminRes, aliadoRes, comercialRes] = await Promise.all([
    supabase.from('administrador').select('id').eq('auth_user_id', authUserId).maybeSingle(),
    supabase.from('aliado').select('id').eq('auth_user_id', authUserId).maybeSingle(),
    supabase.from('comercial').select('id').eq('auth_user_id', authUserId).maybeSingle(),
  ])

if (adminRes.data)     return 'administrador'
  if (aliadoRes.data)    return 'aliado'
  if (comercialRes.data) return 'comercial'

  return null
}

/**
 * Registra un nuevo Aliado via Edge Function (service_role).
 * La función crea el auth user + perfil aliado + codigo_aliado en un solo paso,
 * evitando problemas de RLS al momento del signup.
 */
export async function registrarAliado(
  datos: AliadoRegisterCredentials
): Promise<ApiResponse<null>> {
  try {
    const { data, error } = await supabase.functions.invoke('registrar-aliado', { body: datos })
    if (error) return { data: null, error: error.message }
    if (data?.error) return { data: null, error: data.error }
    return { data: null, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error inesperado al registrar.'
    return { data: null, error: message }
  }
}
