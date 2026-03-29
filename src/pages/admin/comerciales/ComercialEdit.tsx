import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { obtenerComercial, actualizarComercial, cambiarPassword } from '../../../services/comerciales.service'
import type { Comercial } from '../../../types'
import { ROUTES } from '../../../constants/routes'

export default function ComercialEdit() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [comercial, setComercial] = useState<Comercial | null>(null)
  const [form, setForm] = useState({ nombre: '', apellido: '', correo: '', telefono: '' })
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    obtenerComercial(Number(id)).then(({ data, error }) => {
      if (error || !data) { setError(error ?? 'No encontrado'); setLoading(false); return }
      setComercial(data)
      setForm({
        nombre: data.nombre,
        apellido: data.apellido ?? '',
        correo: data.correo ?? '',
        telefono: String(data.telefono ?? ''),
      })
      setLoading(false)
    })
  }, [id])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)
    const { error } = await actualizarComercial(Number(id), form)
    setSaving(false)
    if (error) { setError(error); return }
    setSuccess('Información actualizada correctamente.')
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault()
    if (!comercial?.auth_user_id || !newPassword) return
    setSavingPassword(true)
    setError(null)
    setSuccess(null)
    const { error } = await cambiarPassword(comercial.auth_user_id, newPassword)
    setSavingPassword(false)
    if (error) { setError(error); return }
    setNewPassword('')
    setSuccess('Contraseña actualizada correctamente.')
  }

  const inputStyle = {
    width: '100%',
    background: '#1a1c25',
    border: '1px solid #2e3040',
    borderRadius: '8px',
    padding: '11px 14px',
    fontSize: '14px',
    color: '#f3f4f6',
    outline: 'none',
    boxSizing: 'border-box' as const,
  }

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    color: '#d1d5db',
    marginBottom: '6px',
    fontWeight: 500,
  }

  if (loading) return <div className="admin-content"><p style={{ color: '#6b7280' }}>Cargando...</p></div>

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Editar comercial</h1>
          <p>{comercial?.nombre} {comercial?.apellido}</p>
        </div>
      </div>

      <div className="admin-content" style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>

        {/* Feedback */}
        {error && (
          <div style={{ width: '100%', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', fontSize: '14px' }}>
            {error}
          </div>
        )}
        {success && (
          <div style={{ width: '100%', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#6ee7b7', borderRadius: '8px', padding: '12px 16px', fontSize: '14px' }}>
            {success}
          </div>
        )}

        {/* ── Datos personales ── */}
        <div style={{ flex: 1, minWidth: '280px', background: '#1a1c25', borderRadius: '12px', padding: '24px' }}>
          <h3 style={{ color: '#fff', fontSize: '15px', fontWeight: 600, margin: '0 0 20px' }}>Información personal</h3>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { name: 'nombre', label: 'Nombre', type: 'text' },
              { name: 'apellido', label: 'Apellido', type: 'text' },
              { name: 'correo', label: 'Correo', type: 'email' },
              { name: 'telefono', label: 'Teléfono', type: 'text' },
            ].map(f => (
              <div key={f.name}>
                <label style={labelStyle}>{f.label}</label>
                <input
                  name={f.name}
                  type={f.type}
                  value={form[f.name as keyof typeof form]}
                  onChange={handleChange}
                  required
                  style={inputStyle}
                />
              </div>
            ))}
            <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => navigate(ROUTES.ADMIN_COMERCIALES)}
                style={{ flex: 1, padding: '10px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: 'pointer', opacity: saving ? 0.7 : 1 }}
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>

        {/* ── Cambiar contraseña ── */}
        <div style={{ flex: 1, minWidth: '280px', background: '#1a1c25', borderRadius: '12px', padding: '24px' }}>
          <h3 style={{ color: '#fff', fontSize: '15px', fontWeight: 600, margin: '0 0 8px' }}>Cambiar contraseña</h3>
          <p style={{ color: '#6b7280', fontSize: '13px', margin: '0 0 20px' }}>
            La nueva contraseña será efectiva en el próximo inicio de sesión.
          </p>
          <form onSubmit={handlePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Nueva contraseña</label>
              <input
                type="password"
                placeholder="Mínimo 8 caracteres"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
                minLength={8}
                style={inputStyle}
              />
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              style={{ padding: '10px', background: '#232530', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer', opacity: savingPassword ? 0.7 : 1 }}
            >
              {savingPassword ? 'Actualizando...' : 'Cambiar contraseña'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
