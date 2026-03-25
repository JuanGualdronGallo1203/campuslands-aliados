import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { getAliadoPerfil } from '../../../services/aliado.service'
import {
  getCuentaBancaria,
  upsertCuentaBancaria,
  deleteCuentaBancaria,
  type CuentaBancaria,
  type MedioPago,
  type TipoCuenta,
} from '../../../services/cuentaBancaria.service'

const MEDIOS_PAGO: MedioPago[] = ['Nequi', 'Bre-B', 'Daviplata', 'Transferencia Bancaria']
const TIPOS_CUENTA: TipoCuenta[] = ['Ahorros', 'Corriente']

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

// Iconos por medio de pago
const MEDIO_ICON: Record<string, string> = {
  'Nequi': '💜',
  'Bre-B': '🔵',
  'Daviplata': '🔴',
  'Transferencia Bancaria': '🏦',
}

type FormData = Omit<CuentaBancaria, 'id' | 'aliado_id'>

const emptyForm: FormData = {
  medio_pago: 'Nequi',
  tipos_cuenta: undefined,
  banco_cuenta: '',
  numero_cuenta: '',
}

export default function DatosBancarios() {
  const { user } = useAuth()
  const [aliadoId, setAliadoId] = useState<number | null>(null)
  const [cuenta, setCuenta] = useState<CuentaBancaria | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [editando, setEditando] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!user?.id) return
    getAliadoPerfil(user.id).then(({ data }) => {
      if (!data?.id) return
      setAliadoId(data.id)
      getCuentaBancaria(data.id).then(({ data: c }) => {
        setCuenta(c)
        setLoading(false)
      })
    })
  }, [user])

  // Cerrar menú al hacer click fuera
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target
    setForm(prev => ({
      ...prev,
      [name]: value || undefined,
      ...(name === 'medio_pago' && value !== 'Transferencia Bancaria'
        ? { tipos_cuenta: undefined, banco_cuenta: '' }
        : {}),
    }))
  }

  function handleEditar() {
    if (!cuenta) return
    setForm({
      medio_pago: cuenta.medio_pago,
      tipos_cuenta: cuenta.tipos_cuenta,
      banco_cuenta: cuenta.banco_cuenta ?? '',
      numero_cuenta: cuenta.numero_cuenta ?? '',
    })
    setMenuOpen(false)
    setEditando(true)
  }

  async function handleEliminar() {
    if (!cuenta?.id) return
    setMenuOpen(false)
    setDeleting(true)
    const { error: err } = await deleteCuentaBancaria(cuenta.id)
    setDeleting(false)
    if (err) { setError(err); return }
    setCuenta(null)
    setForm(emptyForm)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!aliadoId) return
    setSaving(true)
    setError(null)

    const { data, error: err } = await upsertCuentaBancaria({ aliado_id: aliadoId, ...form })
    setSaving(false)
    if (err) { setError(err); return }
    setCuenta(data)
    setEditando(false)
    setForm(emptyForm)
  }

  const esTransferencia = form.medio_pago === 'Transferencia Bancaria'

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
          <h1>Datos bancarios</h1>
          <p>Información para el pago de tus comisiones</p>
        </div>
      </div>

      <div className="admin-content">

        {/* ── Vista tarjeta ── */}
        {cuenta && !editando && (
          <div style={{
            maxWidth: '380px',
            background: 'linear-gradient(135deg, #1a1c2e, #111218)',
            border: '1px solid #2e3048',
            borderRadius: '16px',
            padding: '24px',
            position: 'relative',
          }}>
            {/* Menú 3 puntos */}
            <div ref={menuRef} style={{ position: 'absolute', top: '16px', right: '16px' }}>
              <button
                onClick={() => setMenuOpen(o => !o)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#6b7280',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '18px',
                  lineHeight: 1,
                  letterSpacing: '1px',
                }}
              >
                ···
              </button>
              {menuOpen && (
                <div style={{
                  position: 'absolute',
                  top: '32px',
                  right: 0,
                  background: '#1a1c2e',
                  border: '1px solid #2e3048',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  minWidth: '130px',
                  zIndex: 10,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                }}>
                  <button
                    onClick={handleEditar}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      width: '100%', padding: '10px 14px', background: 'none',
                      border: 'none', cursor: 'pointer', color: '#d1d5db',
                      fontSize: '13px', textAlign: 'left',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#23263a')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    Editar
                  </button>
                  <button
                    onClick={handleEliminar}
                    disabled={deleting}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      width: '100%', padding: '10px 14px', background: 'none',
                      border: 'none', cursor: deleting ? 'not-allowed' : 'pointer',
                      color: '#f87171', fontSize: '13px', textAlign: 'left',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#23263a')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                      <path d="M10 11v6"/><path d="M14 11v6"/>
                      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                    </svg>
                    {deleting ? 'Eliminando...' : 'Eliminar'}
                  </button>
                </div>
              )}
            </div>

            {/* Icono + medio de pago */}
            <div style={{ marginBottom: '20px' }}>
              <span style={{ fontSize: '32px' }}>{MEDIO_ICON[cuenta.medio_pago] ?? '💳'}</span>
              <p style={{ margin: '8px 0 0', fontSize: '18px', fontWeight: 700, color: '#f3f4f6' }}>
                {cuenta.medio_pago}
              </p>
            </div>

            {/* Número de cuenta */}
            <div style={{ marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {cuenta.medio_pago === 'Transferencia Bancaria' ? 'Número de cuenta' : 'Número'}
              </span>
              <p style={{ margin: '4px 0 0', fontSize: '15px', color: '#e5e7eb', fontWeight: 500, letterSpacing: '1px' }}>
                {cuenta.numero_cuenta ?? '—'}
              </p>
            </div>

            {/* Banco y tipo (solo transferencia) */}
            {cuenta.medio_pago === 'Transferencia Bancaria' && (
              <div style={{ display: 'flex', gap: '24px' }}>
                {cuenta.banco_cuenta && (
                  <div>
                    <span style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Banco</span>
                    <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#e5e7eb', fontWeight: 500 }}>
                      {cuenta.banco_cuenta}
                    </p>
                  </div>
                )}
                {cuenta.tipos_cuenta && (
                  <div>
                    <span style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tipo</span>
                    <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#e5e7eb', fontWeight: 500 }}>
                      {cuenta.tipos_cuenta}
                    </p>
                  </div>
                )}
              </div>
            )}

            {error && <p style={{ color: '#f87171', fontSize: '13px', marginTop: '16px', marginBottom: 0 }}>{error}</p>}
          </div>
        )}

        {/* ── Formulario (sin cuenta o editando) ── */}
        {(!cuenta || editando) && (
          <form
            onSubmit={handleSubmit}
            style={{
              maxWidth: '480px',
              background: '#111218',
              border: '1px solid #1e2030',
              borderRadius: '12px',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            <div>
              <label style={labelStyle}>Medio de pago</label>
              <select name="medio_pago" value={form.medio_pago} onChange={handleChange} required style={inputStyle}>
                {MEDIOS_PAGO.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>

            {esTransferencia && (
              <>
                <div>
                  <label style={labelStyle}>Banco</label>
                  <input
                    type="text" name="banco_cuenta" value={form.banco_cuenta ?? ''}
                    onChange={handleChange} placeholder="Ej: Bancolombia, Davivienda..."
                    required style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Tipo de cuenta</label>
                  <select name="tipos_cuenta" value={form.tipos_cuenta ?? ''} onChange={handleChange} required style={inputStyle}>
                    <option value="">Seleccionar...</option>
                    {TIPOS_CUENTA.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </>
            )}

            <div>
              <label style={labelStyle}>
                {esTransferencia ? 'Número de cuenta' : 'Número de celular'}
              </label>
              <input
                type="text" name="numero_cuenta" value={form.numero_cuenta ?? ''}
                onChange={handleChange}
                placeholder={esTransferencia ? 'Número de cuenta bancaria' : 'Número registrado'}
                required style={inputStyle}
              />
            </div>

            {error && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{error}</p>}

            <div style={{ display: 'flex', gap: '10px' }}>
              {editando && (
                <button
                  type="button"
                  onClick={() => { setEditando(false); setError(null) }}
                  style={{
                    flex: 1, padding: '11px 0', background: 'none',
                    border: '1px solid #2e3040', borderRadius: '8px',
                    color: '#9ca3af', fontSize: '14px', fontWeight: 500, cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                style={{
                  flex: 1, padding: '11px 0',
                  background: saving ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  border: 'none', borderRadius: '8px', color: '#fff',
                  fontSize: '14px', fontWeight: 600,
                  cursor: saving ? 'not-allowed' : 'pointer',
                }}
              >
                {saving ? 'Guardando...' : 'Guardar datos bancarios'}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  )
}
