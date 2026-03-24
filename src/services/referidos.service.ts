import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export interface Referido {
  id: number
  nombre: string
  apellido?: string
  fecha_nacimiento?: string
  fecha_registro?: string
  interes?: string
  trazabilidad?: string
  jornada_interes?: string
  seguimiento: boolean
  comentarios?: string
  codigo_aliado?: string
}

export interface ReferidoFormData {
  nombre: string
  apellido: string
  telefono: string
  fecha_nacimiento?: string
  interes?: string
  trazabilidad?: string
  jornada_interes?: string
  comentarios?: string
}

export interface ReferidosPage {
  data: Referido[]
  total: number
}

const PAGE_SIZE = 50

export async function listarReferidos(
  codigoAliado: string,
  page: number,
  search: string
): Promise<ApiResponse<ReferidosPage>> {
  const from = page * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('referido')
    .select('*', { count: 'exact' })
    .eq('codigo_aliado', codigoAliado)
    .order('fecha_registro', { ascending: false })
    .range(from, to)

  if (search.trim()) {
    query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%`)
  }

  const { data, error, count } = await query
  return {
    data: { data: (data as Referido[]) ?? [], total: count ?? 0 },
    error: error?.message ?? null,
  }
}

export async function crearReferido(
  datos: ReferidoFormData,
  codigoAliado: string
): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('referido').insert({
    nombre: datos.nombre,
    apellido: datos.apellido,
    telefono: datos.telefono,
    fecha_nacimiento: datos.fecha_nacimiento || null,
    interes: datos.interes || null,
    trazabilidad: datos.trazabilidad || null,
    jornada_interes: datos.jornada_interes || null,
    comentarios: datos.comentarios || null,
    codigo_aliado: codigoAliado,
    fecha_registro: new Date().toISOString(),
    seguimiento: false,
  })
  return { data: null, error: error?.message ?? null }
}

export async function toggleSeguimiento(
  id: number,
  seguimiento: boolean
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('referido')
    .update({ seguimiento })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function actualizarComentario(
  id: number,
  comentarios: string
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('referido')
    .update({ comentarios })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}
