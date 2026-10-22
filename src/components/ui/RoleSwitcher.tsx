import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../constants/routes'
import type { Rol } from '../../services/auth.service'
import './RoleSwitcher.css'

interface RoleConfig {
  label: string
  route: string
  icon: React.ReactNode
}

const ROLES_CONFIG: Record<NonNullable<Rol>, RoleConfig> = {
  administrador: {
    label: 'Administrador',
    route: ROUTES.ADMIN,
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>
    ),
  },
  comercial: {
    label: 'Comercial',
    route: ROUTES.COMERCIAL_HOME,
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
      </svg>
    ),
  },
  aliado: {
    label: 'Aliado',
    route: ROUTES.ALIADO_HOME,
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
  },
}

interface RoleSwitcherProps {
  onRoleSwitched?: () => void
}

export default function RoleSwitcher({ onRoleSwitched }: RoleSwitcherProps) {
  const { user, cambiarRol } = useAuth()
  const navigate = useNavigate()

  if (!user?.roles || user.roles.length <= 1) {
    return null
  }

  function handleSwitch(rol: NonNullable<Rol>) {
    if (rol === user?.rol) return
    cambiarRol(rol)
    onRoleSwitched?.()
    navigate(ROLES_CONFIG[rol].route)
  }

  return (
    <div className="role-switcher-container">
      <div className="role-switcher-header">
        <span className="role-switcher-title">Cambiar perfil</span>
        <span className="role-switcher-badge">{user.roles.length} roles</span>
      </div>

      <div className="role-switcher-options">
        {user.roles.map(r => {
          const config = ROLES_CONFIG[r]
          if (!config) return null
          const isActive = user.rol === r

          return (
            <button
              key={r}
              type="button"
              className={`role-switcher-btn${isActive ? ' active' : ''}`}
              onClick={() => handleSwitch(r)}
              title={isActive ? `Perfil activo: ${config.label}` : `Cambiar al perfil de ${config.label}`}
            >
              <span className="role-switcher-icon">{config.icon}</span>
              <span className="role-switcher-label">{config.label}</span>
              {isActive ? (
                <span className="role-switcher-status-dot" title="Activo" />
              ) : (
                <span className="role-switcher-switch-hint">Ir ➔</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
