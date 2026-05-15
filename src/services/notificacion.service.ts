import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export interface Notificacion {
  id: number
  mensaje: string
  leida: boolean
  fecha_creacion: string
}

export async function listarNotificaciones(
  tipo: 'comercial' | 'aliado' | 'administrador',
  id: number
): Promise<ApiResponse<Notificacion[]>> {
  let col = ''
  if (tipo === 'comercial') col = 'comercial_id'
  else if (tipo === 'aliado') col = 'aliado_id'
  else col = 'administrador_id'

  const { data, error } = await supabase
    .from('notificacion')
    .select('id, mensaje, leida, fecha_creacion')
    .eq(col, id)
    .order('fecha_creacion', { ascending: false })
    .limit(50)
  return { data: (data ?? []) as Notificacion[], error: error?.message ?? null }
}

export async function crearNotificacion(
  payload: { comercial_id?: number; aliado_id?: number; administrador_id?: number; mensaje: string }
): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('notificacion').insert(payload)
  return { data: null, error: error?.message ?? null }
}

export async function marcarTodasLeidas(
  tipo: 'comercial' | 'aliado' | 'administrador',
  id: number
): Promise<ApiResponse<null>> {
  let col = ''
  if (tipo === 'comercial') col = 'comercial_id'
  else if (tipo === 'aliado') col = 'aliado_id'
  else col = 'administrador_id'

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
