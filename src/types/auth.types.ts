export interface User {
  id: string
  email: string
  nombre?: string
  rol: 'administrador' | 'aliado' | 'comercial' | 'usuario'
  roles?: ('administrador' | 'aliado' | 'comercial')[]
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

// Datos del formulario de registro para el rol Aliado
export interface AliadoRegisterCredentials {
  telefono: string
  password: string
  nombre: string
  apellido: string
  correo?: string
  segundo_nombre?: string
  segundo_apellido?: string
  documento?: string
}
