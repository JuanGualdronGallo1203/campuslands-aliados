import { supabase } from '../lib/supabase'
import type { ApiResponse } from '../types'

export interface GrupoMiembroAdmin {
  id: number
  nombre: string
  apellido?: string
  lider_grupo: boolean
}

export interface GrupoAdmin {
  id: number
  grupo_nombre: string
  miembros: GrupoMiembroAdmin[]
}

export interface AliadoSinGrupo {
  id: number
  nombre: string
  apellido?: string
}

export async function listarGruposAdmin(): Promise<ApiResponse<GrupoAdmin[]>> {
  const { data, error } = await supabase
    .from('grupo')
    .select('id, grupo_nombre, aliado(id, nombre, apellido, lider_grupo)')
    .order('grupo_nombre', { ascending: true })
  if (error) return { data: null, error: error.message }
  const grupos = (data ?? []).map((g: any) => ({
    id: g.id,
    grupo_nombre: g.grupo_nombre,
    miembros: (g.aliado ?? []).map((a: any) => ({
      id: a.id,
      nombre: a.nombre,
      apellido: a.apellido ?? undefined,
      lider_grupo: a.lider_grupo ?? false,
    })),
  }))
  return { data: grupos, error: null }
}

export async function crearGrupo(nombre: string): Promise<ApiResponse<GrupoAdmin>> {
  const { data, error } = await supabase
    .from('grupo')
    .insert({ grupo_nombre: nombre })
    .select('id, grupo_nombre')
    .single()
  if (error) return { data: null, error: error.message }
  return { data: { ...(data as any), miembros: [] }, error: null }
}

export async function actualizarNombreGrupo(id: number, nombre: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('grupo').update({ grupo_nombre: nombre }).eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function eliminarGrupo(id: number): Promise<ApiResponse<null>> {
  // Desasignar aliados antes de eliminar
  await supabase.from('aliado').update({ grupo_id: null, lider_grupo: false }).eq('grupo_id', id)
  const { error } = await supabase.from('grupo').delete().eq('id', id)
  return { data: null, error: error?.message ?? null }
}

export async function listarAliadosSinGrupo(): Promise<ApiResponse<AliadoSinGrupo[]>> {
  const { data, error } = await supabase
    .from('aliado')
    .select('id, nombre, apellido')
    .is('grupo_id', null)
    .eq('estado_aliado', true)
    .order('nombre', { ascending: true })
  if (error) return { data: null, error: error.message }
  return {
    data: (data ?? []).map((a: any) => ({
      id: a.id,
      nombre: a.nombre,
      apellido: a.apellido ?? undefined,
    })),
    error: null,
  }
}

export async function asignarAliadoGrupo(aliadoId: number, grupoId: number): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('aliado').update({ grupo_id: grupoId }).eq('id', aliadoId)
  return { data: null, error: error?.message ?? null }
}

export async function removerAliadoDeGrupo(aliadoId: number): Promise<ApiResponse<null>> {
  const { error } = await supabase
    .from('aliado')
    .update({ grupo_id: null, lider_grupo: false })
    .eq('id', aliadoId)
  return { data: null, error: error?.message ?? null }
}

export async function asignarLiderGrupo(grupoId: number, aliadoId: number): Promise<ApiResponse<null>> {
  // Quitar líder a todos los miembros del grupo
  const { error: e1 } = await supabase
    .from('aliado')
    .update({ lider_grupo: false })
    .eq('grupo_id', grupoId)
  if (e1) return { data: null, error: e1.message }

  // Asignar líder al aliado seleccionado
  const { error: e2 } = await supabase
    .from('aliado')
    .update({ lider_grupo: true })
    .eq('id', aliadoId)
  return { data: null, error: e2?.message ?? null }
}

export async function quitarLiderGrupo(aliadoId: number): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('aliado').update({ lider_grupo: false }).eq('id', aliadoId)
  return { data: null, error: error?.message ?? null }
}
