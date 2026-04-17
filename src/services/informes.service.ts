import { supabase } from '../lib/supabase'

export interface ReferidoRaw {
  trazabilidad: string | null
  jornada_interes: string | null
  fecha_registro: string | null
  codigo_aliado: string | null
}

export interface AliadoRaw {
  nombre: string
  apellido: string | null
  codigo_aliado: string | null
  fecha_creacion: string | null
}

export interface ComisionRaw {
  mes: number
  anio: number
  ganancia_mes: number
}

export interface TrazabilidadItem {
  etapa: string
  total: number
}

export interface TendenciaItem {
  label: string
  referidos: number
  aliados: number
}

export interface TopAliadoItem {
  nombre: string
  codigo_aliado: string
  total: number
  posicion: number
}

export interface JornadaItem {
  jornada: string
  total: number
}

export interface ComisionMesItem {
  label: string
  total: number
}

// ── Raw fetches ──────────────────────────────────────────────────────────────

export async function fetchReferidosRaw(): Promise<ReferidoRaw[]> {
  const { data } = await supabase
    .from('referido')
    .select('trazabilidad, jornada_interes, fecha_registro, codigo_aliado')
  return data ?? []
}

export async function fetchAliadosRaw(): Promise<AliadoRaw[]> {
  const { data } = await supabase
    .from('aliado')
    .select('nombre, apellido, codigo_aliado, fecha_creacion')
  return data ?? []
}

export async function fetchComisionesRaw(): Promise<ComisionRaw[]> {
  const { data } = await supabase
    .from('comision')
    .select('mes, anio, ganancia_mes')
  return data ?? []
}

// ── Agregaciones ─────────────────────────────────────────────────────────────

const MESES_LABEL = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function buildUltimos12Meses(): { anio: number; mes: number; label: string }[] {
  const now = new Date()
  const result = []
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    result.push({ anio: d.getFullYear(), mes: d.getMonth() + 1, label: `${MESES_LABEL[d.getMonth()]} ${d.getFullYear()}` })
  }
  return result
}

export function calcTrazabilidad(referidos: ReferidoRaw[]): TrazabilidadItem[] {
  const mapa: Record<string, number> = {}
  for (const r of referidos) {
    const etapa = r.trazabilidad ?? 'Sin estado'
    mapa[etapa] = (mapa[etapa] ?? 0) + 1
  }
  return Object.entries(mapa)
    .map(([etapa, total]) => ({ etapa, total }))
    .sort((a, b) => b.total - a.total)
}

export function calcTendencia(referidos: ReferidoRaw[], aliados: AliadoRaw[]): TendenciaItem[] {
  const meses = buildUltimos12Meses()
  return meses.map(({ anio, mes, label }) => {
    const ref = referidos.filter(r => {
      if (!r.fecha_registro) return false
      const d = new Date(r.fecha_registro)
      return d.getFullYear() === anio && d.getMonth() + 1 === mes
    }).length
    const ali = aliados.filter(a => {
      if (!a.fecha_creacion) return false
      const d = new Date(a.fecha_creacion)
      return d.getFullYear() === anio && d.getMonth() + 1 === mes
    }).length
    return { label, referidos: ref, aliados: ali }
  })
}

export function calcTopAliados(referidos: ReferidoRaw[], aliados: AliadoRaw[]): TopAliadoItem[] {
  const conteo: Record<string, number> = {}
  for (const r of referidos) {
    if (r.codigo_aliado) conteo[r.codigo_aliado] = (conteo[r.codigo_aliado] ?? 0) + 1
  }
  return aliados
    .filter(a => a.codigo_aliado && conteo[a.codigo_aliado])
    .map(a => ({
      nombre: `${a.nombre}${a.apellido ? ' ' + a.apellido : ''}`,
      codigo_aliado: a.codigo_aliado!,
      total: conteo[a.codigo_aliado!] ?? 0,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)
    .map((item, i) => ({ ...item, posicion: i + 1 }))
}

export function calcReferidosPorMes(referidos: ReferidoRaw[]): TendenciaItem[] {
  return calcTendencia(referidos, []).map(t => ({ ...t, aliados: 0 }))
}

export function calcJornada(referidos: ReferidoRaw[]): JornadaItem[] {
  const mapa: Record<string, number> = {}
  for (const r of referidos) {
    const j = r.jornada_interes ?? 'Sin jornada'
    mapa[j] = (mapa[j] ?? 0) + 1
  }
  return Object.entries(mapa).map(([jornada, total]) => ({ jornada, total }))
}

export function calcComisionesPorMes(comisiones: ComisionRaw[]): ComisionMesItem[] {
  const meses = buildUltimos12Meses()
  return meses.map(({ anio, mes, label }) => {
    const total = comisiones
      .filter(c => c.anio === anio && c.mes === mes)
      .reduce((sum, c) => sum + (c.ganancia_mes ?? 0), 0)
    return { label, total }
  })
}

export function calcComisionesAnioActual(comisiones: ComisionRaw[]): ComisionMesItem[] {
  const anio = new Date().getFullYear()
  return MESES_LABEL.map((label, i) => {
    const mes = i + 1
    const total = comisiones
      .filter(c => c.anio === anio && c.mes === mes)
      .reduce((sum, c) => sum + (c.ganancia_mes ?? 0), 0)
    return { label, total }
  })
}
