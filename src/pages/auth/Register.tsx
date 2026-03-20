import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register } from '../../services/auth.service'
import { ROUTES } from '../../constants/routes'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ nombre: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await register(form)
    setLoading(false)
    if (error) { setError(error); return }
    navigate(ROUTES.LOGIN)
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Crear cuenta</h2>
        <form onSubmit={handleSubmit}>
          <Input
            id="nombre"
            label="Nombre completo"
            value={form.nombre}
            onChange={e => setForm(prev => ({ ...prev, nombre: e.target.value }))}
            required
          />
          <Input
            id="email"
            label="Correo electrónico"
            type="email"
            value={form.email}
            onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
            required
          />
          <Input
            id="password"
            label="Contraseña"
            type="password"
            value={form.password}
            onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
            required
          />
          {error && <p className="error-msg">{error}</p>}
          <Button type="submit" loading={loading}>Registrarse</Button>
        </form>
        <p>
          ¿Ya tienes cuenta? <Link to={ROUTES.LOGIN}>Inicia sesión</Link>
        </p>
      </div>
    </div>
  )
}
