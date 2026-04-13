import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export interface AdminDatos {
  id: number
  correo: string
  nombre?: string
  apellido?: string
  telefono?: string
}

export async function getAdminDatos(authUserId: string): Promise<ApiResponse<AdminDatos>> {
  const { data, error } = await supabase
    .from('administrador')
    .select('id, correo, nombre, apellido, telefono')
    .eq('auth_user_id', authUserId)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function updateAdminDatos(
  id: number,
  payload: Pick<AdminDatos, 'nombre' | 'apellido' | 'telefono'>
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('administrador')
    .update(payload)
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}
