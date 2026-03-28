import { supabase } from '../lib/supabase'
import { supabaseAdmin } from '../lib/supabaseAdmin'
import type { ApiResponse } from '../types'

export type Genero = 'Masculino' | 'Femenino'

export interface AliadoPerfil {
  id: number
  nombre: string
  apellido?: string
  correo?: string
  codigo_aliado?: string
  gremio_id?: number
}

export interface AliadoDatos {
  nombre: string
  segundo_nombre?: string
  apellido?: string
  segundo_apellido?: string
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
    .select('id, nombre, segundo_nombre, apellido, segundo_apellido, correo, documento, fecha_nacimiento, telefono, ciudad, genero, dirrecion, barrio')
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

export interface Subgremio {
  id: number
  nombre_subgremio: string
  gremio_id: number
}

export interface Gremio {
  id: number
  nombre_gremio: string
  subgremios: Subgremio[]
}

export async function listarGremios(): Promise<ApiResponse<Gremio[]>> {
  const { data, error } = await supabase
    .from('gremio')
    .select('id, nombre_gremio, subgremio(id, nombre_subgremio, gremio_id)')
    .order('nombre_gremio', { ascending: true })
  if (error) return { data: null, error: error.message }
  const gremios = (data ?? []).map((g: any) => ({
    ...g,
    subgremios: g.subgremio ?? [],
  }))
  return { data: gremios, error: null }
}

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
  subgremio_id?: number
  nombre_gremio?: string
  nombre_subgremio?: string
}

export async function listarAliadosAdmin(): Promise<ApiResponse<AliadoAdmin[]>> {
  const { data, error } = await supabase
    .from('aliado')
    .select(`
      id, nombre, apellido, correo, documento, telefono, ciudad, genero,
      dirrecion, barrio, fecha_nacimiento, estado_aliado, fecha_creacion,
      codigo_aliado, gremio_id, subgremio_id,
      gremio(nombre_gremio),
      subgremio(nombre_subgremio)
    `)
    .order('fecha_creacion', { ascending: false })
  if (error) return { data: null, error: error.message }
  const aliados = (data ?? []).map((a: any) => ({
    ...a,
    nombre_gremio: a.gremio?.nombre_gremio ?? undefined,
    nombre_subgremio: a.subgremio?.nombre_subgremio ?? undefined,
  }))
  return { data: aliados, error: null }
}

export async function toggleEstadoAliado(id: number, estado: boolean): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('aliado').update({ estado_aliado: estado }).eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function getAliadoPerfil(authUserId: string): Promise<ApiResponse<AliadoPerfil>> {
  const { data, error } = await supabase
    .from('aliado')
    .select('id, nombre, apellido, correo, codigo_aliado, gremio_id')
    .eq('auth_user_id', authUserId)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function eliminarAliado(id: number): Promise<ApiResponse<null>> {
  // 1. Obtener auth_user_id y codigo_aliado
  const { data: aliado, error: getError } = await supabase
    .from('aliado')
    .select('auth_user_id, codigo_aliado')
    .eq('id', id)
    .single()

  if (getError || !aliado) return { data: null, error: 'Aliado no encontrado' }

  // 2. Obtener IDs de referidos del aliado
  const { data: referidos } = await supabase
    .from('referido')
    .select('id')
    .eq('codigo_aliado', aliado.codigo_aliado)

  const referidoIds = (referidos ?? []).map((r: any) => r.id)

  // 3. Eliminar leads de esos referidos
  if (referidoIds.length > 0) {
    const { error } = await supabase.from('leads').delete().in('referido_id', referidoIds)
    if (error) return { data: null, error: error.message }
  }

  // 4. Eliminar referidos
  if (aliado.codigo_aliado) {
    const { error } = await supabase.from('referido').delete().eq('codigo_aliado', aliado.codigo_aliado)
    if (error) return { data: null, error: error.message }
  }

  // 5. Eliminar comisiones del aliado
  const { error: comisionError } = await supabase.from('comision').delete().eq('aliado_id', id)
  if (comisionError) return { data: null, error: comisionError.message }

  // 6. Eliminar cuentas bancarias del aliado
  const { error: cuentaError } = await supabase.from('aliado_cuenta_bancaria').delete().eq('aliado_id', id)
  if (cuentaError) return { data: null, error: cuentaError.message }

  // 7. Eliminar registro del aliado
  const { error: aliadoError } = await supabase.from('aliado').delete().eq('id', id)
  if (aliadoError) return { data: null, error: aliadoError.message }

  // 8. Eliminar usuario de auth
  if (aliado.auth_user_id) {
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(aliado.auth_user_id)
    if (authError) return { data: null, error: authError.message }
  }

  return { data: null, error: null }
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

export interface RankingRow {
  puesto: number
  aliado_id: number
  nombre: string
  apellido: string | null
  ganancia_mes: number
}

export async function getRankingMensual(mes: number, anio: number): Promise<RankingRow[]> {
  const { data, error } = await supabase.rpc('get_ranking_mensual', {
    p_mes: mes,
    p_anio: anio,
  })
  if (error || !data) return []
  return (data as any[]).map(r => ({
    puesto: Number(r.puesto),
    aliado_id: Number(r.aliado_id),
    nombre: r.nombre,
    apellido: r.apellido ?? null,
    ganancia_mes: r.ganancia_mes,
  }))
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
