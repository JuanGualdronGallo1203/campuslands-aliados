import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../constants/routes'

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate(ROUTES.LOGIN)
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
      background: '#0d0e14',
      color: '#f3f4f6',
      fontFamily: 'system-ui, sans-serif',
    }}>
      <div style={{
        background: '#1a1c25',
        borderRadius: '16px',
        padding: '48px 56px',
        textAlign: 'center',
        boxShadow: '0 24px 48px rgba(0,0,0,0.4)',
      }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
        <h2 style={{ color: '#fff', margin: '0 0 8px', fontSize: '24px' }}>
          ¡Conexión exitosa!
        </h2>
        <p style={{ color: '#9ca3af', margin: '0 0 4px', fontSize: '15px' }}>
          Supabase Auth funcionando correctamente.
        </p>
        <p style={{ color: '#6b7280', margin: '0 0 32px', fontSize: '13px' }}>
          Sesión activa: <strong style={{ color: '#818cf8' }}>{user?.email}</strong>
        </p>
        <button
          onClick={handleLogout}
          style={{
            padding: '10px 28px',
            background: 'transparent',
            border: '1px solid #374151',
            borderRadius: '8px',
            color: '#9ca3af',
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
