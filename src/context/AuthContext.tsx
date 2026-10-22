import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { obtenerRoles } from '../services/auth.service'
import type { Rol } from '../services/auth.service'
import type { AuthState } from '../types'

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error: string | null; userId: string | null }>
  signOut: () => Promise<void>
  cambiarRol: (nuevoRol: NonNullable<Rol>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  })

  // Ref para saber qué usuario ya está cargado sin depender del estado de React
  const loadedUserIdRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'TOKEN_REFRESHED') return
      if (event === 'SIGNED_IN' && session?.user.id === loadedUserIdRef.current) return

      // El callback debe ser síncrono para no bloquear el lock interno de Supabase.
      // Diferimos el trabajo async al siguiente tick para evitar deadlocks.
      setTimeout(async () => {
        if (!active) return

        setState(prev => ({ ...prev, loading: true }))

        try {
          if (session?.user) {
            const roles = await obtenerRoles(session.user.id)
            if (!active) return

            // Preferencia de rol persistida en localStorage
            const storedRole = (
              localStorage.getItem(`campuslands_role_${session.user.id}`) ||
              localStorage.getItem('campuslands_active_role')
            ) as NonNullable<Rol> | null

            const rolActivo = (storedRole && roles.includes(storedRole))
              ? storedRole
              : (roles[0] ?? 'usuario')

            loadedUserIdRef.current = session.user.id
            setState({
              user: {
                id: session.user.id,
                email: session.user.email!,
                rol: rolActivo,
                roles,
              },
              loading: false,
              error: null,
            })
          } else {
            loadedUserIdRef.current = null
            setState({ user: null, loading: false, error: null })
          }
        } catch {
          if (!active) return
          loadedUserIdRef.current = null
          setState({ user: null, loading: false, error: null })
          supabase.auth.signOut()
        }
      }, 0)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function signIn(email: string, password: string): Promise<{ error: string | null; userId: string | null }> {
    setState(prev => ({ ...prev, error: null }))
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setState(prev => ({ ...prev, loading: false, error: error.message }))
    }
    return { error: error?.message ?? null, userId: data.user?.id ?? null }
  }

  function cambiarRol(nuevoRol: NonNullable<Rol>) {
    setState(prev => {
      if (!prev.user) return prev
      if (!prev.user.roles?.includes(nuevoRol)) return prev

      localStorage.setItem(`campuslands_role_${prev.user.id}`, nuevoRol)
      localStorage.setItem('campuslands_active_role', nuevoRol)

      return {
        ...prev,
        user: {
          ...prev.user,
          rol: nuevoRol,
        },
      }
    })
  }

  async function signOut() {
    localStorage.removeItem('campuslands_active_role')
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut, cambiarRol }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
