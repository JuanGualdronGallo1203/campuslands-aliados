import { supabase } from '../lib/supabase'
import type { ApiResponse, Lead } from '../types'
import { crearNotificacion } from './notificacion.service'

export async function actualizarComercialLead(
  leadId: number,
  comercialId: number
): Promise<ApiResponse<null>> {
  // Obtener el estado actual del lead (comercial anterior + nombre del referido)
  const { data: leadActual } = await supabase
    .from('leads')
    .select('comercial_id, referido(nombre, apellido)')
    .eq('id', leadId)
    .single()

  const { error } = await supabase
    .from('leads')
    .update({ comercial_id: comercialId })
    .eq('id', leadId)

  if (!error && leadActual) {
    const ref = leadActual.referido as unknown as { nombre: string; apellido?: string } | null
    const nombreLead = ref
      ? `${ref.nombre}${ref.apellido ? ' ' + ref.apellido : ''}`
      : 'un lead'

    // Notificar al nuevo comercial
    crearNotificacion({
      comercial_id: comercialId,
      mensaje: `Se te asignó un nuevo lead: ${nombreLead}`,
    })

    // Notificar al comercial anterior (si existía y es diferente)
    const anteriorId = leadActual.comercial_id as number | null
    if (anteriorId && anteriorId !== comercialId) {
      crearNotificacion({
        comercial_id: anteriorId,
        mensaje: `Se te removió el lead: ${nombreLead}`,
      })
    }
  }

  return { data: null, error: error?.message ?? null }
}

export async function listarTodosLosLeads(): Promise<ApiResponse<Lead[]>> {
  const { data, error } = await supabase
    .from('leads')
    .select(`
      id,
      fecha_creacion,
      referido (
        id,
        nombre,
        apellido,
        interes,
        trazabilidad,
        jornada_interes,
        contactado
      ),
      comercial (
        id,
        nombre,
        apellido
      )
    `)
    .order('fecha_creacion', { ascending: false })

  return { data: (data as unknown as Lead[]) ?? [], error: error?.message ?? null }
}
