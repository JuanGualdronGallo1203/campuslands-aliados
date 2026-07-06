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
  prioridad?: string
  seguimiento: boolean
  contactado: boolean
  comentarios?: string
  codigo_aliado?: string
  nombre_aliado?: string
  telefono?: string
  nombre_comercial?: string
  fecha_pospuesto?: string
  fecha_visita?: string
  fecha_contactado?: string
}

export interface ReferidoFormData {
  nombre: string
  segundo_nombre?: string
  apellido?: string
  segund_apellido?: string
  telefono: string
  edad?: number
  interes?: string
  trazabilidad?: string
  jornada_interes?: string
  prioridad?: string
  comentarios?: string
  fecha_pospuesto?: string | null
  fecha_visita?: string | null
}

export interface ReferidosPage {
  data: Referido[]
  total: number
}

const PAGE_SIZE = 6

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
       interes, trazabilidad, jornada_interes, seguimiento, contactado, fecha_contactado, comentarios,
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

export async function exportarTodosReferidosAliado(
  codigoAliado: string,
  search: string = '',
  filtroTrazabilidad?: string,
  filtroInteres?: string,
  filtroContactado?: boolean | null
): Promise<ApiResponse<Referido[]>> {
  let query = supabase
    .from('referido')
    .select(
      `id, nombre, segundo_nombre, apellido, segund_apellido, edad, fecha_registro,
       interes, trazabilidad, jornada_interes, seguimiento, contactado, fecha_contactado, comentarios,
       codigo_aliado, telefono,
       leads(comercial_id, comercial(nombre, apellido))`
    )
    .eq('codigo_aliado', codigoAliado)
    .order('fecha_registro', { ascending: false })

  if (search.trim()) {
    query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%`)
  }
  if (filtroTrazabilidad) query = query.eq('trazabilidad', filtroTrazabilidad)
  if (filtroInteres) query = query.eq('interes', filtroInteres)
  if (filtroContactado !== null && filtroContactado !== undefined) {
    query = query.eq('contactado', filtroContactado)
  }

  const { data, error } = await query

  const referidos = (data ?? []).map((r: any) => ({
    ...r,
    nombre_comercial: r.leads?.[0]?.comercial
      ? `${r.leads[0].comercial.nombre} ${r.leads[0].comercial.apellido ?? ''}`.trim()
      : undefined,
    leads: undefined,
  }))

  return {
    data: referidos as Referido[],
    error: error?.message ?? null,
  }
}

export async function validarTelefonoEnSheets(
  telefono: string
): Promise<ApiResponse<{ permitido: boolean; mensaje?: string }>> {
  const { data, error } = await supabase.functions.invoke('validar-telefono-sheets', {
    body: { telefono },
  })
  if (error) return { data: null, error: error.message }
  return { data: data as { permitido: boolean; mensaje?: string }, error: null }
}

export async function crearReferido(
  datos: ReferidoFormData,
  codigoAliado: string,
  comercialId?: number
): Promise<ApiResponse<null>> {
  // 1. Validar teléfono contra Google Sheets
  const { data: validacion, error: validError } = await validarTelefonoEnSheets(datos.telefono)
  if (validError) return { data: null, error: `Error al validar teléfono: ${validError}` }
  if (validacion && !validacion.permitido) {
    return { data: null, error: validacion.mensaje ?? 'El teléfono no puede ser registrado.' }
  }

  // 2. Insertar referido
  const { data: referido, error: refError } = await supabase
    .from('referido')
    .insert({
      nombre: datos.nombre,
      segundo_nombre: datos.segundo_nombre || null,
      apellido: datos.apellido || null,
      segund_apellido: datos.segund_apellido || null,
      telefono: datos.telefono,
      edad: datos.edad ?? null,
      interes: datos.interes || null,
      trazabilidad: datos.trazabilidad || null,
      jornada_interes: datos.jornada_interes || null,
      prioridad: datos.prioridad || null,
      comentarios: datos.comentarios || null,
      codigo_aliado: codigoAliado,
      fecha_registro: new Date().toISOString(),
      seguimiento: false,
    })
    .select('id')
    .single()

  if (refError) return { data: null, error: refError.message }

  // 3. Asignar comercial: manual si se indicó, round-robin si no
  if (comercialId) {
    const { error: leadError } = await supabase
      .from('leads')
      .insert({ referido_id: referido.id, comercial_id: comercialId, fecha_creacion: new Date().toISOString() })
    if (leadError) return { data: null, error: leadError.message }
  } else {
    const { error: asignError } = await supabase.rpc('asignar_comercial_a_referido', {
      p_referido_id: referido.id,
    })
    if (asignError) return { data: null, error: asignError.message }
  }

  return { data: null, error: null }
}

export async function toggleContactado(
  id: number,
  contactado: boolean,
  fechaContactado?: string | null,
  trazabilidad?: string
): Promise<ApiResponse<null>> {
  const updateData: any = { 
    contactado,
    fecha_contactado: fechaContactado === undefined ? undefined : fechaContactado 
  }
  
  if (trazabilidad !== undefined) updateData.trazabilidad = trazabilidad
  
  // Limpiar campos undefined
  Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key])

  const { error } = await supabase
    .from('referido')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()
    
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

/**
 * Construye un objeto de actualización seguro para Supabase.
 * - Campos `undefined` → se omiten (la BD mantiene su valor actual).
 * - Cadena vacía `""` → se convierte a `null` (limpieza intencional).
 * - Valores reales → se envían tal cual.
 */
function buildSafeUpdate(datos: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(datos)) {
    if (value === undefined) continue
    if (value === '') {
      result[key] = null
    } else {
      result[key] = value
    }
  }
  return result
}

export async function actualizarReferido(
  id: number,
  datos: Partial<ReferidoFormData>
): Promise<ApiResponse<null>> {
  const updateData = buildSafeUpdate(datos as Record<string, unknown>)

  if (Object.keys(updateData).length === 0) {
    return { data: null, error: null }
  }

  const { error } = await supabase
    .from('referido')
    .update(updateData)
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export interface MensajeAliado {
  id: number
  referido_id: number
  codigo_aliado?: string
  texto: string
  created_at: string
}

export async function agregarMensajeAliado(
  referidoId: number,
  codigoAliado: string,
  texto: string
): Promise<ApiResponse<MensajeAliado>> {
  const { data, error } = await supabase
    .from('mensajes_aliado')
    .insert({ referido_id: referidoId, codigo_aliado: codigoAliado, texto })
    .select('id, referido_id, codigo_aliado, texto, created_at')
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function listarMensajesAliado(referidoId: number): Promise<ApiResponse<MensajeAliado[]>> {
  const { data, error } = await supabase
    .from('mensajes_aliado')
    .select('id, referido_id, codigo_aliado, texto, created_at')
    .eq('referido_id', referidoId)
    .order('created_at', { ascending: true })
  return { data: data ?? null, error: error?.message ?? null }
}

export async function editarMensajeAliado(id: number, texto: string): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('mensajes_aliado')
    .update({ texto })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function eliminarMensajeAliado(id: number): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('mensajes_aliado')
    .delete()
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function eliminarReferido(id: number): Promise<ApiResponse<null>> {
  const { error: leadsError } = await supabase
    .from('leads')
    .delete()
    .eq('referido_id', id)
  if (leadsError) return { data: null, error: leadsError.message }

  const { error } = await supabase
    .from('referido')
    .delete()
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function listarReferidosAdmin(
  page: number,
  search: string,
  filtroInteres?: string,
  filtroContactado?: boolean | null,
  filtroPrioridad?: string
): Promise<ApiResponse<ReferidosPage>> {
  const from = page * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('referido')
    .select(
      `id, nombre, segundo_nombre, apellido, segund_apellido, edad, telefono, interes, jornada_interes,
       prioridad, contactado, fecha_contactado, codigo_aliado, fecha_registro, comentarios, fecha_pospuesto, fecha_visita,
       aliado!referido_codigo_aliado_fkey(nombre, apellido)`,
      { count: 'exact' }
    )
    .order('fecha_registro', { ascending: false })
    .range(from, to)

  if (search.trim()) {
    query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%,codigo_aliado.ilike.%${search}%,telefono.ilike.%${search}%`)
  }
  if (filtroInteres) query = query.eq('interes', filtroInteres)
  if (filtroPrioridad) query = query.eq('prioridad', filtroPrioridad)
  if (filtroContactado !== null && filtroContactado !== undefined) {
    query = query.eq('contactado', filtroContactado)
  }

  const { data, error, count } = await query

  const referidos = (data ?? []).map((r: any) => ({
    ...r,
    nombre_aliado: r.aliado
      ? `${r.aliado.nombre ?? ''} ${r.aliado.apellido ?? ''}`.trim()
      : undefined,
    aliado: undefined,
  }))

  return {
    data: { data: referidos as Referido[], total: count ?? 0 },
    error: error?.message ?? null,
  }
}

