import { useAuth } from '../../context/AuthContext'
import { useAliados } from '../../hooks/useAliados'
import Card from '../../components/ui/Card'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

export default function Dashboard() {
  const { user } = useAuth()
  const { aliados, loading } = useAliados()

  const activos = aliados.filter(a => a.estado === 'activo').length
  const pendientes = aliados.filter(a => a.estado === 'pendiente').length

  return (
    <div className="dashboard-page">
      <h1>Bienvenido, {user?.nombre ?? user?.email}</h1>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="dashboard-stats">
          <Card title="Total Aliados">
            <p className="stat-number">{aliados.length}</p>
          </Card>
          <Card title="Activos">
            <p className="stat-number">{activos}</p>
          </Card>
          <Card title="Pendientes">
            <p className="stat-number">{pendientes}</p>
          </Card>
        </div>
      )}
    </div>
  )
}
