import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export type MedioPago = 'Transferencia Bancaria' | 'Nequi' | 'Bre-B' | 'Daviplata'
export type TipoCuenta = 'Ahorros' | 'Corriente'

export interface CuentaBancaria {
  id?: number
  aliado_id: number
  medio_pago: MedioPago
  tipos_cuenta?: TipoCuenta
  banco_cuenta?: string
  numero_cuenta?: string
}

export async function getCuentaBancaria(aliadoId: number): Promise<ApiResponse<CuentaBancaria>> {
  const { data, error } = await supabase
    .from('aliado_cuenta_bancaria')
    .select('*')
    .eq('aliado_id', aliadoId)
    .maybeSingle()
  return { data: data ?? null, error: error?.message ?? null }
}

export async function deleteCuentaBancaria(id: number): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('aliado_cuenta_bancaria').delete().eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function upsertCuentaBancaria(payload: CuentaBancaria): Promise<ApiResponse<CuentaBancaria>> {
  const { data: existing } = await getCuentaBancaria(payload.aliado_id)

  if (existing?.id) {
    const { id: _, aliado_id: __, ...fields } = payload
    const sanitized = {
      ...fields,
      tipos_cuenta: fields.tipos_cuenta ?? null,
      banco_cuenta: fields.banco_cuenta || null,
    }
    const { data, error } = await supabase
      .from('aliado_cuenta_bancaria')
      .update(sanitized)
      .eq('id', existing.id)
      .select()
      .single()
    return { data: data ?? null, error: error?.message ?? null }
  }

  const { data, error } = await supabase
    .from('aliado_cuenta_bancaria')
    .insert(payload)
    .select()
    .single()
  return { data: data ?? null, error: error?.message ?? null }
}
