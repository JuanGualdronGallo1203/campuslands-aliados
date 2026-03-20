import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ROUTES } from '../../constants/routes'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'

export default function Login() {
  const { signIn, loading, error } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await signIn(form.email, form.password)
    if (!error) navigate(ROUTES.DASHBOARD)
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>Iniciar sesión</h2>
        <form onSubmit={handleSubmit}>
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
          <Button type="submit" loading={loading}>Ingresar</Button>
        </form>
        <p>
          ¿No tienes cuenta? <Link to={ROUTES.REGISTER}>Regístrate</Link>
        </p>
      </div>
    </div>
  )
}
