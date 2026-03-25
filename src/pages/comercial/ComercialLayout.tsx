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

  async function handleLogout() {
    await signOut()
    navigate(ROUTES.LOGIN)
  }

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'CO'

  return (
    <div className="admin-shell">
      <aside className="admin-aside">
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
        <Outlet />
      </main>
    </div>
  )
}
