import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export type Trazabilidad = 'En proceso' | 'Agendado' | 'Sandbox' | 'Activo'
export type JornadaInteres = 'Diurna Presencial' | 'Nocturna Presencial' | 'Nocturna Virtual'
export type Interes = 'Interesado' | 'No interesado' | 'Indeciso'

export interface ComercialPerfil {
  id: number
  nombre: string
  apellido?: string
  correo?: string
}

export interface LeadComercial {
  lead_id: number
  fecha_creacion: string
  referido_id: number
  nombre: string
  apellido?: string
  telefono?: string
  fecha_nacimiento?: string
  interes?: Interes
  trazabilidad?: Trazabilidad
  jornada_interes?: JornadaInteres
  comentarios?: string
  seguimiento: boolean
}

export interface LeadFormData {
  nombre: string
  apellido: string
  telefono: string
  fecha_nacimiento?: string
  interes?: Interes
  trazabilidad?: Trazabilidad
  jornada_interes?: JornadaInteres
  comentarios?: string
  seguimiento: boolean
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
        id, nombre, apellido, telefono,
        fecha_nacimiento, interes, trazabilidad,
        jornada_interes, comentarios, seguimiento
      )
    `)
    .eq('comercial_id', comercialId)
    .order('fecha_creacion', { ascending: false })

  if (error) return { data: null, error: error.message }

  const leads: LeadComercial[] = (data ?? []).map((row: any) => ({
    lead_id: row.id,
    fecha_creacion: row.fecha_creacion,
    referido_id: row.referido.id,
    nombre: row.referido.nombre,
    apellido: row.referido.apellido,
    telefono: row.referido.telefono,
    fecha_nacimiento: row.referido.fecha_nacimiento,
    interes: row.referido.interes,
    trazabilidad: row.referido.trazabilidad,
    jornada_interes: row.referido.jornada_interes,
    comentarios: row.referido.comentarios,
    seguimiento: row.referido.seguimiento ?? true,
  }))

  return { data: leads, error: null }
}

export async function crearLead(comercialId: number, datos: LeadFormData): Promise<ApiResponse<null>> {
  // 1. Insertar referido
  const { data: referido, error: refError } = await supabase
    .from('referido')
    .insert({
      nombre: datos.nombre,
      apellido: datos.apellido || null,
      telefono: datos.telefono,
      fecha_nacimiento: datos.fecha_nacimiento || null,
      interes: datos.interes || null,
      trazabilidad: datos.trazabilidad || null,
      jornada_interes: datos.jornada_interes || null,
      comentarios: datos.comentarios || null,
      seguimiento: datos.seguimiento,
    })
    .select('id')
    .single()

  if (refError) return { data: null, error: refError.message }

  // 2. Insertar lead vinculando referido + comercial
  const { error: leadError } = await supabase
    .from('leads')
    .insert({ referido_id: referido.id, comercial_id: comercialId })

  return { data: null, error: leadError?.message ?? null }
}

export async function actualizarLead(
  referidoId: number,
  datos: Partial<LeadFormData>
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('referido')
    .update({
      nombre: datos.nombre || undefined,
      apellido: datos.apellido || null,
      telefono: datos.telefono || null,
      fecha_nacimiento: datos.fecha_nacimiento || null,
      interes: datos.interes || null,
      trazabilidad: datos.trazabilidad || null,
      jornada_interes: datos.jornada_interes || null,
      comentarios: datos.comentarios || null,
      seguimiento: datos.seguimiento,
    })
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
