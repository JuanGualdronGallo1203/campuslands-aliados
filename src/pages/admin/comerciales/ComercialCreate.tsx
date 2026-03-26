import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { crearComercial } from '../../../services/comerciales.service'
import { ROUTES } from '../../../constants/routes'

const initialForm = { nombre: '', apellido: '', correo: '', telefono: '', password: '' }

export default function ComercialCreate() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user?.id) return
    setLoading(true)
    setError(null)
    const { error } = await crearComercial(form, user.id)
    setLoading(false)
    if (error) { setError(error); return }
    navigate(ROUTES.ADMIN_COMERCIALES)
  }

  const fields: { name: keyof typeof initialForm; label: string; type: string; placeholder: string }[] = [
    { name: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Juan' },
    { name: 'apellido', label: 'Apellido', type: 'text', placeholder: 'Pérez' },
    { name: 'correo', label: 'Correo', type: 'email', placeholder: 'juan@email.com' },
    { name: 'telefono', label: 'Teléfono', type: 'text', placeholder: '3001234567' },
    { name: 'password', label: 'Contraseña inicial', type: 'password', placeholder: '••••••••' },
  ]

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Nuevo comercial</h1>
          <p>Crea una cuenta para un nuevo miembro del equipo</p>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ maxWidth: '480px' }}>
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', fontSize: '14px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {fields.map(f => (
              <div key={f.name}>
                <label style={{ display: 'block', fontSize: '13px', color: '#d1d5db', marginBottom: '6px', fontWeight: 500 }}>
                  {f.label}
                </label>
                <input
                  name={f.name}
                  type={f.type}
                  placeholder={f.placeholder}
                  value={form[f.name]}
                  onChange={handleChange}
                  required
                  style={{
                    width: '100%',
                    background: '#1a1c25',
                    border: '1px solid #2e3040',
                    borderRadius: '8px',
                    padding: '11px 14px',
                    fontSize: '14px',
                    color: '#f3f4f6',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            ))}

            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button
                type="button"
                onClick={() => navigate(ROUTES.ADMIN_COMERCIALES)}
                style={{ flex: 1, padding: '11px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
              >
                {loading ? 'Creando...' : 'Crear comercial'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
