import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getAliadoById } from '../../services/aliados.service'
import { ROUTES } from '../../constants/routes'
import { formatDate } from '../../utils'
import type { Aliado } from '../../types'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

export default function AliadoDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [aliado, setAliado] = useState<Aliado | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    getAliadoById(id).then(({ data, error }) => {
      if (error) setError(error)
      else setAliado(data)
      setLoading(false)
    })
  }, [id])

  if (loading) return <LoadingSpinner />
  if (error) return <p className="error-msg">{error}</p>
  if (!aliado) return <p>Aliado no encontrado.</p>

  return (
    <div className="aliado-detail-page">
      <Button variant="secondary" onClick={() => navigate(ROUTES.ALIADOS)}>
        Volver
      </Button>

      <Card title={aliado.nombre}>
        <p><strong>Empresa:</strong> {aliado.empresa}</p>
        <p><strong>Email:</strong> {aliado.email}</p>
        {aliado.telefono && <p><strong>Teléfono:</strong> {aliado.telefono}</p>}
        <p><strong>Sector:</strong> {aliado.sector}</p>
        <p><strong>Estado:</strong> <span className={`badge badge-${aliado.estado}`}>{aliado.estado}</span></p>
        <p><strong>Registrado:</strong> {formatDate(aliado.created_at)}</p>
      </Card>
    </div>
  )
}
