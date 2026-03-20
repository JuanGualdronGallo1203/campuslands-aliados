import { Link } from 'react-router-dom'
import { useAliados } from '../../hooks/useAliados'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

export default function AliadosList() {
  const { aliados, loading, error } = useAliados()

  if (loading) return <LoadingSpinner />
  if (error) return <p className="error-msg">{error}</p>

  return (
    <div className="aliados-page">
      <div className="page-header">
        <h1>Aliados</h1>
        <Button>Nuevo aliado</Button>
      </div>

      {aliados.length === 0 ? (
        <p>No hay aliados registrados.</p>
      ) : (
        <div className="aliados-grid">
          {aliados.map(aliado => (
            <Card key={aliado.id} title={aliado.nombre}>
              <p>{aliado.empresa}</p>
              <p>{aliado.sector}</p>
              <span className={`badge badge-${aliado.estado}`}>{aliado.estado}</span>
              <Link to={`/aliados/${aliado.id}`}>Ver detalle</Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
