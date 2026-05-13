import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export type Trazabilidad = 'En proceso' | 'Agendado' | 'Sandbox' | 'Activo' | 'Expulsado' | 'Retirado' | 'Egresado'
export type JornadaInteres = 'Diurna Presencial' | 'Nocturna Presencial' | 'Nocturna Virtual'
export type Interes = 'Interesado' | 'No interesado' | 'Indeciso' | 'Pospuesto'
export type Prioridad = 'Baja' | 'Media' | 'Alta' | 'VIP'

export interface ComercialPerfil {
  id: number
  nombre: string
  apellido?: string
  correo?: string
}

export interface ComercialDatos {
  nombre: string
  apellido?: string
  telefono?: string
}

export async function getComercialDatos(authUserId: string): Promise<ApiResponse<ComercialDatos & { id: number; correo?: string }>> {
  const { data, error } = await supabase
    .from('comercial')
    .select('id, nombre, apellido, correo, telefono')
    .eq('auth_user_id', authUserId)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function updateComercialDatos(id: number, payload: ComercialDatos): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('comercial')
    .update(payload)
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export interface Observacion {
  id: number
  referido_id: number
  comercial_id?: number
  texto: string
  created_at: string
}

export interface TrazabilidadHistorial {
  id: number
  referido_id: number
  comercial_id?: number
  estado: Trazabilidad
  created_at: string
}

export interface LeadComercial {
  lead_id: number
  fecha_creacion: string
  referido_id: number
  nombre: string
  segundo_nombre?: string
  apellido?: string
  segund_apellido?: string
  telefono?: string
  edad?: number
  interes?: Interes
  trazabilidad?: Trazabilidad
  jornada_interes?: JornadaInteres
  seguimiento: boolean
  codigo_aliado?: string
  nombre_aliado?: string
  contactado: boolean
  comentarios?: string
  prioridad?: Prioridad
  fecha_registro?: string | null
  fecha_contactado?: string | null
  fecha_pospuesto?: string | null
  fecha_visita?: string | null
}

export interface LeadFormData {
  nombre: string
  apellido: string
  telefono: string
  edad?: number
  interes?: Interes
  trazabilidad?: Trazabilidad
  jornada_interes?: JornadaInteres
  seguimiento: boolean
  prioridad?: Prioridad
  fecha_pospuesto?: string | null
  fecha_visita?: string | null
}

export async function getComercialPerfil(authUserId: string): Promise<ApiResponse<ComercialPerfil>> {
  const { data, error } = await supabase
    .from('comercial')
    .select('id, nombre, apellido, correo')
    .eq('auth_user_id', authUserId)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function listarLeadsComercial(comercialId: number): Promise<ApiResponse<LeadComercial[]>> {
  const { data, error } = await supabase
    .from('leads')
    .select(`
      id,
      fecha_creacion,
      referido (
        id, nombre, segundo_nombre, apellido, segund_apellido,
        telefono, edad, interes, trazabilidad,
        jornada_interes, seguimiento, codigo_aliado, comentarios, contactado, prioridad, fecha_registro, fecha_contactado,
        fecha_pospuesto, fecha_visita
      )
    `)
    .eq('comercial_id', comercialId)
    .order('fecha_creacion', { ascending: false })

  if (error) return { data: null, error: error.message }

  const leads: LeadComercial[] = (data ?? []).map((row: any) => ({
    lead_id: row.id,
    fecha_creacion: row.fecha_creacion,
    referido_id: row.referido.id,
    contactado: row.referido.contactado ?? false,
    prioridad: row.referido.prioridad ?? undefined,
    nombre: row.referido.nombre,
    segundo_nombre: row.referido.segundo_nombre,
    apellido: row.referido.apellido,
    segund_apellido: row.referido.segund_apellido,
    telefono: row.referido.telefono,
    edad: row.referido.edad,
    interes: row.referido.interes,
    trazabilidad: row.referido.trazabilidad,
    jornada_interes: row.referido.jornada_interes,
    seguimiento: row.referido.seguimiento ?? false,
    codigo_aliado: row.referido.codigo_aliado,
    comentarios: row.referido.comentarios,
    fecha_registro: row.referido.fecha_registro,
    fecha_contactado: row.referido.fecha_contactado,
    fecha_pospuesto: row.referido.fecha_pospuesto,
    fecha_visita: row.referido.fecha_visita,
  }))

  // Obtener nombres de aliados por codigo_aliado
  const codigos = [...new Set(leads.map(l => l.codigo_aliado).filter(Boolean))] as string[]
  if (codigos.length > 0) {
    const { data: aliados } = await supabase
      .from('aliado')
      .select('codigo_aliado, nombre, apellido')
      .in('codigo_aliado', codigos)
    if (aliados) {
      const mapaAliados = Object.fromEntries(
        aliados.map((a: any) => [a.codigo_aliado, [a.nombre, a.apellido].filter(Boolean).join(' ')])
      )
      leads.forEach(l => { if (l.codigo_aliado) l.nombre_aliado = mapaAliados[l.codigo_aliado] })
    }
  }

  return { data: leads, error: null }
}

export async function crearLead(comercialId: number, datos: LeadFormData): Promise<ApiResponse<null>> {
  const { data: referido, error: refError } = await supabase
    .from('referido')
    .insert({
      nombre: datos.nombre,
      apellido: datos.apellido || null,
      telefono: datos.telefono,
      edad: datos.edad ?? null,
      interes: datos.interes || null,
      trazabilidad: datos.trazabilidad || null,
      jornada_interes: datos.jornada_interes || null,
      seguimiento: datos.seguimiento,
    })
    .select('id')
    .single()

  if (refError) return { data: null, error: refError.message }

  const { error: leadError } = await supabase
    .from('leads')
    .insert({ referido_id: referido.id, comercial_id: comercialId })

  return { data: null, error: leadError?.message ?? null }
}

/**
 * Construye un objeto de actualización seguro para Supabase.
 * - Campos `undefined` en el input → se omiten (la BD mantiene su valor actual).
 * - Campos con string vacío `""` → se convierten a `null` (limpieza intencional).
 * - Campos con valor → se envían tal cual.
 * - Booleanos → se envían siempre que estén definidos.
 */
function buildSafeUpdate(datos: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(datos)) {
    if (value === undefined) continue // Campo no incluido → no tocar en la BD
    if (value === '') {
      result[key] = null // Cadena vacía = limpieza intencional
    } else {
      result[key] = value
    }
  }
  return result
}

export async function actualizarLead(
  referidoId: number,
  datos: Partial<LeadFormData>
): Promise<ApiResponse<null>> {
  const updateData = buildSafeUpdate(datos as Record<string, unknown>)

  if (Object.keys(updateData).length === 0) {
    return { data: null, error: null } // Nada que actualizar
  }

  const { error } = await supabase
    .from('referido')
    .update(updateData)
    .eq('id', referidoId)

  return { data: null, error: error?.message ?? null }
}

export async function toggleSeguimientoLead(referidoId: number, seguimiento: boolean): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('referido')
    .update({ seguimiento })
    .eq('id', referidoId)
  return { data: null, error: error?.message ?? null }
}

