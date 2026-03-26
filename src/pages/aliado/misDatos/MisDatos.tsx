import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getAliadoDatos,
  updateAliadoDatos,
  type AliadoDatos,
  type Genero,
} from '../../../services/aliado.service'

const GENEROS: Genero[] = ['Masculino', 'Femenino']

const inputStyle = {
  width: '100%',
  background: '#111218',
  border: '1px solid #2e3040',
  borderRadius: '8px',
  padding: '10px 12px',
  fontSize: '14px',
  color: '#f3f4f6',
  outline: 'none',
  boxSizing: 'border-box' as const,
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '13px',
  color: '#d1d5db',
  marginBottom: '5px',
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
        <form
          onSubmit={handleSubmit}
          style={{
            maxWidth: '600px',
            background: '#111218',
            border: '1px solid #1e2030',
            borderRadius: '12px',
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          {/* Campos de solo lectura */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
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
              padding: '11px 0',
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
    </>
  )
}
