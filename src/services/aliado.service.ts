import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export type Genero = 'Masculino' | 'Femenino'

export interface AliadoPerfil {
  id: number
  nombre: string
  apellido?: string
  correo?: string
  codigo_aliado?: string
  gremio_id?: number
  grupo_id?: number
  lider_grupo?: boolean
  estado_aliado?: boolean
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
    .select('id, nombre, segundo_nombre, apellido, segundo_apellido, correo, codigo_aliado, documento, fecha_nacimiento, telefono, ciudad, genero, dirrecion, barrio')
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
  segundo_nombre?: string
  apellido?: string
  segundo_apellido?: string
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
  auth_user_id?: string
}

export async function listarAliadosAdmin(): Promise<ApiResponse<AliadoAdmin[]>> {
  const { data, error } = await supabase
    .from('aliado')
    .select(`
      id, auth_user_id, nombre, segundo_nombre, apellido, segundo_apellido, correo, documento,
      telefono, ciudad, genero, dirrecion, barrio, fecha_nacimiento, estado_aliado,
      fecha_creacion, codigo_aliado, gremio_id, subgremio_id,
      gremio(nombre_gremio),
      subgremio(nombre_subgremio)
    `)
    .order('id', { ascending: false })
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
    .select('id, nombre, apellido, correo, codigo_aliado, gremio_id, grupo_id, lider_grupo, estado_aliado')
    .eq('auth_user_id', authUserId)
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}

export interface GrupoMiembro {
  aliado_id: number
  nombre: string
  apellido: string | null
  lider_grupo: boolean
  referidos_concurso: number
}

export async function getGrupoConcurso(aliadoId: number): Promise<ApiResponse<GrupoMiembro[]>> {
  const { data, error } = await supabase.rpc('get_grupo_concurso', { p_aliado_id: aliadoId })
  if (error) return { data: null, error: error.message }
  return {
    data: (data as any[]).map(r => ({
      aliado_id: Number(r.aliado_id),
      nombre: r.nombre,
      apellido: r.apellido ?? null,
      lider_grupo: r.lider_grupo ?? false,
      referidos_concurso: Number(r.referidos_concurso),
    })),
    error: null,
  }
}

export async function getGrupoNombre(grupoId: number): Promise<string | null> {
  const { data } = await supabase
    .from('grupo')
    .select('grupo_nombre')
    .eq('id', grupoId)
    .single()
  return (data as any)?.grupo_nombre ?? null
}

export interface NuevoAliadoData {
  nombre: string
  segundo_nombre?: string
  apellido?: string
  segundo_apellido?: string
  documento?: number
  telefono: string
  password: string
  correo?: string
  fecha_nacimiento?: string
  ciudad?: string
  barrio?: string
  dirrecion?: string
  genero?: Genero
  gremio_id?: number
  subgremio_id?: number
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) return {}
  return { Authorization: `Bearer ${session.access_token}` }
}

export async function verificarTelefonoAliado(telefono: string): Promise<boolean> {
  const { data } = await supabase.from('aliado').select('id').eq('telefono', telefono.trim()).maybeSingle()
  return !!data
}

export async function crearAliado(datos: NuevoAliadoData): Promise<ApiResponse<AliadoAdmin>> {
  const headers = await getAuthHeaders()
  const { data, error } = await supabase.functions.invoke('admin-crear-aliado', { body: datos, headers })
  if (error) {
    try {
      const body = await (error as any).context?.json?.()
      return { data: null, error: body?.error ?? error.message }
    } catch {
      return { data: null, error: error.message }
    }
  }
  if (data?.error) return { data: null, error: data.error }
  return { data: data.data as AliadoAdmin, error: null }
}

export async function eliminarAliado(id: number): Promise<ApiResponse<null>> {
  const headers = await getAuthHeaders()
  const { data, error } = await supabase.functions.invoke('admin-eliminar-aliado', { body: { id }, headers })
  if (error) {
    try {
      const body = await (error as any).context?.json?.()
      return { data: null, error: body?.error ?? error.message }
    } catch {
      return { data: null, error: error.message }
    }
  }
  if (data?.error) return { data: null, error: data.error }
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
  total_referidos: number
}

export interface RankingGrupoRow {
  puesto: number
  grupo_id: number
  grupo_nombre: string
  total_referidos: number
}

export async function getRankingGrupos(): Promise<RankingGrupoRow[]> {
  const { data, error } = await supabase.rpc('get_ranking_grupos')
  if (error || !data) return []
  return (data as any[]).map(r => ({
    puesto: Number(r.puesto),
    grupo_id: Number(r.grupo_id),
    grupo_nombre: r.grupo_nombre,
    total_referidos: Number(r.total_referidos),
  }))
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
    total_referidos: Number(r.total_referidos),
  }))
}

export async function getUltimos5Meses(aliadoId: number, codigoAliado: string): Promise<MesData[]> {
  const now = new Date()
  const meses: MesData[] = []

  for (let i = 4; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const mes = d.getMonth() + 1
    const anio = d.getFullYear()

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

export async function cambiarPasswordAliado(
  aliadoId: number,
  nuevaPassword: string
): Promise<ApiResponse<null>> {
  const headers = await getAuthHeaders()
  const { data, error } = await supabase.functions.invoke('admin-cambiar-password', {
    body: { aliado_id: aliadoId, nueva_password: nuevaPassword },
    headers,
  })
  if (error) {
    try {
      const body = await (error as any).context?.json?.()
      return { data: null, error: body?.error ?? error.message }
    } catch {
      return { data: null, error: error.message }
    }
  }
  if (data?.error) return { data: null, error: data.error }
  return { data: null, error: null }
}
