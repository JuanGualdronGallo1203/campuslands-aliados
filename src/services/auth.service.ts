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

function generarCodigo(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let codigo = 'AL-'
  for (let i = 0; i < 6; i++) {
    codigo += chars[Math.floor(Math.random() * chars.length)]
  }
  return codigo
}

async function generarCodigoUnico(): Promise<string> {
  let codigo = generarCodigo()
  while (true) {
    const { data } = await supabase
      .from('aliado')
      .select('id')
      .eq('codigo_aliado', codigo)
      .maybeSingle()
    if (!data) return codigo
    codigo = generarCodigo()
  }
}

/**
 * Registra un nuevo Aliado en dos pasos:
 * 1. Crea el usuario en auth.users (Supabase Auth)
 * 2. Inserta el perfil en la tabla pública `aliado` con un código único
 */
export async function registrarAliado(
  datos: AliadoRegisterCredentials
): Promise<ApiResponse<null>> {
  try {
    // ── Paso 1: Registrar en Supabase Auth ──────────────────────────────────
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: datos.correo,
      password: datos.password,
    })

    if (authError) {
      return { data: null, error: authError.message }
    }

    const userId = authData.user?.id
    if (!userId) {
      return { data: null, error: 'No se pudo obtener el ID del usuario registrado.' }
    }

    // ── Paso 2: Generar código de aliado único ───────────────────────────────
    const codigoAliado = await generarCodigoUnico()

    // ── Paso 3: Insertar perfil en la tabla pública `aliado` ────────────────
    const { error: profileError } = await supabase
      .from('aliado')
      .insert({
        auth_user_id: userId,
        nombre: datos.nombre,
        apellido: datos.apellido,
        correo: datos.correo,
        telefono: datos.telefono,
        codigo_aliado: codigoAliado,
      })

    if (profileError) {
      return { data: null, error: profileError.message }
    }

    return { data: null, error: null }

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error inesperado al registrar.'
    return { data: null, error: message }
  }
}
