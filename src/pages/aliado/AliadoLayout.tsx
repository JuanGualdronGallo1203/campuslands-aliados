import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getAliadoPerfil } from '../../services/aliado.service'
import { ROUTES } from '../../constants/routes'
import CampanillaNotificaciones from '../../components/ui/CampanillaNotificaciones'
import RoleSwitcher from '../../components/ui/RoleSwitcher'
import './AliadoLayout.css'

const navItems = [
  {
    to: ROUTES.ALIADO_DASHBOARD,
    label: 'Dashboard',
    end: true,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
        <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ALIADO_REFERIDOS,
    label: 'Mis referidos',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ALIADO_DATOS_BANCARIOS,
    label: 'Datos bancarios',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
        <line x1="1" y1="10" x2="23" y2="10"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ALIADO_MIS_DATOS,
    label: 'Mis datos',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ALIADO_GRUPO,
    label: 'Grupo',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 00-3-3.87"/>
        <path d="M16 3.13a4 4 0 010 7.75"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ALIADO_RANKING,
    label: 'Ranking',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>
    ),
  },
]

export default function AliadoLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [sinGremio, setSinGremio] = useState(false)
  const [cuentaInactiva, setCuentaInactiva] = useState(false)
  const [aliadoId, setAliadoId] = useState<number | null>(null)

  useEffect(() => {
    if (!user?.id) return
    getAliadoPerfil(user.id).then(({ data }) => {
      if (data) {
        if (data.estado_aliado === false) {
          setCuentaInactiva(true)
          return
        }
        if (!data.gremio_id) setSinGremio(true)
        setAliadoId(data.id)
      }
    })
  }, [user])

  async function handleLogout() {
    await signOut()
    navigate(ROUTES.LOGIN)
  }

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'AL'

  return (
    <div className="admin-shell">
      {/* ── Overlay mobile ── */}
      <div 
        className={`admin-overlay ${isSidebarOpen ? 'open' : ''}`} 
        onClick={() => setIsSidebarOpen(false)} 
      />

      <aside className={`admin-aside ${isSidebarOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <h2>Campuslands</h2>
          <span>Portal Aliado</span>
        </div>

        <nav className="admin-nav">
          <span className="admin-nav-section">Menú</span>
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
              onClick={() => setIsSidebarOpen(false)}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-aside-footer">
          <div className="admin-user-info">
            <div className="admin-avatar">{initials}</div>
            <span className="admin-user-email">{user?.email}</span>
          </div>
          <RoleSwitcher onRoleSwitched={() => setIsSidebarOpen(false)} />
          <button className="admin-logout-btn" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Campanita desktop (absoluta al top de la página) ── */}
      {aliadoId && (
        <div className="campana-desktop" style={{ position: 'absolute', top: '32px', right: '20px', zIndex: 45 }}>
          <CampanillaNotificaciones tipo="aliado" entityId={aliadoId} />
        </div>
      )}

      <main className="admin-main">
        <div className="admin-mobile-header">
          <button
            className="admin-mobile-menu-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <span className="admin-mobile-brand">Portal Aliado</span>
          {aliadoId && (
            <div style={{ marginLeft: 'auto' }}>
              <CampanillaNotificaciones tipo="aliado" entityId={aliadoId} />
            </div>
          )}
        </div>
        <Outlet />
      </main>

      {/* ── Modal bloqueo cuenta inactiva ── */}
      {cuentaInactiva && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '24px' }}>
          <div style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '16px', padding: '40px 32px', maxWidth: '420px', width: '100%', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', background: 'rgba(239,68,68,0.15)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <h2 style={{ color: '#f3f4f6', fontSize: '20px', fontWeight: 700, margin: '0 0 12px' }}>Cuenta inactiva</h2>
            <p style={{ color: '#9ca3af', fontSize: '15px', lineHeight: 1.6, margin: '0 0 24px' }}>
              Tu cuenta aún no ha sido activada por el administrador. Por favor espera a que tu cuenta sea aprobada para acceder a la plataforma.
            </p>
            <button
              onClick={handleLogout}
              style={{ padding: '11px 24px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      )}

      {/* ── Modal bloqueo sin gremio ── */}
      {sinGremio && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '24px' }}>
          <div style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '16px', padding: '40px 32px', maxWidth: '420px', width: '100%', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', background: 'rgba(251,191,36,0.15)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <h2 style={{ color: '#f3f4f6', fontSize: '20px', fontWeight: 700, margin: '0 0 12px' }}>Cuenta pendiente de activación</h2>
            <p style={{ color: '#9ca3af', fontSize: '15px', lineHeight: 1.6, margin: '0 0 24px' }}>
              Tu cuenta aún no tiene una clasificación asignada. Por favor espera a que el administrador te asigne una clasificación para poder operar en la plataforma.
            </p>
            <button
              onClick={handleLogout}
              style={{ padding: '11px 24px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
