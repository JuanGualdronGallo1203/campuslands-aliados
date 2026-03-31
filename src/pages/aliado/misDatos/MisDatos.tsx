import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getAliadoDatos,
  updateAliadoDatos,
  type AliadoDatos,
  type Genero,
} from '../../../services/aliado.service'
import { supabase } from '../../../lib/supabase'

const GENEROS: Genero[] = ['Masculino', 'Femenino']

const inputStyle = {
  width: '100%',
  background: '#111218',
  border: '1px solid #2e3040',
  borderRadius: '8px',
  padding: '8px 12px',
  fontSize: '14px',
  color: '#f3f4f6',
  outline: 'none',
  boxSizing: 'border-box' as const,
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

export default function MisDatos() {
  const { user } = useAuth()
  const [aliadoId, setAliadoId] = useState<number | null>(null)
  const [correo, setCorreo] = useState('')
  const [codigoAliado, setCodigoAliado] = useState('')
  const [form, setForm] = useState<AliadoDatos>({
    nombre: '', segundo_nombre: '', apellido: '', segundo_apellido: '',
    documento: undefined, fecha_nacimiento: '',
    telefono: '', ciudad: '', genero: undefined, dirrecion: '', barrio: '',
  })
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
    getAliadoDatos(user.id).then(({ data }) => {
      if (!data) return
      setAliadoId(data.id)
      setCorreo(data.correo ?? '')
      setCodigoAliado((data as any).codigo_aliado ?? '')
      setForm({
        nombre: data.nombre ?? '',
        segundo_nombre: (data as any).segundo_nombre ?? '',
        apellido: data.apellido ?? '',
        segundo_apellido: (data as any).segundo_apellido ?? '',
        documento: data.documento ?? undefined,
        fecha_nacimiento: data.fecha_nacimiento ?? '',
        telefono: data.telefono ?? '',
        ciudad: data.ciudad ?? '',
        genero: data.genero ?? undefined,
        dirrecion: data.dirrecion ?? '',
        barrio: data.barrio ?? '',
      })
      setLoading(false)
    })
  }, [user])

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value || undefined }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!aliadoId) return
    setSaving(true)
    setError(null)
    setSuccess(false)
    const payload = {
      ...form,
      fecha_nacimiento: form.fecha_nacimiento || null,
    }
    const { error: err } = await updateAliadoDatos(aliadoId, payload as any)
    setSaving(false)
    if (err) { setError(err); return }
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  }

  async function handleCambiarCorreo(e: React.FormEvent) {
    e.preventDefault()
    if (!aliadoId) return
    setErrorCorreo(null)
    setSuccessCorreo(false)
    const emailTrimmed = nuevoCorreo.trim()
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setErrorCorreo('Ingresa un correo electrónico válido.')
      return
    }
    setSavingCorreo(true)
    const { data: { session } } = await supabase.auth.getSession()
    const headers: Record<string, string> = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}
    const { data, error } = await supabase.functions.invoke('aliado-cambiar-correo', {
      body: { correo: emailTrimmed },
      headers,
    })
    setSavingCorreo(false)
    if (error || data?.error) { setErrorCorreo(error?.message ?? data?.error); return }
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
          <p>Completa o actualiza tu información personal</p>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div style={{ flex: '3 1 500px' }}>
            <form
              onSubmit={handleSubmit}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                background: '#111218',
                border: '1px solid #1e2030',
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
          {/* Campos de solo lectura */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Correo electrónico</label>
              <input value={correo} readOnly style={readonlyStyle} />
            </div>
            <div>
              <label style={labelStyle}>Código aliado</label>
              <input value={codigoAliado} readOnly style={readonlyStyle} />
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

          {/* Nombre */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Primer nombre <span style={{ color: '#f87171' }}>*</span></label>
              <input
                type="text" name="nombre" value={form.nombre}
                onChange={handleChange} required style={inputStyle}
                placeholder="Tu primer nombre"
              />
            </div>
            <div>
              <label style={labelStyle}>Segundo nombre</label>
              <input
                type="text" name="segundo_nombre" value={form.segundo_nombre ?? ''}
                onChange={handleChange} style={inputStyle}
                placeholder="Tu segundo nombre"
              />
            </div>
          </div>

          {/* Apellido */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Primer apellido</label>
              <input
                type="text" name="apellido" value={form.apellido ?? ''}
                onChange={handleChange} style={inputStyle}
                placeholder="Tu primer apellido"
              />
            </div>
            <div>
              <label style={labelStyle}>Segundo apellido</label>
              <input
                type="text" name="segundo_apellido" value={form.segundo_apellido ?? ''}
                onChange={handleChange} style={inputStyle}
                placeholder="Tu segundo apellido"
              />
            </div>
          </div>

          {/* Documento y Fecha de nacimiento */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Documento</label>
              <input
                type="number" name="documento"
                value={form.documento ?? ''}
                onChange={handleChange} style={inputStyle}
                placeholder="Número de documento"
              />
            </div>
            <div>
              <label style={labelStyle}>Fecha de nacimiento</label>
              <input
                type="date" name="fecha_nacimiento"
                value={form.fecha_nacimiento ?? ''}
                onChange={handleChange} style={inputStyle}
              />
            </div>
          </div>

          {/* Teléfono y Género */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Teléfono</label>
              <input
                type="text" name="telefono" value={form.telefono ?? ''}
                onChange={handleChange} style={inputStyle}
                placeholder="Número de contacto"
              />
            </div>
            <div>
              <label style={labelStyle}>Género</label>
              <select name="genero" value={form.genero ?? ''} onChange={handleChange} style={inputStyle}>
                <option value="">Seleccionar...</option>
                {GENEROS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>

          {/* Ciudad y Barrio */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Ciudad</label>
              <input
                type="text" name="ciudad" value={form.ciudad ?? ''}
                onChange={handleChange} style={inputStyle}
                placeholder="Tu ciudad"
              />
            </div>
            <div>
              <label style={labelStyle}>Barrio</label>
              <input
                type="text" name="barrio" value={form.barrio ?? ''}
                onChange={handleChange} style={inputStyle}
                placeholder="Tu barrio"
              />
            </div>
          </div>

          {/* Dirección */}
          <div>
            <label style={labelStyle}>Dirección</label>
            <input
              type="text" name="dirrecion" value={form.dirrecion ?? ''}
              onChange={handleChange} style={inputStyle}
              placeholder="Tu dirección"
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

        <div style={{ flex: '2 1 350px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Cambiar / agregar correo */}
          <form
            onSubmit={handleCambiarCorreo}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              background: '#111218',
              border: '1px solid #1e2030',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
          <div>
            <h2 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 600, margin: 0 }}>
              {correo ? 'Cambiar correo electrónico' : 'Agregar correo electrónico'}
            </h2>
            <p style={{ color: '#6b7280', fontSize: '13px', margin: '4px 0 0' }}>
              {correo
                ? `Correo actual: ${correo}`
                : 'Agrega un correo para poder iniciar sesión con él'}
            </p>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

          <div>
            <label style={labelStyle}>{correo ? 'Nuevo correo' : 'Correo electrónico'}</label>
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
          {successCorreo && (
            <p style={{ color: '#34d399', fontSize: '13px', margin: 0 }}>
              Correo actualizado. Revisa tu bandeja de entrada para confirmarlo.
            </p>
          )}

          <button
            type="submit"
            disabled={savingCorreo}
            style={{
              padding: '10px 0',
              background: savingCorreo ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
              border: 'none', borderRadius: '8px', color: '#fff',
              fontSize: '14px', fontWeight: 600,
              cursor: savingCorreo ? 'not-allowed' : 'pointer',
            }}
          >
            {savingCorreo ? 'Guardando...' : correo ? 'Cambiar correo' : 'Agregar correo'}
          </button>
        </form>

        {/* Cambiar contraseña */}
        <form
          onSubmit={handleCambiarPassword}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            background: '#111218',
            border: '1px solid #1e2030',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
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
