import { useEffect, useState } from 'react'
import { getAliados } from '../services/aliados.service'
import type { Aliado } from '../types'

export function useAliados() {
  const [aliados, setAliados] = useState<Aliado[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getAliados().then(({ data, error }) => {
      if (error) setError(error)
      else setAliados(data ?? [])
      setLoading(false)
    })
  }, [])

  return { aliados, loading, error }
}
