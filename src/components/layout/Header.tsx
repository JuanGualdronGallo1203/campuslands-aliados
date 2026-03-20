import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../constants/routes'

export default function Header() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate(ROUTES.LOGIN)
  }

  return (
    <header className="header">
      <div className="header-brand">
        <Link to={ROUTES.HOME}>Campuslands Aliados</Link>
      </div>
      <nav className="header-nav">
        {user ? (
          <>
            <Link to={ROUTES.DASHBOARD}>Dashboard</Link>
            <Link to={ROUTES.ALIADOS}>Aliados</Link>
            <button onClick={handleSignOut}>Cerrar sesión</button>
          </>
        ) : (
          <Link to={ROUTES.LOGIN}>Iniciar sesión</Link>
        )}
      </nav>
    </header>
  )
}
