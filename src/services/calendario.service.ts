import { supabase } from '../lib/supabase';
import type { ApiResponse } from '../types';

export interface VisitaCalendario {
  id: number;
  nombre: string;
  apellido?: string;
  interes?: string;
  fecha_visita: string;
  prioridad?: string;
  comercial_id?: number;
  comercial_nombre?: string;
  contactado?: boolean;
  lead_id?: number;
}

/**
 * List visits for admin (all referidos with fecha_visita) filtered by month/year.
 */
export async function listarVisitasAdmin(mes: number, anio: number): Promise<ApiResponse<VisitaCalendario[]>> {
  const start = new Date(anio, mes - 1, 1).toISOString();
  const end = new Date(anio, mes, 0, 23, 59, 59).toISOString();
  const { data, error } = await supabase
    .from('referido')
    .select(`id, nombre, apellido, interes, fecha_visita, prioridad, contactado, leads(id, comercial_id, comercial(nombre, apellido))`)
    .gte('fecha_visita', start)
    .lte('fecha_visita', end)
    .order('fecha_visita', { ascending: true });

  const visitas = (data ?? []).map((r: any) => ({
    id: r.id,
    nombre: r.nombre,
    apellido: r.apellido,
    interes: r.interes,
    fecha_visita: r.fecha_visita,
    prioridad: r.prioridad,
    contactado: r.contactado,
    lead_id: r.leads?.[0]?.id,
    comercial_id: r.leads?.[0]?.comercial_id,
    comercial_nombre: r.leads?.[0]?.comercial
      ? `${r.leads[0].comercial.nombre} ${r.leads[0].comercial.apellido ?? ''}`.trim()
      : undefined,
  }));

  return { data: visitas as VisitaCalendario[], error: error?.message ?? null };
}

/**
 * List visits for a specific comercial.
 */
export async function listarVisitasComercial(comercialId: number, mes: number, anio: number): Promise<ApiResponse<VisitaCalendario[]>> {
  const start = new Date(anio, mes - 1, 1).toISOString();
  const end = new Date(anio, mes, 0, 23, 59, 59).toISOString();
  const { data, error } = await supabase
    .from('referido')
    .select(`id, nombre, apellido, interes, fecha_visita, prioridad, contactado, leads!inner(id, comercial_id, comercial(nombre, apellido))`)
    .gte('fecha_visita', start)
    .lte('fecha_visita', end)
    .eq('leads.comercial_id', comercialId)
    .order('fecha_visita', { ascending: true });

  const visitas = (data ?? []).map((r: any) => ({
    id: r.id,
    nombre: r.nombre,
    apellido: r.apellido,
    interes: r.interes,
    fecha_visita: r.fecha_visita,
    prioridad: r.prioridad,
    contactado: r.contactado,
    lead_id: r.leads?.[0]?.id,
    comercial_id: comercialId,
    comercial_nombre: undefined,
  }));

  return { data: visitas as VisitaCalendario[], error: error?.message ?? null };
}

/**
 * Marca la visita como notificada para evitar duplicados.
 */
export async function marcarNotificacionEnviada(referidoId: number): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('referido')
    .update({ notificacion_visita_enviada: true })
    .eq('id', referidoId);
  return { data: null, error: error?.message ?? null };
}
