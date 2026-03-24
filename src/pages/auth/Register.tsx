import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { registrarAliado } from '../../services/auth.service'
import { ROUTES } from '../../constants/routes'
import heroCube from '../../assets/hero.png'
import './Login.css'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ nombre: '', apellido: '', correo: '', password: '' })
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
    const { error } = await registrarAliado(form)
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
            {[
              { name: 'nombre',   label: 'Nombre',              type: 'text',     placeholder: 'Juan' },
              { name: 'apellido', label: 'Apellido',            type: 'text',     placeholder: 'Pérez' },
              { name: 'correo',   label: 'Correo electrónico',  type: 'email',    placeholder: 'tu@email.com' },
              { name: 'password', label: 'Contraseña',          type: 'password', placeholder: '••••••••' },
            ].map(f => (
              <div className="login-field" key={f.name}>
                <label htmlFor={f.name}>{f.label}</label>
                <div className="input-wrap">
                  <input
                    id={f.name}
                    name={f.name}
                    type={f.type}
                    placeholder={f.placeholder}
                    value={form[f.name as keyof typeof form]}
                    onChange={handleChange}
                    required
                    autoComplete={f.name}
                  />
                </div>
              </div>
            ))}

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
