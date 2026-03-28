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

function generarCodigoAliado(nombre: string, documento: string | null | undefined, id: number): string {
  const iniciales = nombre.trim().toUpperCase().slice(0, 2)
  if (documento && documento.trim().length > 0) {
    const ultimos = documento.trim().slice(-3)
    return `AL-${iniciales}${ultimos}-${id}`
  }
  return `AL-${iniciales}-${id}`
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

    // ── Paso 2: Insertar perfil en la tabla pública `aliado` (sin código aún) ─
    const { data: insertData, error: profileError } = await supabase
      .from('aliado')
      .insert({
        auth_user_id: userId,
        nombre: datos.nombre,
        apellido: datos.apellido,
        correo: datos.correo,
        telefono: datos.telefono,
        segundo_nombre: datos.segundo_nombre || null,
        segundo_apellido: datos.segundo_apellido || null,
        documento: datos.documento ? Number(datos.documento) : null,
      })
      .select('id')
      .single()

    if (profileError) {
      return { data: null, error: profileError.message }
    }

    // ── Paso 3: Generar código con el ID del aliado y actualizar ────────────
    const codigoAliado = generarCodigoAliado(datos.nombre, datos.documento || null, insertData.id)
    const { error: updateError } = await supabase
      .from('aliado')
      .update({ codigo_aliado: codigoAliado })
      .eq('id', insertData.id)

    if (updateError) {
      return { data: null, error: updateError.message }
    }

    return { data: null, error: null }

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error inesperado al registrar.'
    return { data: null, error: message }
  }
}
