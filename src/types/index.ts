export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

export * from './auth.types'
export * from './comercial.types'
