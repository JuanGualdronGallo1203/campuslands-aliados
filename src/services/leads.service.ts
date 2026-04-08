import { supabase } from '../lib/supabase'
import type { ApiResponse, Lead } from '../types'

export async function actualizarComercialLead(
  leadId: number,
  comercialId: number
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('leads')
    .update({ comercial_id: comercialId })
    .eq('id', leadId)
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
