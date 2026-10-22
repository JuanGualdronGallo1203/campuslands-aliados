import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getAdminDatos } from '../../services/admin.service'
import { ROUTES } from '../../constants/routes'
import CampanillaNotificaciones from '../../components/ui/CampanillaNotificaciones'
import RoleSwitcher from '../../components/ui/RoleSwitcher'
import './AdminLayout.css'

const navItems = [
  {
    to: ROUTES.ADMIN_INFORMES,
    label: 'Informes',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10 9 9 9 8 9"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ADMIN_COMERCIALES,
    label: 'Comerciales',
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
    to: ROUTES.ADMIN_ALIADOS,
    label: 'Aliados',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ADMIN_LEADS,
    label: 'Leads',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ADMIN_REFERIDOS,
    label: 'Referidos',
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
    to: ROUTES.ADMIN_GRUPOS,
    label: 'Grupos',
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
    to: ROUTES.ADMIN_GREMIOS,
    label: 'Clasificaciones',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    to: ROUTES.ADMIN_MIS_DATOS,
    label: 'Mis datos',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    ),
  },
  { to: ROUTES.ADMIN_CALENDARIO, label: 'Calendario', end: false, icon: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ) },
];

export default function AdminLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [adminId, setAdminId] = useState<number | null>(null)

  useEffect(() => {
    if (!user?.id) return
    getAdminDatos(user.id).then(({ data }) => {
      if (data) setAdminId(data.id)
    })
  }, [user])

  async function handleLogout() {
    await signOut()
    navigate(ROUTES.LOGIN)
  }

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'AD'

  return (
    <div className="admin-shell">
      {/* ── Overlay mobile ── */}
      <div 
        className={`admin-overlay ${isSidebarOpen ? 'open' : ''}`} 
        onClick={() => setIsSidebarOpen(false)} 
      />

      {/* ── Aside nav ── */}
      <aside className={`admin-aside ${isSidebarOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <h2>Campuslands</h2>
          <span>Panel Administrador</span>
        </div>

        <nav className="admin-nav">
          <span className="admin-nav-section">Menú</span>
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `admin-nav-item${isActive ? ' active' : ''}`
              }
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

      {/* ── Campanita desktop ── */}
      {adminId && (
        <div className="campana-desktop" style={{ position: 'absolute', top: '18px', right: '20px', zIndex: 45 }}>
          <CampanillaNotificaciones tipo="administrador" entityId={adminId} />
        </div>
      )}

      {/* ── Contenido ── */}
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
          <span className="admin-mobile-brand">Campuslands Admin</span>
          {adminId && (
            <div style={{ marginLeft: 'auto' }}>
              <CampanillaNotificaciones tipo="administrador" entityId={adminId} />
            </div>
          )}
        </div>
        <Outlet />
      </main>
    </div>
  )
}
