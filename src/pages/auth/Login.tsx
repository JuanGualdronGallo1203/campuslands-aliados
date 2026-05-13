import { useEffect, useState, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { resolveLoginEmail, getTelefonoPorCorreo, getCorreoPorTelefono, telefonoToEmail } from '../../services/auth.service'
import { ROUTES } from '../../constants/routes'
import heroCube from '../../assets/hero.png'
import './Login.css'

export default function Login() {
  const { user, signIn, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const noAccessError = useMemo(() => {
    if (!loading && user && !['administrador', 'aliado', 'comercial'].includes(user.rol)) {
      return 'Cuenta sin acceso configurado. Contacta al administrador.'
    }
    return null
  }, [user, loading])

  // Redirect once AuthContext has fully resolved the user + role
  useEffect(() => {
    if (!user || loading) return
    if (user.rol === 'administrador') navigate(ROUTES.ADMIN, { replace: true })
    else if (user.rol === 'aliado') navigate(ROUTES.ALIADO_DASHBOARD, { replace: true })
    else if (user.rol === 'comercial') navigate(ROUTES.COMERCIAL_LEADS_CONTACTADOS, { replace: true })
  }, [user, loading, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const isEmail = form.identifier.includes('@')
    const loginEmail = resolveLoginEmail(form.identifier)

    let { error: authError } = await signIn(loginEmail, form.password)

    // Fallback A: entró con correo real y falló → busca si ese correo
    // pertenece a un aliado cuyo auth email sigue siendo su teléfono
    if (authError && isEmail) {
      const telefono = await getTelefonoPorCorreo(form.identifier)
      if (telefono) {
        const retry = await signIn(telefonoToEmail(telefono), form.password)
        authError = retry.error
      }
    }

    // Fallback B: entró con teléfono y falló → el aliado pudo haber
    // actualizado su auth email a su correo real
    if (authError && !isEmail) {
      const correo = await getCorreoPorTelefono(form.identifier)
      if (correo) {
        const retry = await signIn(correo, form.password)
        authError = retry.error
      }
    }

    if (authError) {
      setError('Credenciales incorrectas. Verifica tu teléfono/correo y contraseña.')
      return
    }
    // Navigation is handled by the useEffect above once AuthContext updates
  }

  return (
    <div className="login-page">
      {/* ── Panel izquierdo: decorativo ── */}
      <div className="login-hero">
        <div className="login-hero-decoration">
          <img src={heroCube} alt="" className="login-hero-cube" />
        </div>
        <div className="login-hero-text">
          <h1>Bienvenido al futuro financiero</h1>
          <p>
            Conéctate, gestiona y haz crecer tu red profesional
            con nuestra plataforma segura y avanzada.
          </p>
        </div>
      </div>

      {/* ── Panel derecho: formulario ── */}
      <div className="login-panel">
        <div className="login-card">

          {/* Tab switcher */}
          <div className="login-tabs">
            <button className="login-tab active" type="button">
              Iniciar sesión
            </button>
            <Link to={ROUTES.REGISTER} className="login-tab" style={{ textDecoration: 'none', textAlign: 'center' }}>
              Registrarse
            </Link>
          </div>

          <h2>Bienvenido</h2>
          <p className="login-subtitle">Ingresa tus datos para continuar.</p>

          <form onSubmit={handleSubmit}>
            {/* Teléfono o correo */}
            <div className="login-field">
              <label htmlFor="identifier">Teléfono o correo</label>
              <div className="input-wrap">
                <input
                  id="identifier"
                  type="text"
                  placeholder="3001234567 o tu@email.com"
                  value={form.identifier}
                  onChange={e => setForm(prev => ({ ...prev, identifier: e.target.value }))}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Contraseña */}
            <div className="login-field">
              <label htmlFor="password">Contraseña</label>
              <div className="input-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="has-icon"
                  value={form.password}
                  onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
                      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {(error || noAccessError) && <p className="login-error">{error || noAccessError}</p>}

            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="login-card-footer">
            ¿Nuevo aquí? <Link to={ROUTES.REGISTER}>Crea una cuenta</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
