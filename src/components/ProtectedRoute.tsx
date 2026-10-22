import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { Rol } from '../services/auth.service'
import { ROUTES } from '../constants/routes'

interface Props {
  rol: NonNullable<Rol>
}

export default function ProtectedRoute({ rol }: Props) {
  const { user, loading, cambiarRol } = useAuth()

  // Sincronizar automáticamente el rol activo si el usuario navega a una ruta de otro de sus roles permitidos
  useEffect(() => {
    if (user && user.rol !== rol && user.roles?.includes(rol)) {
      cambiarRol(rol)
    }
  }, [user, rol, cambiarRol])

  // Mientras se restaura la sesión, mostrar pantalla de carga
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#0d0e14',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '36px', height: '36px', border: '3px solid #2e3040',
            borderTopColor: '#6366f1', borderRadius: '50%',
            animation: 'spin 0.8s linear infinite', margin: '0 auto 16px',
          }} />
          <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>Verificando sesión...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  // Sin sesión → al login
  if (!user) return <Navigate to={ROUTES.LOGIN} replace />

  // Si no tiene el rol activo ni lo tiene disponible entre sus roles permitidos → al login
  if (user.rol !== rol && !user.roles?.includes(rol)) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }

  return <Outlet />
}

