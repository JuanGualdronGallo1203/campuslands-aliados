import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listarComerciales, toggleActivo, eliminarComercial, crearComercial } from '../../../services/comerciales.service'
import type { Comercial } from '../../../types'
import { ROUTES } from '../../../constants/routes'

const inputStyle = {
  width: '100%', background: '#1a1c25', border: '1px solid #2e3040',
  borderRadius: '10px', padding: '12px 14px 12px 42px', fontSize: '14px',
  color: '#f3f4f6', outline: 'none', boxSizing: 'border-box' as const,
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '13px', color: '#9ca3af',
  marginBottom: '8px', fontWeight: 500,
}

const initialForm = { nombre: '', apellido: '', correo: '', telefono: '', password: '' }

const fields: { name: keyof typeof initialForm; label: string; type: string; placeholder: string; icon: string }[] = [
  { name: 'nombre',   label: 'Nombre',              type: 'text',     placeholder: 'Ej. Juan',         icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
  { name: 'apellido', label: 'Apellido',             type: 'text',     placeholder: 'Ej. Pérez',        icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
  { name: 'correo',   label: 'Correo Electrónico',   type: 'email',    placeholder: 'juan@email.com',   icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
  { name: 'telefono', label: 'Teléfono',             type: 'text',     placeholder: 'Ej. 3001234567',   icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z' },
  { name: 'password', label: 'Contraseña Inicial',   type: 'password', placeholder: '••••••••',         icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
]

export default function ComercialList() {
  const [comerciales, setComerciales] = useState<Comercial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  // Modal crear
  const [showCrear, setShowCrear] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [focusedField, setFocusedField] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  const [crearError, setCrearError] = useState<string | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => { cargar() }, [])

  async function cargar() {
    setLoading(true)
    const { data, error } = await listarComerciales()
    if (error) setError(error)
    else setComerciales(data ?? [])
    setLoading(false)
  }

  async function handleToggle(comercial: Comercial) {
    const { error } = await toggleActivo(comercial.id, !comercial.activo)
    if (error) { setError(error); return }
    setComerciales(prev =>
      prev.map(c => c.id === comercial.id ? { ...c, activo: !c.activo } : c)
    )
  }

  async function handleEliminar(comercial: Comercial) {
    if (!window.confirm(`¿Eliminar a ${comercial.nombre} ${comercial.apellido ?? ''}? Esta acción no se puede deshacer.`)) return
    const { error } = await eliminarComercial(comercial.id)
    if (error) { setError(error); return }
    setComerciales(prev => prev.filter(c => c.id !== comercial.id))
  }

  function handleOpenCrear() {
    setForm(initialForm)
    setCrearError(null)
    setFocusedField(null)
    setShowCrear(true)
  }

  function handleCloseCrear() {
    setShowCrear(false)
    setCrearError(null)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault()
    if (form.password.length < 8) {
      setCrearError('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    setCreando(true)
    setCrearError(null)
    const { error } = await crearComercial(form)
    setCreando(false)
    if (error) { setCrearError(error); return }
    await cargar()
    handleCloseCrear()
  }

  // Cerrar modal al click fuera y bloquear scroll
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        handleCloseCrear()
      }
    }
    if (showCrear) {
      document.addEventListener('mousedown', handleClickOutside)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.body.style.overflow = ''
    }
  }, [showCrear])

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Comerciales</h1>
          <p>Gestión del equipo comercial</p>
        </div>
        <button
          onClick={handleOpenCrear}
          style={{
            padding: '10px 20px',
            background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
            border: 'none', borderRadius: '8px', color: '#fff',
            fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '8px',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Nuevo comercial
        </button>
      </div>

      <div className="admin-content">
        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando...</p>
        ) : comerciales.length === 0 ? (
          <p style={{ color: '#6b7280' }}>No hay comerciales registrados aún.</p>
        ) : (
          <div style={{ background: '#1a1c25', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2030' }}>
                  {['Nombre', 'Correo', 'Teléfono', 'Estado', 'Acciones'].map(h => (
                    <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comerciales.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #1e2030' }}>
                    <td data-label="Nombre" style={{ padding: '14px 16px', color: '#f3f4f6', fontSize: '14px' }}>
                      {c.nombre} {c.apellido}
                    </td>
                    <td data-label="Correo" style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '14px' }}>{c.correo ?? '—'}</td>
                    <td data-label="Teléfono" style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '14px' }}>{c.telefono ?? '—'}</td>
                    <td data-label="Estado" style={{ padding: '14px 16px' }}>
                      <button
                        onClick={() => handleToggle(c)}
                        style={{
                          padding: '4px 12px', borderRadius: '20px', border: 'none',
                          fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                          background: c.activo ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                          color: c.activo ? '#6ee7b7' : '#fca5a5',
                        }}
                      >
                        {c.activo ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td data-label="Acciones" style={{ padding: '14px 16px', display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => navigate(ROUTES.ADMIN_COMERCIALES_EDITAR.replace(':id', String(c.id)))}
                        style={{ padding: '6px 14px', background: '#232530', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleEliminar(c)}
                        style={{ padding: '6px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: '#fca5a5', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modal Crear Comercial ── */}
      {showCrear && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div
            ref={modalRef}
            style={{
              background: '#13141c', border: '1px solid #1e2030', borderRadius: '16px',
              padding: '36px', width: '100%', maxWidth: '480px', maxHeight: '90vh',
              overflowY: 'auto', position: 'relative', overflow: 'hidden',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
            }}
          >
            {/* Glow decorativo */}
            <div style={{ position: 'absolute', top: '-80px', left: '50%', transform: 'translateX(-50%)', width: '200px', height: '80px', background: 'rgba(99,102,241,0.35)', filter: 'blur(50px)', borderRadius: '50%', pointerEvents: 'none' }} />

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '44px', height: '44px', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="22" height="22" fill="none" stroke="#818cf8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#f3f4f6' }}>Nuevo Comercial</h2>
                  <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6b7280' }}>Completa los datos para crear la cuenta</p>
                </div>
              </div>
              <button
                onClick={handleCloseCrear}
                style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1, flexShrink: 0 }}
              >
                ×
              </button>
            </div>

            {crearError && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5', borderRadius: '10px', padding: '12px 16px', marginBottom: '20px', fontSize: '14px' }}>
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                {crearError}
              </div>
            )}

            <form onSubmit={handleCrear} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {fields.map(f => {
                const isFocused = focusedField === f.name
                return (
                  <div key={f.name}>
                    <label style={{ ...labelStyle, color: isFocused ? '#818cf8' : '#9ca3af' }}>{f.label}</label>
                    <div style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: isFocused ? '#818cf8' : '#4b5563', display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                          ...inputStyle,
                          border: `1px solid ${isFocused ? '#6366f1' : '#2e3040'}`,
                          boxShadow: isFocused ? '0 0 0 3px rgba(99,102,241,0.1)' : 'none',
                        }}
                      />
                    </div>
                  </div>
                )
              })}

              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={handleCloseCrear}
                  style={{ flex: 1, padding: '12px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '10px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creando}
                  style={{
                    flex: 1, padding: '12px',
                    background: creando ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                    border: 'none', borderRadius: '10px', color: '#fff',
                    fontSize: '14px', fontWeight: 600, cursor: creando ? 'not-allowed' : 'pointer',
                    boxShadow: creando ? 'none' : '0 4px 14px rgba(99,102,241,0.3)',
                  }}
                >
                  {creando ? 'Creando...' : 'Crear Comercial'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
