import { useEffect, useRef, useState } from 'react'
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
  colorScheme: 'dark',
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
  const correoOriginalRef = useRef('')
  const [editandoCorreo, setEditandoCorreo] = useState(false)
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
    getAdminDatos(user.id).then(({ data }) => {
      if (!data) return
      setAdminId(data.id)
      const c = data.correo ?? ''
      setCorreo(c)
      correoOriginalRef.current = c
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
    if (err) {
      setSaving(false)
      setError(err)
      return
    }

    // Si el correo cambió, invocar la edge function con service role
    const correoTrimmed = correo.trim()
    if (correoTrimmed !== correoOriginalRef.current) {
      if (!correoTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoTrimmed)) {
        setSaving(false)
        setError('El correo electrónico no es válido.')
        return
      }
      const { data: { session } } = await supabase.auth.getSession()
      const headers: Record<string, string> = session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}
      const { data: resData, error: errCorreo } = await supabase.functions.invoke('admin-cambiar-correo', {
        body: { correo: correoTrimmed },
        headers,
      })
      if (errCorreo || resData?.error) {
        setSaving(false)
        setError(errCorreo?.message ?? resData?.error ?? 'Error al actualizar el correo.')
        return
      }
      correoOriginalRef.current = correoTrimmed
      setEditandoCorreo(false)
    }

    setSaving(false)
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
          <p>Actualiza tu información de perfil</p>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>

          {/* ── Datos personales ── */}
          <div style={{ flex: '3 1 500px' }}>
            <form onSubmit={handleSubmit} style={cardStyle}>

              {/* Correo con lápiz */}
              <div>
                <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  Correo electrónico
                  <button
                    type="button"
                    onClick={() => setEditandoCorreo(prev => !prev)}
                    title={editandoCorreo ? 'Cancelar edición' : 'Editar correo'}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '2px',
                      cursor: 'pointer',
                      color: editandoCorreo ? '#6366f1' : '#6b7280',
                      display: 'flex',
                      alignItems: 'center',
                      lineHeight: 1,
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                </label>
                <input
                  type="email"
                  value={correo}
                  onChange={e => setCorreo(e.target.value)}
                  readOnly={!editandoCorreo}
                  style={editandoCorreo ? inputStyle : readonlyStyle}
                  placeholder={correoOriginalRef.current || 'ejemplo@correo.com'}
                />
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

          {/* ── Contraseña ── */}
          <div style={{ flex: '2 1 350px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
