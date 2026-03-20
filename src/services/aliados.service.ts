import { supabase } from '../lib/supabase'
import type { Aliado, AliadoFormData, ApiResponse } from '../types'

const TABLE = 'aliados'

export async function getAliados(): Promise<ApiResponse<Aliado[]>> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })
  return { data, error: error?.message ?? null }
}

export async function getAliadoById(id: string): Promise<ApiResponse<Aliado>> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .single()
  return { data, error: error?.message ?? null }
}

export async function createAliado(payload: AliadoFormData): Promise<ApiResponse<Aliado>> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert(payload)
    .select()
    .single()
  return { data, error: error?.message ?? null }
}

export async function updateAliado(id: string, payload: Partial<AliadoFormData>): Promise<ApiResponse<Aliado>> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  return { data, error: error?.message ?? null }
}

export async function deleteAliado(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  return { data: null, error: error?.message ?? null }
}
