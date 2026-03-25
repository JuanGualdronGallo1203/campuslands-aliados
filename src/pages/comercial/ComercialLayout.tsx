import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../constants/routes'
import '../aliado/AliadoLayout.css'

const navItems = [
  {
    to: ROUTES.COMERCIAL_LEADS,
    label: 'Leads',
    end: false,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
    ),
  },
]

export default function ComercialLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  async function handleLogout() {
    await signOut()
    navigate(ROUTES.LOGIN)
  }

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'CO'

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
          <span>Portal Comercial</span>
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
          <button className="admin-logout-btn" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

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
          <span className="admin-mobile-brand">Portal Comercial</span>
        </div>
        <Outlet />
      </main>
    </div>
  )
}
