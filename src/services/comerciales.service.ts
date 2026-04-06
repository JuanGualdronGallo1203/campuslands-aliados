import { supabase } from '../lib/supabase'
import type { ApiResponse, Comercial, ComercialFormData, ComercialEditData } from '../types'

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) return {}
  return { Authorization: `Bearer ${session.access_token}` }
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

export async function crearComercial(datos: ComercialFormData): Promise<ApiResponse<null>> {
  const headers = await getAuthHeaders()
  const { data, error } = await supabase.functions.invoke('admin-crear-comercial', { body: datos, headers })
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
  const headers = await getAuthHeaders()
  const { data, error } = await supabase.functions.invoke('admin-cambiar-password', {
    body: { authUserId, nuevaPassword },
    headers,
  })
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
}

export async function eliminarComercial(id: number): Promise<ApiResponse<null>> {
  const headers = await getAuthHeaders()
  const { data, error } = await supabase.functions.invoke('admin-eliminar-comercial', { body: { id }, headers })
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
}
