import { supabase } from '../lib/supabase'
import type { LoginCredentials, RegisterCredentials, ApiResponse } from '../types'

export async function login(credentials: LoginCredentials): Promise<ApiResponse<null>> {
  const { error } = await supabase.auth.signInWithPassword(credentials)
  return { data: null, error: error?.message ?? null }
}

export async function register(credentials: RegisterCredentials): Promise<ApiResponse<null>> {
  const { error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: { data: { nombre: credentials.nombre } },
  })
  return { data: null, error: error?.message ?? null }
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut()
}
