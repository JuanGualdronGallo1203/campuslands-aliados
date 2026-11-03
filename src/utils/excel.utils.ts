import * as XLSX from 'xlsx'
import type { LeadComercial } from '../services/comercial.service'

export function exportToExcel(data: any[], filename: string) {
  const worksheet = XLSX.utils.json_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1')
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}

function formatFechaExcel(fecha?: string | null): string {
  if (!fecha) return ''
  try {
    const d = new Date(fecha)
    return isNaN(d.getTime()) ? String(fecha) : d.toLocaleString('es-CO')
  } catch {
    return String(fecha)
  }
}

export function exportarLeadsComercialExcel(leads: LeadComercial[], filename: string) {
  const data = leads.map(l => ({
    'Fecha Registro': formatFechaExcel(l.fecha_registro || l.fecha_creacion),
    'Nombre': l.nombre || '',
    'Segundo Nombre': l.segundo_nombre || '',
    'Apellido': l.apellido || '',
    'Segundo Apellido': l.segund_apellido || '',
    'Teléfono': l.telefono || '',
    'Edad': l.edad ?? '',
    'Interés': l.interes || '',
    'Prioridad': l.prioridad || '',
    'Trazabilidad': l.trazabilidad || '',
    'Jornada': l.jornada_interes || '',
    'Contactado': l.contactado ? 'Sí' : 'No',
    'Fecha Contacto': formatFechaExcel(l.fecha_contactado),
    'Fecha Visita': formatFechaExcel(l.fecha_visita),
    'Fecha Pospuesto': formatFechaExcel(l.fecha_pospuesto),
    'Seguimiento': l.seguimiento ? 'Sí' : 'No',
    'Código Aliado': l.codigo_aliado || '',
    'Aliado': l.nombre_aliado || '',
    'Comentarios': l.comentarios || '',
  }))
  exportToExcel(data, filename)
}
