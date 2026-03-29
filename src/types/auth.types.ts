export interface User {
  id: string
  email: string
  nombre?: string
  rol: 'administrador' | 'aliado' | 'comercial' | 'usuario'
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
  correo: string
  password: string
  nombre: string
  apellido: string
  telefono?: string
  segundo_nombre?: string
  segundo_apellido?: string
  documento?: string
}
