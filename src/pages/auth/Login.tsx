import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { determinarRol } from '../../services/auth.service'
import { ROUTES } from '../../constants/routes'
import heroCube from '../../assets/hero.png'
import './Login.css'

export default function Login() {
  const { signIn, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // Paso 1: autenticar — signIn devuelve el userId directamente para no leer estado stale
    const { error: authError, userId } = await signIn(form.email, form.password)
    if (authError || !userId) {
      setError(authError ?? 'No se pudo obtener la sesión.')
      return
    }

    // Paso 2: consultar en qué tabla de roles existe este usuario
    const rol = await determinarRol(userId)

    // Paso 3: redirigir según el rol encontrado
    if (rol === 'administrador') {
      navigate(ROUTES.ADMIN)
    } else if (rol === 'aliado') {
      navigate(ROUTES.ALIADO_DASHBOARD)
    } else if (rol === 'comercial') {
      navigate(ROUTES.COMERCIAL_LEADS_CONTACTADOS)
    } else {
      setError('Tu cuenta no tiene un rol asignado. Contacta al administrador.')
    }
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
            {/* Email */}
            <div className="login-field">
              <label htmlFor="email">Email</label>
              <div className="input-wrap">
                <input
                  id="email"
                  type="email"
                  placeholder="tu@email.com"
                  value={form.email}
                  onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                  autoComplete="email"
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
              <a href="#" className="login-forgot">¿Olvidaste tu contraseña?</a>
            </div>

            {/* Error */}
            {error && <p className="login-error">{error}</p>}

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
