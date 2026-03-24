export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

export * from './aliado.types'
export * from './auth.types'
export * from './comercial.types'
