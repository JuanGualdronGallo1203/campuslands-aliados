import type { Trazabilidad, JornadaInteres, Interes, Prioridad, LeadComercial } from '../services/comercial.service'

export const TRAZABILIDAD: Trazabilidad[] = ['En proceso', 'Agendado', 'Sandbox', 'Activo', 'Expulsado', 'Retirado', 'Egresado']
export const JORNADAS: JornadaInteres[] = ['Diurna Presencial', 'Nocturna Presencial', 'Nocturna Virtual']
export const INTERESES: Interes[] = ['Interesado', 'No interesado', 'Indeciso', 'Pospuesto']
export const PRIORIDADES: Prioridad[] = ['Baja', 'Media', 'Alta', 'VIP']

export const TRAZABILIDAD_COLOR: Record<string, { bg: string; color: string }> = {
  'En proceso': { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24' },
  'Agendado':   { bg: 'rgba(99,102,241,0.15)',  color: '#818cf8' },
  'Sandbox':    { bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf' },
  'Activo':     { bg: 'rgba(16,185,129,0.15)',  color: '#6ee7b7' },
  'Expulsado':  { bg: 'rgba(239,68,68,0.15)',   color: '#fca5a5' },
  'Retirado':   { bg: 'rgba(107,114,128,0.15)', color: '#9ca3af' },
  'Egresado':   { bg: 'rgba(59,130,246,0.15)',  color: '#93c5fd' },
}

export const INTERES_COLOR: Record<string, { bg: string; color: string }> = {
  'Interesado':    { bg: 'rgba(16,185,129,0.15)', color: '#6ee7b7' },
  'No interesado': { bg: 'rgba(239,68,68,0.15)',  color: '#fca5a5' },
  'Indeciso':      { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24' },
  'Pospuesto':     { bg: 'rgba(168,85,247,0.15)', color: '#d8b4fe' },
}

export const PRIORIDAD_COLOR: Record<string, { bg: string; color: string }> = {
  'Baja':  { bg: 'rgba(107,114,128,0.15)', color: '#9ca3af' },
  'Media': { bg: 'rgba(59,130,246,0.15)',  color: '#93c5fd' },
  'Alta':  { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24' },
  'VIP':   { bg: 'rgba(168,85,247,0.15)',  color: '#d8b4fe' },
}

export function nombreCompleto(l: LeadComercial): string {
  return [l.nombre, l.segundo_nombre, l.apellido, l.segund_apellido].filter(Boolean).join(' ')
}
