import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export interface SubgremioData {
  id: number
  nombre_subgremio: string
  gremio_id: number
}

export interface GremioData {
  id: number
  nombre_gremio: string
  comision_base: number
  creado_por?: number
  subgremios: SubgremioData[]
}

async function getAdminId(authUserId: string): Promise<number | null> {
  const { data } = await supabase
    .from('administrador')
    .select('id')
    .eq('auth_user_id', authUserId)
    .single()
  return data?.id ?? null
}

export async function listarGremiosAdmin(): Promise<ApiResponse<GremioData[]>> {
  const { data, error } = await supabase
    .from('gremio')
    .select('id, nombre_gremio, comision_base, creado_por, subgremio(id, nombre_subgremio, gremio_id)')
    .order('nombre_gremio', { ascending: true })
  if (error) return { data: null, error: error.message }
  const gremios = (data ?? []).map((g: any) => ({
    ...g,
    subgremios: g.subgremio ?? [],
  }))
  return { data: gremios, error: null }
}

export async function crearGremio(
  nombre_gremio: string,
  comision_base: number,
  authUserId: string,
  subgremios: string[]
): Promise<ApiResponse<GremioData>> {
  const adminId = await getAdminId(authUserId)

  const { data: gremioData, error: gremioError } = await supabase
    .from('gremio')
    .insert({ nombre_gremio, comision_base, creado_por: adminId })
    .select('id, nombre_gremio, comision_base, creado_por')
    .single()

  if (gremioError) return { data: null, error: gremioError.message }

  const gremioId = gremioData.id
  const nombresValidos = subgremios.map(s => s.trim()).filter(Boolean)

  if (nombresValidos.length > 0) {
    const { error: subError } = await supabase
      .from('subgremio')
      .insert(nombresValidos.map(nombre_subgremio => ({ nombre_subgremio, gremio_id: gremioId })))
    if (subError) return { data: null, error: subError.message }
  }

  return { data: { ...gremioData, subgremios: [] }, error: null }
}

export async function agregarSubgremio(
  nombre_subgremio: string,
  gremio_id: number
): Promise<ApiResponse<SubgremioData>> {
  const { data, error } = await supabase
    .from('subgremio')
    .insert({ nombre_subgremio, gremio_id })
    .select('id, nombre_subgremio, gremio_id')
    .single()
  if (error) return { data: null, error: error.message }
  return { data, error: null }
}

export async function eliminarSubgremio(id: number): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('subgremio').delete().eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function eliminarGremio(id: number): Promise<ApiResponse<null>> {
  // Supabase eliminará subgremios en cascada si la FK está configurada,
  // si no, primero eliminamos los subgremios manualmente
  await supabase.from('subgremio').delete().eq('gremio_id', id)
  const { error } = await supabase.from('gremio').delete().eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function actualizarComisionGremio(
  id: number,
  comision_base: number
): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('gremio')
    .update({ comision_base })
    .eq('id', id)
  return { data: null, error: error?.message ?? null }
}
