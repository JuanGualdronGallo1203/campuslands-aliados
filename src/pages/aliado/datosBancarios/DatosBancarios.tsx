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

// ── Configuración visual por medio de pago ──────────────────────────────────
const CARD_CONFIG: Record<string, {
  bg: string
  accent: string
  textColor: string
  label: string
  labelColor: string
}> = {
  'Nequi': {
    bg: 'linear-gradient(135deg, #1a0038 0%, #3b0082 50%, #6c2bd9 100%)',
    accent: 'rgba(188,130,255,0.25)',
    textColor: '#fff',
    label: 'nequi',
    labelColor: '#c084fc',
  },
  'Daviplata': {
    bg: 'linear-gradient(135deg, #5c0010 0%, #b0001c 55%, #e8192c 100%)',
    accent: 'rgba(255,100,100,0.2)',
    textColor: '#fff',
    label: 'Daviplata',
    labelColor: '#fca5a5',
  },
  'Bre-B': {
    bg: 'linear-gradient(135deg, #0b1f3a 0%, #0e3d6e 55%, #1565c0 100%)',
    accent: 'rgba(96,165,250,0.2)',
    textColor: '#fff',
    label: 'Bre-B',
    labelColor: '#93c5fd',
  },
  'Transferencia Bancaria': {
    bg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #1e3a5f 100%)',
    accent: 'rgba(148,163,184,0.15)',
    textColor: '#fff',
    label: 'Transferencia',
    labelColor: '#94a3b8',
  },
}

function formatNumero(numero: string, esTel: boolean): string {
  const n = numero.replace(/\D/g, '')
  if (esTel && n.length === 10) return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`
  if (n.length > 4) return `···· ···· ${n.slice(-4)}`
  return numero
}

function TarjetaBancaria({ cuenta }: { cuenta: CuentaBancaria }) {
  const cfg = CARD_CONFIG[cuenta.medio_pago] ?? CARD_CONFIG['Transferencia Bancaria']
  const esTel = cuenta.medio_pago !== 'Transferencia Bancaria'
  const numero = formatNumero(cuenta.numero_cuenta ?? '', esTel)

  return (
    <div style={{
      width: '100%',
      maxWidth: '380px',
      aspectRatio: '1.586',
      borderRadius: '18px',
      background: cfg.bg,
      padding: '24px 28px',
      position: 'relative',
      overflow: 'hidden',
      boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      boxSizing: 'border-box',
    }}>
      {/* Círculos decorativos de fondo */}
      <div style={{
        position: 'absolute', top: '-40px', right: '-40px',
        width: '180px', height: '180px', borderRadius: '50%',
        background: cfg.accent, pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-60px', left: '-20px',
        width: '220px', height: '220px', borderRadius: '50%',
        background: cfg.accent, pointerEvents: 'none',
      }} />

      {/* Fila superior: chip + logo */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative' }}>
        {/* Chip */}
        <div style={{
          width: '38px', height: '28px', borderRadius: '5px',
          background: 'linear-gradient(135deg, #d4a800, #f5d020)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            width: '22px', height: '16px', borderRadius: '3px',
            border: '1.5px solid rgba(0,0,0,0.25)',
            display: 'grid', gridTemplateColumns: '1fr 1fr',
          }}>
            <div style={{ borderRight: '1px solid rgba(0,0,0,0.2)', borderBottom: '1px solid rgba(0,0,0,0.2)' }} />
            <div style={{ borderBottom: '1px solid rgba(0,0,0,0.2)' }} />
            <div style={{ borderRight: '1px solid rgba(0,0,0,0.2)' }} />
            <div />
          </div>
        </div>

        {/* Nombre de la marca */}
        <span style={{
          fontSize: cuenta.medio_pago === 'Nequi' ? '22px' : '18px',
          fontWeight: 800,
          color: cfg.labelColor,
          letterSpacing: cuenta.medio_pago === 'Nequi' ? '-0.5px' : '0',
          fontStyle: cuenta.medio_pago === 'Nequi' ? 'italic' : 'normal',
        }}>
          {cfg.label}
        </span>
      </div>

      {/* Número */}
      <div style={{ position: 'relative' }}>
        <p style={{
          color: cfg.textColor,
          fontSize: esTel ? '20px' : '17px',
          fontWeight: 600,
          letterSpacing: esTel ? '3px' : '4px',
          margin: 0,
          fontFamily: 'monospace',
          opacity: 0.95,
        }}>
          {numero}
        </p>
      </div>

      {/* Fila inferior */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', position: 'relative' }}>
        <div>
          {cuenta.medio_pago === 'Transferencia Bancaria' && cuenta.banco_cuenta && (
            <>
              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 2px' }}>
                Banco
              </p>
              <p style={{ color: cfg.textColor, fontSize: '14px', fontWeight: 600, margin: 0 }}>
                {cuenta.banco_cuenta}
              </p>
            </>
          )}
          {cuenta.tipos_cuenta && (
            <span style={{
              marginTop: '4px', display: 'inline-block',
              fontSize: '11px', color: cfg.labelColor,
              background: cfg.accent, borderRadius: '20px',
              padding: '2px 10px', fontWeight: 600,
            }}>
              {cuenta.tipos_cuenta}
            </span>
          )}
        </div>

        {/* Ondas NFC */}
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.4 }}>
          <path d="M1 6C1 6 3 9 3 12C3 15 1 18 1 18" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          <path d="M5 8C5 8 7 9.5 7 12C7 14.5 5 16 5 16" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          <path d="M9 10C9 10 11 10.8 11 12C11 13.2 9 14 9 14" stroke="white" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
    </div>
  )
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
  const [_menuOpen, setMenuOpen] = useState(false)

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
    if (name === 'medio_pago') {
      setForm(prev => ({
        ...prev,
        medio_pago: value as MedioPago,
        tipos_cuenta: undefined,
        banco_cuenta: '',
        numero_cuenta: '',
      }))
      return
    }
    setForm(prev => ({ ...prev, [name]: value || undefined }))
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
          <div style={{ maxWidth: '380px' }}>
            <TarjetaBancaria cuenta={cuenta} />

            {/* Acciones debajo de la tarjeta */}
            <div ref={menuRef} style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
              <button
                onClick={handleEditar}
                style={{
                  flex: 1, padding: '10px 0', background: 'rgba(99,102,241,0.12)',
                  border: '1px solid rgba(99,102,241,0.3)', borderRadius: '10px',
                  color: '#818cf8', fontSize: '13px', fontWeight: 500, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                Editar
              </button>
              <button
                onClick={handleEliminar}
                disabled={deleting}
                style={{
                  flex: 1, padding: '10px 0', background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.25)', borderRadius: '10px',
                  color: '#f87171', fontSize: '13px', fontWeight: 500,
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/>
                  <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                </svg>
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>

            {error && <p style={{ color: '#f87171', fontSize: '13px', marginTop: '12px', marginBottom: 0 }}>{error}</p>}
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
