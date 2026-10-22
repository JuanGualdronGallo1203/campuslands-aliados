import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getComercialDatos } from '../../services/comercial.service'
import { ROUTES } from '../../constants/routes'
import CampanillaNotificaciones from '../../components/ui/CampanillaNotificaciones'
import RoleSwitcher from '../../components/ui/RoleSwitcher'
import { useVisitasNotificaciones } from '../../hooks/useVisitasNotificaciones'
import '../aliado/AliadoLayout.css'

export default function ComercialLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const enLeads = location.pathname.startsWith('/comercial/leads')
  const [showLeadsMenu, setShowLeadsMenu] = useState(enLeads)
  const [comercialId, setComercialId] = useState<number | null>(null)

  useEffect(() => {
    if (!user?.id) return
    getComercialDatos(user.id).then(({ data }) => {
      if (data) setComercialId(data.id)
    })
  }, [user])

  // Activar notificaciones de visitas
  useVisitasNotificaciones(comercialId)

  async function handleLogout() {
    await signOut()
    navigate(ROUTES.LOGIN)
  }

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'CO'

  return (
    <div className="admin-shell">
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

          {/* ── Leads (toggle desplegable) ── */}
          <button
            onClick={() => setShowLeadsMenu(v => !v)}
            className={`admin-nav-item${enLeads ? ' active' : ''}`}
            style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
            Leads
            <svg
              width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              style={{ marginLeft: 'auto', transform: showLeadsMenu ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
            >
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>

          {showLeadsMenu && (
            <div style={{ paddingLeft: '12px' }}>
              <NavLink
                to={ROUTES.COMERCIAL_LEADS_CONTACTADOS}
                className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
                onClick={() => setIsSidebarOpen(false)}
                style={{ fontSize: '13px' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                Contactados
              </NavLink>
              <NavLink
                to={ROUTES.COMERCIAL_LEADS_NO_CONTACTADOS}
                className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
                onClick={() => setIsSidebarOpen(false)}
                style={{ fontSize: '13px' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="15" y1="9" x2="9" y2="15"/>
                  <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                No contactados
              </NavLink>
            </div>
          )}

          {/* ── Seguimiento ── */}
          <NavLink
            to={ROUTES.COMERCIAL_SEGUIMIENTO}
            className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
            onClick={() => setIsSidebarOpen(false)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
              <polyline points="17 6 23 6 23 12"/>
            </svg>
            Seguimiento
          </NavLink>

          {/* ── Mis datos ── */}
          <NavLink
            to={ROUTES.COMERCIAL_MIS_DATOS}
            className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
            onClick={() => setIsSidebarOpen(false)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            Mis datos
          </NavLink>

          {/* ── Calendario ── */}
          <NavLink
            to={ROUTES.COMERCIAL_CALENDARIO}
            className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
            onClick={() => setIsSidebarOpen(false)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            Calendario
          </NavLink>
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
      {comercialId && (
        <div className="campana-desktop" style={{ position: 'absolute', top: '18px', right: '20px', zIndex: 45 }}>
          <CampanillaNotificaciones tipo="comercial" entityId={comercialId} />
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
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <span className="admin-mobile-brand">Portal Comercial</span>
          {comercialId && (
            <div style={{ marginLeft: 'auto' }}>
              <CampanillaNotificaciones tipo="comercial" entityId={comercialId} />
            </div>
          )}
        </div>
        <Outlet />
      </main>
    </div>
  )
}