export async function toggleContactadoLead(referidoId: number, contactado: boolean, trazabilidad?: Trazabilidad): Promise<ApiResponse<null>> {
  const updateData: Record<string, unknown> = { contactado }
  if (trazabilidad !== undefined) updateData.trazabilidad = trazabilidad
  const { error } = await supabase
    .from('referido')
    .update(updateData)
    .eq('id', referidoId)
  return { data: null, error: error?.message ?? null }
}

export async function actualizarComentarioComercial(referidoId: number, comentario: string): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('referido')
    .update({ comentarios: comentario || null })
    .eq('id', referidoId)
  return { data: null, error: error?.message ?? null }
}

export async function agregarObservacion(
  referidoId: number,
  comercialId: number,
  texto: string
): Promise<ApiResponse<Observacion>> {
  const { data, error } = await supabase
    .from('observaciones_comercial')
    .insert({ referido_id: referidoId, comercial_id: comercialId, texto })
    .select('id, referido_id, comercial_id, texto, created_at')
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function listarObservaciones(referidoId: number): Promise<ApiResponse<Observacion[]>> {
  const { data, error } = await supabase
    .from('observaciones_comercial')
    .select('id, referido_id, comercial_id, texto, created_at')
    .eq('referido_id', referidoId)
    .order('created_at', { ascending: false })
  return { data: data ?? null, error: error?.message ?? null }
}

export async function editarObservacion(id: number, texto: string): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('observaciones_comercial')
    .update({ texto })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function eliminarObservacion(id: number): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('observaciones_comercial')
    .delete()
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function registrarTrazabilidad(
  referidoId: number,
  comercialId: number,
  estado: Trazabilidad
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('trazabilidad_historial')
    .insert({ referido_id: referidoId, comercial_id: comercialId, estado })
  return { data: null, error: error?.message ?? null }
}

export async function listarTrazabilidadHistorial(referidoId: number): Promise<ApiResponse<TrazabilidadHistorial[]>> {
  const { data, error } = await supabase
    .from('trazabilidad_historial')
    .select('id, referido_id, comercial_id, estado, created_at')
    .eq('referido_id', referidoId)
    .order('created_at', { ascending: false })
  return { data: data ?? null, error: error?.message ?? null }
}