export async function exportarTodosReferidosAdmin(
  search: string = '',
  filtroInteres?: string,
  filtroContactado?: boolean | null,
  filtroPrioridad?: string
): Promise<ApiResponse<Referido[]>> {
  let query = supabase
    .from('referido')
    .select(
      `id, nombre, segundo_nombre, apellido, segund_apellido, edad, telefono, interes, jornada_interes,
       prioridad, contactado, fecha_contactado, codigo_aliado, fecha_registro, comentarios, fecha_pospuesto, fecha_visita,
       aliado!referido_codigo_aliado_fkey(nombre, apellido)`
    )
    .order('fecha_registro', { ascending: false })

  if (search.trim()) {
    query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%,codigo_aliado.ilike.%${search}%,telefono.ilike.%${search}%`)
  }
  if (filtroInteres) query = query.eq('interes', filtroInteres)
  if (filtroPrioridad) query = query.eq('prioridad', filtroPrioridad)
  if (filtroContactado !== null && filtroContactado !== undefined) {
    query = query.eq('contactado', filtroContactado)
  }

  const { data, error } = await query

  const referidos = (data ?? []).map((r: any) => ({
    ...r,
    nombre_aliado: r.aliado
      ? `${r.aliado.nombre ?? ''} ${r.aliado.apellido ?? ''}`.trim()
      : undefined,
    aliado: undefined,
  }))

  return {
    data: referidos as Referido[],
    error: error?.message ?? null,
  }
}
