import { supabase } from '../lib/supabase'
import { supabaseAdmin } from '../lib/supabaseAdmin'
import type { ApiResponse, Comercial, ComercialFormData, ComercialEditData } from '../types'

// Obtiene el id de la tabla administrador a partir del auth_user_id
async function getAdminId(authUserId: string): Promise<number | null> {
  const { data } = await supabase
    .from('administrador')
    .select('id')
    .eq('auth_user_id', authUserId)
    .single()
  return data?.id ?? null
}

export async function listarComerciales(): Promise<ApiResponse<Comercial[]>> {
  const { data, error } = await supabase
    .from('comercial')
    .select('*')
    .order('id', { ascending: false })
  return { data: data ?? [], error: error?.message ?? null }
}

export async function obtenerComercial(id: number): Promise<ApiResponse<Comercial>> {
  const { data, error } = await supabase
    .from('comercial')
    .select('*')
    .eq('id', id)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function crearComercial(
  datos: ComercialFormData,
  authUserId: string
): Promise<ApiResponse<null>> {
  try {
    // Paso 1: crear usuario en auth.users con service role
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: datos.correo,
      password: datos.password,
      email_confirm: true, // confirmar email automáticamente
    })

    if (authError) return { data: null, error: authError.message }

    const newUserId = authData.user?.id
    if (!newUserId) return { data: null, error: 'No se pudo crear el usuario.' }

    // Paso 2: obtener id del admin para creado_por
    const adminId = await getAdminId(authUserId)

    // Paso 3: insertar en tabla comercial
    const { error: insertError } = await supabase.from('comercial').insert({
      nombre: datos.nombre,
      apellido: datos.apellido,
      correo: datos.correo,
      telefono: Number(datos.telefono),
      auth_user_id: newUserId,
      creado_por: adminId,
      activo: true,
    })

    if (insertError) {
      // Si falla el insert, eliminar el usuario de auth para no dejar huérfanos
      await supabaseAdmin.auth.admin.deleteUser(newUserId)
      return { data: null, error: insertError.message }
    }

    return { data: null, error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error inesperado.'
    return { data: null, error: message }
  }
}

export async function actualizarComercial(
  id: number,
  datos: ComercialEditData
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('comercial')
    .update({
      nombre: datos.nombre,
      apellido: datos.apellido,
      correo: datos.correo,
      telefono: Number(datos.telefono),
    })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function toggleActivo(
  id: number,
  activo: boolean
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('comercial')
    .update({ activo })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function cambiarPassword(
  authUserId: string,
  nuevaPassword: string
): Promise<ApiResponse<null>> {
  const { error } = await supabaseAdmin.auth.admin.updateUserById(authUserId, {
    password: nuevaPassword,
  })
  return { data: null, error: error?.message ?? null }
}

export async function eliminarComercial(id: number): Promise<ApiResponse<null>> {
  // 1. Obtener auth_user_id
  const { data: comercial, error: getError } = await supabase
    .from('comercial')
    .select('auth_user_id')
    .eq('id', id)
    .single()

  if (getError || !comercial) return { data: null, error: 'Comercial no encontrado' }

  // 2. Eliminar leads asignados a este comercial
  const { error: leadsError } = await supabase
    .from('leads')
    .delete()
    .eq('comercial_id', id)
  if (leadsError) return { data: null, error: leadsError.message }

  // 3. Eliminar registro del comercial
  const { error: comercialError } = await supabase
    .from('comercial')
    .delete()
    .eq('id', id)
  if (comercialError) return { data: null, error: comercialError.message }

  // 4. Eliminar usuario de auth
  if (comercial.auth_user_id) {
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(comercial.auth_user_id)
    if (authError) return { data: null, error: authError.message }
  }

  return { data: null, error: null }
}
