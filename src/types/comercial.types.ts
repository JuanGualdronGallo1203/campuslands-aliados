export interface Comercial {
  id: number
  nombre: string
  apellido?: string
  telefono?: number
  correo?: string
  creado_por?: number
  auth_user_id?: string
  activo: boolean
  solo_asignacion_manual?: boolean
}

export interface ComercialFormData {
  nombre: string
  apellido: string
  correo: string
  telefono: string
  password: string
}

export interface ComercialEditData {
  nombre: string
  apellido: string
  correo: string
  telefono: string
}

export interface Lead {
  id: number
  fecha_creacion: string
  referido: {
    id: number
    nombre: string
    apellido?: string
    interes?: string
    trazabilidad?: string
    jornada_interes?: string
    contactado?: boolean
  }
  comercial?: {
    id: number
    nombre: string
    apellido?: string
  }
}
