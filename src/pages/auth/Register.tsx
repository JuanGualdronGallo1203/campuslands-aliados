import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { registrarAliado } from '../../services/auth.service'
import { ROUTES } from '../../constants/routes'
import heroCube from '../../assets/hero.png'
import './Login.css'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ nombre: '', apellido: '', telefono: '', password: '', correo: '', segundo_nombre: '', segundo_apellido: '', documento: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await registrarAliado({
      nombre: form.nombre,
      apellido: form.apellido,
      telefono: form.telefono,
      password: form.password,
      correo: form.correo || undefined,
      segundo_nombre: form.segundo_nombre || undefined,
      segundo_apellido: form.segundo_apellido || undefined,
      documento: form.documento,
    })
    setLoading(false)
    if (error) { setError(error); return }
    navigate(ROUTES.LOGIN)
  }

  return (
    <div className="login-page">
      {/* ── Panel izquierdo ── */}
      <div className="login-hero">
        <div className="login-hero-decoration">
          <img src={heroCube} alt="" className="login-hero-cube" />
        </div>
        <div className="login-hero-text">
          <h1>Únete a nuestra red de aliados</h1>
          <p>
            Refiere candidatos, genera comisiones y
            haz crecer tu red con Campuslands.
          </p>
        </div>
      </div>

      {/* ── Panel derecho ── */}
      <div className="login-panel">
        <div className="login-card">

          {/* Tab switcher */}
          <div className="login-tabs">
            <Link to={ROUTES.LOGIN} className="login-tab" style={{ textDecoration: 'none', textAlign: 'center' }}>
              Iniciar sesión
            </Link>
            <button className="login-tab active" type="button">
              Registrarse
            </button>
          </div>

          <h2>Crear cuenta</h2>
          <p className="login-subtitle">Completa tus datos para comenzar.</p>

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="login-field">
                <label htmlFor="nombre">Primer nombre *</label>
                <div className="input-wrap">
                  <input id="nombre" name="nombre" type="text" placeholder="Juan" value={form.nombre} onChange={handleChange} required autoComplete="given-name" />
                </div>
              </div>
              <div className="login-field">
                <label htmlFor="segundo_nombre">Segundo nombre</label>
                <div className="input-wrap">
                  <input id="segundo_nombre" name="segundo_nombre" type="text" placeholder="(Opcional)" value={form.segundo_nombre} onChange={handleChange} autoComplete="off" />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="login-field">
                <label htmlFor="apellido">Primer apellido *</label>
                <div className="input-wrap">
                  <input id="apellido" name="apellido" type="text" placeholder="Pérez" value={form.apellido} onChange={handleChange} required autoComplete="family-name" />
                </div>
              </div>
              <div className="login-field">
                <label htmlFor="segundo_apellido">Segundo apellido</label>
                <div className="input-wrap">
                  <input id="segundo_apellido" name="segundo_apellido" type="text" placeholder="(Opcional)" value={form.segundo_apellido} onChange={handleChange} autoComplete="off" />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="login-field">
                <label htmlFor="documento">Documento de identidad *</label>
                <div className="input-wrap">
                  <input id="documento" name="documento" type="text" placeholder="Ej: 1234567890" value={form.documento} onChange={handleChange} required autoComplete="off" />
                </div>
              </div>
              <div className="login-field">
                <label htmlFor="telefono">Teléfono *</label>
                <div className="input-wrap">
                  <input id="telefono" name="telefono" type="tel" placeholder="Ej: 3001234567" value={form.telefono} onChange={handleChange} required autoComplete="tel" />
                </div>
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="correo">Correo electrónico</label>
              <div className="input-wrap">
                <input id="correo" name="correo" type="email" placeholder="tu@email.com (opcional)" value={form.correo} onChange={handleChange} autoComplete="email" />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="password">Contraseña *</label>
              <div className="input-wrap">
                <input id="password" name="password" type="password" placeholder="••••••••" value={form.password} onChange={handleChange} required autoComplete="new-password" />
              </div>
            </div>

            {error && <p className="login-error">{error}</p>}

            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </form>

          <p className="login-card-footer">
            ¿Ya tienes cuenta? <Link to={ROUTES.LOGIN}>Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
