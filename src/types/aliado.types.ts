export interface Aliado {
  id: string
  nombre: string
  empresa: string
  email: string
  telefono?: string
  sector: string
  estado: 'activo' | 'inactivo' | 'pendiente'
  created_at: string
  updated_at: string
}

export interface AliadoFormData {
  nombre: string
  empresa: string
  email: string
  telefono?: string
  sector: string
}
