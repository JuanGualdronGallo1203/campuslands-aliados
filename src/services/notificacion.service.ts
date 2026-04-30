import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export interface Notificacion {
  id: number
  mensaje: string
  leida: boolean
  fecha_creacion: string
}

export async function listarNotificaciones(
  tipo: 'comercial' | 'aliado',
  id: number
): Promise<ApiResponse<Notificacion[]>> {
  const col = tipo === 'comercial' ? 'comercial_id' : 'aliado_id'
  const { data, error } = await supabase
    .from('notificacion')
    .select('id, mensaje, leida, fecha_creacion')
    .eq(col, id)
    .order('fecha_creacion', { ascending: false })
    .limit(50)
  return { data: (data ?? []) as Notificacion[], error: error?.message ?? null }
}

export async function crearNotificacion(
  payload: { comercial_id?: number; aliado_id?: number; mensaje: string }
): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('notificacion').insert(payload)
  return { data: null, error: error?.message ?? null }
}

export async function marcarTodasLeidas(
  tipo: 'comercial' | 'aliado',
  id: number
): Promise<ApiResponse<null>> {
  const col = tipo === 'comercial' ? 'comercial_id' : 'aliado_id'
  const { error } = await supabase
    .from('notificacion')
    .update({ leida: true })
    .eq(col, id)
    .eq('leida', false)
  return { data: null, error: error?.message ?? null }
}

export async function marcarUnaLeida(id: number): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('notificacion')
    .update({ leida: true })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}
