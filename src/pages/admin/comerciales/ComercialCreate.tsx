import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { crearComercial } from '../../../services/comerciales.service'
import { ROUTES } from '../../../constants/routes'

const initialForm = { nombre: '', apellido: '', correo: '', telefono: '', password: '' }

export default function ComercialCreate() {
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [focusedField, setFocusedField] = useState<string | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await crearComercial(form)
    setLoading(false)
    if (error) { setError(error); return }
    navigate(ROUTES.ADMIN_COMERCIALES)
  }

  const fields: { name: keyof typeof initialForm; label: string; type: string; placeholder: string; icon: string }[] = [
    { name: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Ej. Juan', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
    { name: 'apellido', label: 'Apellido', type: 'text', placeholder: 'Ej. Pérez', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
    { name: 'correo', label: 'Correo Electrónico', type: 'email', placeholder: 'juan@email.com', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
    { name: 'telefono', label: 'Teléfono', type: 'text', placeholder: 'Ej. 3001234567', icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z' },
    { name: 'password', label: 'Contraseña Inicial', type: 'password', placeholder: '••••••••', icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <div className="admin-topbar">
        <div>
          <h1>Nuevo comercial</h1>
          <p>Crea una cuenta para un nuevo miembro del equipo</p>
        </div>
        <button 
          onClick={() => navigate(ROUTES.ADMIN_COMERCIALES)}
          style={{ 
            background: 'rgba(255,255,255,0.05)', 
            border: '1px solid rgba(255,255,255,0.1)', 
            padding: '8px 16px', 
            borderRadius: '8px', 
            color: '#d1d5db', 
            fontSize: '13px', 
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Volver a comerciales
        </button>
      </div>

      <div className="admin-content" style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '40px', paddingBottom: '40px' }}>
        <div style={{ 
          width: '100%', 
          maxWidth: '520px', 
          background: '#13141c', 
          border: '1px solid #1e2030', 
          borderRadius: '16px', 
          padding: '40px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Decorative glow effect */}
          <div style={{ position: 'absolute', top: '-100px', left: '50%', transform: 'translateX(-50%)', width: '250px', height: '100px', background: 'rgba(99, 102, 241, 0.4)', filter: 'blur(60px)', borderRadius: '50%', pointerEvents: 'none' }}></div>

          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{ width: '48px', height: '48px', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg width="24" height="24" fill="none" stroke="#818cf8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', margin: '0 0 8px 0', letterSpacing: '-0.3px' }}>Datos del Comercial</h2>
            <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>Completa la información para registrar la cuenta</p>
          </div>

          {error && (
             <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5', borderRadius: '10px', padding: '12px 16px', marginBottom: '24px', fontSize: '14px' }}>
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {fields.map(f => {
              const isFocused = focusedField === f.name;
              return (
                <div key={f.name} style={{ position: 'relative' }}>
                  <label style={{ display: 'block', fontSize: '13px', color: isFocused ? '#818cf8' : '#9ca3af', marginBottom: '8px', fontWeight: 500, transition: 'color 0.2s' }}>
                    {f.label}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: isFocused ? '#818cf8' : '#4b5563', transition: 'color 0.2s', display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                       <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={f.icon} />
                       </svg>
                    </div>
                    <input
                      name={f.name}
                      type={f.type}
                      placeholder={f.placeholder}
                      value={form[f.name]}
                      onChange={handleChange}
                      onFocus={() => setFocusedField(f.name)}
                      onBlur={() => setFocusedField(null)}
                      required
                      style={{
                        width: '100%',
                        background: '#1a1c25',
                        border: `1px solid ${isFocused ? '#6366f1' : '#2e3040'}`,
                        borderRadius: '10px',
                        padding: '12px 14px 12px 42px',
                        fontSize: '14px',
                        color: '#f3f4f6',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'all 0.2s',
                        boxShadow: isFocused ? '0 0 0 3px rgba(99, 102, 241, 0.1)' : 'none'
                      }}
                    />
                  </div>
                </div>
              )
            })}

            <div style={{ display: 'flex', gap: '14px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => navigate(ROUTES.ADMIN_COMERCIALES)}
                style={{ flex: 1, padding: '12px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '10px', color: '#9ca3af', fontSize: '14px', fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseOver={(e) => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = '#4b5563'; }}
                onMouseOut={(e) => { e.currentTarget.style.color = '#9ca3af'; e.currentTarget.style.borderColor = '#2e3040'; }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1, transition: 'all 0.2s', boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)' }}
                onMouseOver={(e) => !loading && (e.currentTarget.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.4)')}
                onMouseOut={(e) => !loading && (e.currentTarget.style.boxShadow = '0 4px 14px rgba(99, 102, 241, 0.3)')}
              >
                {loading ? 'Creando...' : 'Crear Comercial'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
