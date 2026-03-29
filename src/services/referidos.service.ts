import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export interface Referido {
  id: number
  nombre: string
  segundo_nombre?: string
  apellido?: string
  segund_apellido?: string
  edad?: number
  fecha_registro?: string
  interes?: string
  trazabilidad?: string
  jornada_interes?: string
  seguimiento: boolean
  contactado: boolean
  comentarios?: string
  codigo_aliado?: string
  telefono?: string
  nombre_comercial?: string
}

export interface ReferidoFormData {
  nombre: string
  segundo_nombre?: string
  apellido: string
  segund_apellido?: string
  telefono: string
  edad?: number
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
  search: string,
  filtroTrazabilidad?: string,
  filtroInteres?: string,
  filtroContactado?: boolean | null
): Promise<ApiResponse<ReferidosPage>> {
  const from = page * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('referido')
    .select(
      `id, nombre, segundo_nombre, apellido, segund_apellido, edad, fecha_registro,
       interes, trazabilidad, jornada_interes, seguimiento, contactado, comentarios,
       codigo_aliado, telefono,
       leads(comercial_id, comercial(nombre, apellido))`,
      { count: 'exact' }
    )
    .eq('codigo_aliado', codigoAliado)
    .order('fecha_registro', { ascending: false })
    .range(from, to)

  if (search.trim()) {
    query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%`)
  }
  if (filtroTrazabilidad) query = query.eq('trazabilidad', filtroTrazabilidad)
  if (filtroInteres) query = query.eq('interes', filtroInteres)
  if (filtroContactado !== null && filtroContactado !== undefined) {
    query = query.eq('contactado', filtroContactado)
  }

  const { data, error, count } = await query

  const referidos = (data ?? []).map((r: any) => ({
    ...r,
    nombre_comercial: r.leads?.[0]?.comercial
      ? `${r.leads[0].comercial.nombre} ${r.leads[0].comercial.apellido ?? ''}`.trim()
      : undefined,
    leads: undefined,
  }))

  return {
    data: { data: referidos as Referido[], total: count ?? 0 },
    error: error?.message ?? null,
  }
}

async function obtenerSiguienteComercial(): Promise<number | null> {
  const { data: comerciales, error } = await supabase
    .from('comercial')
    .select('id')
    .eq('activo', true)
    .order('id', { ascending: true })

  if (error || !comerciales || comerciales.length === 0) return null

  const { data: ultimoLead } = await supabase
    .from('leads')
    .select('comercial_id')
    .order('id', { ascending: false })
    .limit(1)
    .single()

  if (!ultimoLead) return comerciales[0].id

  const ids = comerciales.map((c) => c.id)
  const idx = ids.indexOf(ultimoLead.comercial_id)
  const siguiente = ids[(idx + 1) % ids.length]
  return siguiente
}

export async function crearReferido(
  datos: ReferidoFormData,
  codigoAliado: string
): Promise<ApiResponse<null>> {
  // 1. Insertar referido
  const { data: referido, error: refError } = await supabase
    .from('referido')
    .insert({
      nombre: datos.nombre,
      segundo_nombre: datos.segundo_nombre || null,
      apellido: datos.apellido,
      segund_apellido: datos.segund_apellido || null,
      telefono: datos.telefono,
      edad: datos.edad ?? null,
      interes: datos.interes || null,
      trazabilidad: datos.trazabilidad || null,
      jornada_interes: datos.jornada_interes || null,
      comentarios: datos.comentarios || null,
      codigo_aliado: codigoAliado,
      fecha_registro: new Date().toISOString(),
      seguimiento: false,
    })
    .select('id')
    .single()

  if (refError) return { data: null, error: refError.message }

  // 2. Asignar al siguiente comercial activo (round-robin)
  const comercialId = await obtenerSiguienteComercial()

  if (comercialId) {
    const { error: leadError } = await supabase
      .from('leads')
      .insert({ referido_id: referido.id, comercial_id: comercialId })

    if (leadError) return { data: null, error: leadError.message }
  }

  return { data: null, error: null }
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
