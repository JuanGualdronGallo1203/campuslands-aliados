import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { getAdminDatos, updateAdminDatos } from '../../../services/admin.service'
import { supabase } from '../../../lib/supabase'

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
}

const readonlyStyle: React.CSSProperties = {
  ...inputStyle,
  color: '#6b7280',
  cursor: 'not-allowed',
  background: '#0d0e14',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '13px',
  color: '#e5e7eb',
  marginBottom: '4px',
  fontWeight: 500,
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

const btnStyle = (disabled: boolean): React.CSSProperties => ({
  padding: '10px 0',
  background: disabled ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
  border: 'none',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '14px',
  fontWeight: 600,
  cursor: disabled ? 'not-allowed' : 'pointer',
})

export default function AdminMisDatos() {
  const { user } = useAuth()
  const [adminId, setAdminId] = useState<number | null>(null)
  const [form, setForm] = useState({ nombre: '', apellido: '', telefono: '' })
  const [correo, setCorreo] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [nuevoCorreo, setNuevoCorreo] = useState('')
  const [savingCorreo, setSavingCorreo] = useState(false)
  const [successCorreo, setSuccessCorreo] = useState(false)
  const [errorCorreo, setErrorCorreo] = useState<string | null>(null)

  const [nuevaPassword, setNuevaPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [successPassword, setSuccessPassword] = useState(false)
  const [errorPassword, setErrorPassword] = useState<string | null>(null)

  useEffect(() => {
    if (!user?.id) return
    getAdminDatos(user.id).then(({ data }) => {
      if (!data) return
      setAdminId(data.id)
      setCorreo(data.correo ?? '')
      setForm({
        nombre: data.nombre ?? '',
        apellido: data.apellido ?? '',
        telefono: data.telefono ?? '',
      })
      setLoading(false)
    })
  }, [user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!adminId) return
    setSaving(true)
    setError(null)
    setSuccess(false)
    const { error: err } = await updateAdminDatos(adminId, form)
    setSaving(false)
    if (err) { setError(err); return }
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  }

  async function handleCambiarCorreo(e: React.FormEvent) {
    e.preventDefault()
    setErrorCorreo(null)
    setSuccessCorreo(false)
    const emailTrimmed = nuevoCorreo.trim()
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setErrorCorreo('Ingresa un correo electrónico válido.')
      return
    }
    setSavingCorreo(true)
    const { error: err } = await supabase.auth.updateUser({ email: emailTrimmed })
    setSavingCorreo(false)
    if (err) { setErrorCorreo(err.message); return }
    setCorreo(emailTrimmed)
    setNuevoCorreo('')
    setSuccessCorreo(true)
    setTimeout(() => setSuccessCorreo(false), 4000)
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
    if (err) { setErrorPassword(err.message); return }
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
          <p>Actualiza tu información de perfil</p>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>

          {/* ── Datos personales ── */}
          <div style={{ flex: '3 1 500px' }}>
            <form onSubmit={handleSubmit} style={cardStyle}>
              <div>
                <label style={labelStyle}>Correo electrónico</label>
                <input value={correo} readOnly style={readonlyStyle} />
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Nombre</label>
                  <input
                    type="text"
                    value={form.nombre}
                    onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                    style={inputStyle}
                    placeholder="Tu nombre"
                  />
                </div>
                <div>
                  <label style={labelStyle}>Apellido</label>
                  <input
                    type="text"
                    value={form.apellido}
                    onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))}
                    style={inputStyle}
                    placeholder="Tu apellido"
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Teléfono</label>
                <input
                  type="text"
                  value={form.telefono}
                  onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))}
                  style={inputStyle}
                  placeholder="Número de contacto"
                />
              </div>

              {error && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{error}</p>}
              {success && <p style={{ color: '#34d399', fontSize: '13px', margin: 0 }}>Datos actualizados correctamente.</p>}

              <button type="submit" disabled={saving} style={btnStyle(saving)}>
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </form>
          </div>

          {/* ── Correo y contraseña ── */}
          <div style={{ flex: '2 1 350px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Cambiar correo */}
            <form onSubmit={handleCambiarCorreo} style={cardStyle}>
              <div>
                <h2 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 600, margin: 0 }}>Cambiar correo electrónico</h2>
                <p style={{ color: '#6b7280', fontSize: '13px', margin: '4px 0 0' }}>Correo actual: {correo}</p>
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

              <div>
                <label style={labelStyle}>Nuevo correo</label>
                <input
                  type="email"
                  value={nuevoCorreo}
                  onChange={e => setNuevoCorreo(e.target.value)}
                  style={inputStyle}
                  placeholder="ejemplo@correo.com"
                  required
                />
              </div>

              {errorCorreo && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{errorCorreo}</p>}
              {successCorreo && <p style={{ color: '#34d399', fontSize: '13px', margin: 0 }}>Correo actualizado. Revisa tu bandeja de entrada para confirmarlo.</p>}

              <button type="submit" disabled={savingCorreo} style={btnStyle(savingCorreo)}>
                {savingCorreo ? 'Guardando...' : 'Cambiar correo'}
              </button>
            </form>

            {/* Cambiar contraseña */}
            <form onSubmit={handleCambiarPassword} style={cardStyle}>
              <div>
                <h2 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 600, margin: 0 }}>Cambiar contraseña</h2>
                <p style={{ color: '#6b7280', fontSize: '13px', margin: '4px 0 0' }}>Actualiza tu contraseña de acceso</p>
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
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
              </div>

              {errorPassword && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{errorPassword}</p>}
              {successPassword && <p style={{ color: '#34d399', fontSize: '13px', margin: 0 }}>Contraseña actualizada correctamente.</p>}

              <button type="submit" disabled={savingPassword} style={btnStyle(savingPassword)}>
                {savingPassword ? 'Guardando...' : 'Cambiar contraseña'}
              </button>
            </form>

          </div>
        </div>
      </div>
    </>
  )
}
