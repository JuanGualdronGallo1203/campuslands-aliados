import { supabase } from '../lib/supabase'
import type { LoginCredentials, RegisterCredentials, AliadoRegisterCredentials, ApiResponse } from '../types'

/** Convierte un número de teléfono en un email ficticio para Supabase Auth */
export function telefonoToEmail(telefono: string): string {
  return `${telefono.trim().replace(/\s+/g, '')}@aliados.campuslands.co`
}

/**
 * Resuelve el identificador de login:
 * - Si contiene @, lo usa como email directo (admin, comercial, o aliado antiguo)
 * - Si no, asume que es un teléfono de aliado y lo convierte al email ficticio
 */
export function resolveLoginEmail(input: string): string {
  return input.includes('@') ? input.trim() : telefonoToEmail(input)
}

/**
 * Dado un correo, busca el teléfono del aliado que lo tiene registrado.
 * Permite que aliados nuevos entren con su gmail aunque su auth email sea el teléfono.
 */
export async function getTelefonoPorCorreo(correo: string): Promise<string | null> {
  const { data } = await supabase.rpc('get_telefono_por_correo', { p_correo: correo.trim() })
  return data ?? null
}

/**
 * Dado un teléfono, busca el correo real del aliado.
 * Permite que aliados que actualizaron su email entren con su número de teléfono.
 */
export async function getCorreoPorTelefono(telefono: string): Promise<string | null> {
  const { data } = await supabase.rpc('get_correo_por_telefono', { p_telefono: telefono.trim() })
  return data ?? null
}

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
    if (error) {
      try {
        const body = await (error as any).context?.json?.()
        return { data: null, error: body?.error ?? error.message }
      } catch {
        return { data: null, error: error.message }
      }
    }
    if (data?.error) return { data: null, error: data.error }
    return { data: null, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error inesperado al registrar.'
    return { data: null, error: message }
  }
}
