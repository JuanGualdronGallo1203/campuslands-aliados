import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export type Genero = 'Masculino' | 'Femenino'

export interface AliadoPerfil {
  id: number
  nombre: string
  apellido?: string
  correo?: string
  codigo_aliado?: string
}

export interface AliadoDatos {
  nombre: string
  apellido?: string
  documento?: number
  fecha_nacimiento?: string
  telefono?: string
  ciudad?: string
  genero?: Genero
  dirrecion?: string
  barrio?: string
}

export async function getAliadoDatos(authUserId: string): Promise<ApiResponse<AliadoDatos & { id: number; correo?: string }>> {
  const { data, error } = await supabase
    .from('aliado')
    .select('id, nombre, apellido, correo, documento, fecha_nacimiento, telefono, ciudad, genero, dirrecion, barrio')
    .eq('auth_user_id', authUserId)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function updateAliadoDatos(id: number, payload: AliadoDatos): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('aliado')
    .update(payload)
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export interface AliadoStats {
  totalReferidos: number
  gananciaMes: number
  gananciaTotal: number
}

export interface MesData {
  mes: number
  anio: number
  referidos: number
  ganancia: number
  label: string
}

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export interface AliadoAdmin {
  id: number
  nombre: string
  apellido?: string
  correo?: string
  documento?: number
  telefono?: string
  ciudad?: string
  genero?: string
  dirrecion?: string
  barrio?: string
  fecha_nacimiento?: string
  estado_aliado?: boolean
  fecha_creacion?: string
  codigo_aliado?: string
  gremio_id?: number
}

export async function listarAliadosAdmin(): Promise<ApiResponse<AliadoAdmin[]>> {
  const { data, error } = await supabase
    .from('aliado')
    .select('id, nombre, apellido, correo, documento, telefono, ciudad, genero, dirrecion, barrio, fecha_nacimiento, estado_aliado, fecha_creacion, codigo_aliado, gremio_id')
    .order('fecha_creacion', { ascending: false })
  return { data: data ?? null, error: error?.message ?? null }
}

export async function toggleEstadoAliado(id: number, estado: boolean): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('aliado').update({ estado_aliado: estado }).eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function getAliadoPerfil(authUserId: string): Promise<ApiResponse<AliadoPerfil>> {
  const { data, error } = await supabase
    .from('aliado')
    .select('id, nombre, apellido, correo, codigo_aliado')
    .eq('auth_user_id', authUserId)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function getAliadoStats(aliadoId: number, codigoAliado: string): Promise<AliadoStats> {
  const now = new Date()
  const mesActual = now.getMonth() + 1
  const anioActual = now.getFullYear()

  const [referidosRes, comisionMesRes, comisionTotalRes] = await Promise.all([
    supabase.from('referido').select('id', { count: 'exact', head: true }).eq('codigo_aliado', codigoAliado),
    supabase.from('comision').select('ganancia_mes').eq('aliado_id', aliadoId).eq('mes', mesActual).eq('anio', anioActual).maybeSingle(),
    supabase.from('comision').select('ganancia_mes').eq('aliado_id', aliadoId),
  ])

  const gananciaTotal = (comisionTotalRes.data ?? []).reduce(
    (sum, c) => sum + (c.ganancia_mes ?? 0), 0
  )

  return {
    totalReferidos: referidosRes.count ?? 0,
    gananciaMes: comisionMesRes.data?.ganancia_mes ?? 0,
    gananciaTotal,
  }
}

export async function getUltimos5Meses(aliadoId: number, codigoAliado: string): Promise<MesData[]> {
  const now = new Date()
  const meses: MesData[] = []

  for (let i = 4; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const mes = d.getMonth() + 1
    const anio = d.getFullYear()

    // Referidos registrados en ese mes
    const desde = new Date(anio, mes - 1, 1).toISOString()
    const hasta = new Date(anio, mes, 0, 23, 59, 59).toISOString()

    const [refRes, comRes] = await Promise.all([
      supabase.from('referido')
        .select('id', { count: 'exact', head: true })
        .eq('codigo_aliado', codigoAliado)
        .gte('fecha_registro', desde)
        .lte('fecha_registro', hasta),
      supabase.from('comision')
        .select('ganancia_mes')
        .eq('aliado_id', aliadoId)
        .eq('mes', mes)
        .eq('anio', anio)
        .maybeSingle(),
    ])

    meses.push({
      mes,
      anio,
      referidos: refRes.count ?? 0,
      ganancia: comRes.data?.ganancia_mes ?? 0,
      label: `${MESES[mes - 1]} ${anio}`,
    })
  }

  return meses
}
