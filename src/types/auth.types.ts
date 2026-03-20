export interface User {
  id: string
  email: string
  nombre?: string
  rol: 'admin' | 'usuario'
}

export interface AuthState {
  user: User | null
  loading: boolean
  error: string | null
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials extends LoginCredentials {
  nombre: string
}
