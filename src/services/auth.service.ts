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
 * Registra un nuevo Aliado en dos pasos:
 * 1. Crea el usuario en auth.users (Supabase Auth)
 * 2. Inserta el perfil en la tabla pública `aliado`
 */
export async function registrarAliado(
  datos: AliadoRegisterCredentials
): Promise<ApiResponse<null>> {
  try {
    // ── Paso 1: Registrar en Supabase Auth ──────────────────────────────────
    // signUp crea la entrada en auth.users y devuelve el usuario creado.
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: datos.correo,   // signUp de Supabase siempre usa `email`
      password: datos.password,
    })

    // Si falla el registro de auth (email duplicado, contraseña débil, etc.)
    // detenemos el flujo y retornamos el mensaje de error.
    if (authError) {
      return { data: null, error: authError.message }
    }

    // Extraemos el UUID del usuario recién creado.
    // En casos muy excepcionales Supabase puede devolver data sin user.
    const userId = authData.user?.id
    if (!userId) {
      return { data: null, error: 'No se pudo obtener el ID del usuario registrado.' }
    }

    // ── Paso 2: Insertar perfil en la tabla pública `aliado` ────────────────
    // Guardamos los datos del formulario junto con auth_user_id,
    // que es la FK que vincula este registro con auth.users.
    const { error: profileError } = await supabase
      .from('aliado')
      .insert({
        auth_user_id: userId,       // FK → auth.users.id
        nombre: datos.nombre,
        apellido: datos.apellido,
        correo: datos.correo,       // columna `correo` en tabla aliado
        telefono: datos.telefono,
      })

    // Si el insert falla (ej. violación de FK, constraint único, RLS bloqueando)
    // retornamos el error de la base de datos.
    if (profileError) {
      return { data: null, error: profileError.message }
    }

    // ── Éxito: ambos pasos completados ─────────────────────────────────────
    return { data: null, error: null }

  } catch (err) {
    // Captura errores de red u otros imprevistos que no son AuthError ni PostgrestError
    const message = err instanceof Error ? err.message : 'Error inesperado al registrar.'
    return { data: null, error: message }
  }
}
