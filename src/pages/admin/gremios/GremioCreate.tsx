import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { crearGremio } from '../../../services/gremio.service'
import { ROUTES } from '../../../constants/routes'

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  background: '#1a1c25',
  border: '1px solid #2e3040',
  borderRadius: '8px',
  padding: '11px 14px',
  fontSize: '14px',
  color: '#f3f4f6',
  outline: 'none',
  boxSizing: 'border-box',
}

const LABEL_STYLE: React.CSSProperties = {
  display: 'block',
  fontSize: '13px',
  color: '#d1d5db',
  marginBottom: '6px',
  fontWeight: 500,
}

export default function GremioCreate() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [nombre, setNombre] = useState('')
  const [comision, setComision] = useState('')
  const [subgremios, setSubgremios] = useState<string[]>([''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function addSubgremio() {
    setSubgremios(prev => [...prev, ''])
  }

  function removeSubgremio(index: number) {
    setSubgremios(prev => prev.filter((_, i) => i !== index))
  }

  function updateSubgremio(index: number, value: string) {
    setSubgremios(prev => prev.map((s, i) => (i === index ? value : s)))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user?.id) return
    if (!nombre.trim()) { setError('El nombre de la clasificación es requerido.'); return }
    const comisionNum = parseFloat(comision)
    if (isNaN(comisionNum) || comisionNum < 0) { setError('Ingresa una comisión válida.'); return }

    setLoading(true)
    setError(null)

    const { error: err } = await crearGremio(nombre.trim(), comisionNum, user.id, subgremios)
    setLoading(false)

    if (err) { setError(err); return }
    navigate(ROUTES.ADMIN_GREMIOS)
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Nueva clasificación</h1>
          <p>Define la clasificación, su comisión base y las subclasificaciones que la componen</p>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ maxWidth: '560px' }}>
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', fontSize: '14px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* Nombre del gremio */}
            <div>
              <label style={LABEL_STYLE}>Nombre de la clasificación <span style={{ color: '#f87171' }}>*</span></label>
              <input
                type="text"
                placeholder="Ej: Tecnología"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                required
                style={INPUT_STYLE}
              />
            </div>

            {/* Comisión base */}
            <div>
              <label style={LABEL_STYLE}>Comisión base (%) <span style={{ color: '#f87171' }}>*</span></label>
              <input
                type="number"
                placeholder="Ej: 10"
                min="0"
                step="0.01"
                value={comision}
                onChange={e => setComision(e.target.value)}
                required
                style={INPUT_STYLE}
              />
            </div>

            {/* Subgremios */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <label style={{ ...LABEL_STYLE, marginBottom: 0 }}>Subclasificaciones</label>
                <button
                  type="button"
                  onClick={addSubgremio}
                  style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.4)', borderRadius: '6px', color: '#a5b4fc', fontSize: '13px', padding: '5px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                  Agregar
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {subgremios.map((sub, i) => (
                  <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder={`Subclasificación ${i + 1}`}
                      value={sub}
                      onChange={e => updateSubgremio(i, e.target.value)}
                      style={{ ...INPUT_STYLE, flex: 1 }}
                    />
                    {subgremios.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSubgremio(i)}
                        title="Eliminar"
                        style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: '#f87171', padding: '10px', cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6l-1 14H6L5 6"/>
                          <path d="M10 11v6M14 11v6"/>
                          <path d="M9 6V4h6v2"/>
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {subgremios.every(s => !s.trim()) && (
                <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>
                  Las subclasificaciones son opcionales. Puedes dejarlas vacías o agregarlas ahora.
                </p>
              )}
            </div>

            {/* Botones */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => navigate(ROUTES.ADMIN_GREMIOS)}
                style={{ flex: 1, padding: '11px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
              >
                {loading ? 'Creando...' : 'Crear clasificación'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
