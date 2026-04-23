import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { supabase } from '../../../lib/supabase'
import {
  getComercialDatos,
  updateComercialDatos,
  type ComercialDatos,
} from '../../../services/comercial.service'

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#111218',
  border: '1px solid #2e3040',
  borderRadius: '8px',
  padding: '8px 12px',
  fontSize: '14px',
  color: '#f3f4f6',
  outline: 'none',
  boxSizing: 'border-box',
  colorScheme: 'dark',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '13px',
  color: '#e5e7eb',
  marginBottom: '4px',
  fontWeight: 500,
}

const readonlyStyle = {
  ...inputStyle,
  color: '#6b7280',
  cursor: 'not-allowed',
  background: '#0d0e14',
}

const cardStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  background: '#111218',
  border: '1px solid #1e2030',
  borderRadius: '12px',
  padding: '20px',
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
}

export default function ComercialMisDatos() {
  const { user } = useAuth()
  const [comercialId, setComercialId] = useState<number | null>(null)
  const [correo, setCorreo] = useState('')
  const [form, setForm] = useState<ComercialDatos>({
    nombre: '',
    apellido: '',
    telefono: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [nuevaPassword, setNuevaPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [successPassword, setSuccessPassword] = useState(false)
  const [errorPassword, setErrorPassword] = useState<string | null>(null)

  useEffect(() => {
    if (!user?.id) return
    getComercialDatos(user.id).then(({ data }) => {
      if (!data) return
      setComercialId(data.id)
      setCorreo(data.correo ?? '')
      setForm({
        nombre: data.nombre ?? '',
        apellido: data.apellido ?? '',
        telefono: (data as any).telefono?.toString() ?? '',
      })
      setLoading(false)
    })
  }, [user])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value || undefined }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!comercialId) return
    setSaving(true)
    setError(null)
    setSuccess(false)
    const { error: err } = await updateComercialDatos(comercialId, form)
    setSaving(false)
    if (err) { setError(err); return }
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  }

  async function handleCambiarPassword(e: React.FormEvent) {
    e.preventDefault()
    setErrorPassword(null)
    setSuccessPassword(false)
    if (nuevaPassword.length < 6) {
      setErrorPassword('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (nuevaPassword !== confirmarPassword) {
      setErrorPassword('Las contraseñas no coinciden.')
      return
    }
    setSavingPassword(true)
    const { error: err } = await supabase.auth.updateUser({ password: nuevaPassword })
    setSavingPassword(false)
    if (err) {
      const mensajesES: Record<string, string> = {
        'New password should be different from the old password.': 'La nueva contraseña debe ser diferente a la contraseña actual.',
      }
      setErrorPassword(mensajesES[err.message] ?? err.message)
      return
    }
    setSuccessPassword(true)
    setNuevaPassword('')
    setConfirmarPassword('')
    setTimeout(() => setSuccessPassword(false), 3000)
  }

  if (loading) {
    return (
      <div className="admin-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '200px' }}>
        <span style={{ color: '#6b7280', fontSize: '14px' }}>Cargando...</span>
      </div>
    )
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Mis datos</h1>
          <p>Completa o actualiza tu información personal</p>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>

          {/* Columna izquierda — Datos personales */}
          <div style={{ flex: '3 1 400px' }}>
            <form onSubmit={handleSubmit} style={cardStyle}>
              {/* Correo de solo lectura */}
              <div>
                <label style={labelStyle}>Correo electrónico</label>
                <input value={correo} readOnly style={readonlyStyle} />
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

              {/* Nombre y Apellido */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Nombre <span style={{ color: '#f87171' }}>*</span></label>
                  <input
                    type="text" name="nombre" value={form.nombre}
                    onChange={handleChange} required style={inputStyle}
                    placeholder="Tu nombre"
                  />
                </div>
                <div>
                  <label style={labelStyle}>Apellido</label>
                  <input
                    type="text" name="apellido" value={form.apellido ?? ''}
                    onChange={handleChange} style={inputStyle}
                    placeholder="Tu apellido"
                  />
                </div>
              </div>

              {/* Teléfono */}
              <div>
                <label style={labelStyle}>Teléfono</label>
                <input
                  type="text" name="telefono" value={form.telefono ?? ''}
                  onChange={handleChange} style={inputStyle}
                  placeholder="Número de contacto"
                />
              </div>

              {error && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{error}</p>}
              {success && <p style={{ color: '#34d399', fontSize: '13px', margin: 0 }}>Datos actualizados correctamente.</p>}

              <button
                type="submit"
                disabled={saving}
                style={{
                  padding: '10px 0',
                  background: saving ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  border: 'none', borderRadius: '8px', color: '#fff',
                  fontSize: '14px', fontWeight: 600,
                  cursor: saving ? 'not-allowed' : 'pointer',
                }}
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </form>
          </div>

          {/* Columna derecha — Cambiar contraseña */}
          <div style={{ flex: '2 1 300px' }}>
            <form onSubmit={handleCambiarPassword} style={cardStyle}>
              <div>
                <h2 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 600, margin: 0 }}>Cambiar contraseña</h2>
                <p style={{ color: '#6b7280', fontSize: '13px', margin: '4px 0 0' }}>Actualiza tu contraseña de acceso</p>
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

              <div>
                <label style={labelStyle}>Nueva contraseña</label>
                <input
                  type="password"
                  value={nuevaPassword}
                  onChange={e => setNuevaPassword(e.target.value)}
                  style={inputStyle}
                  placeholder="Mínimo 6 caracteres"
                  required
                />
              </div>

              <div>
                <label style={labelStyle}>Confirmar contraseña</label>
                <input
                  type="password"
                  value={confirmarPassword}
                  onChange={e => setConfirmarPassword(e.target.value)}
                  style={inputStyle}
                  placeholder="Repite la contraseña"
                  required
                />
              </div>

              {errorPassword && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{errorPassword}</p>}
              {successPassword && <p style={{ color: '#34d399', fontSize: '13px', margin: 0 }}>Contraseña actualizada correctamente.</p>}

              <button
                type="submit"
                disabled={savingPassword}
                style={{
                  padding: '10px 0',
                  background: savingPassword ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  border: 'none', borderRadius: '8px', color: '#fff',
                  fontSize: '14px', fontWeight: 600,
                  cursor: savingPassword ? 'not-allowed' : 'pointer',
                }}
              >
                {savingPassword ? 'Guardando...' : 'Cambiar contraseña'}
              </button>
            </form>
          </div>

        </div>
      </div>
    </>
  )
}
