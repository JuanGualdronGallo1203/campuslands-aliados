import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { getAliadoPerfil } from '../../../services/aliado.service'
import {
  listarReferidos,
  crearReferido,
  toggleSeguimiento,
  actualizarComentario,
  type Referido,
  type ReferidoFormData,
} from '../../../services/referidos.service'

const PAGE_SIZE = 50

const initialForm: ReferidoFormData = {
  nombre: '', apellido: '', telefono: '',
  fecha_nacimiento: '', interes: '', trazabilidad: '', jornada_interes: '', comentarios: '',
}

function calcularEdad(fechaNacimiento?: string): string {
  if (!fechaNacimiento) return '—'
  const hoy = new Date()
  const nac = new Date(fechaNacimiento)
  const edad = hoy.getFullYear() - nac.getFullYear()
  const cumpleEsteAnio = hoy.getMonth() > nac.getMonth() ||
    (hoy.getMonth() === nac.getMonth() && hoy.getDate() >= nac.getDate())
  return `${cumpleEsteAnio ? edad : edad - 1} años`
}

export default function ReferidosList() {
  const { user } = useAuth()
  const [codigoAliado, setCodigoAliado] = useState<string | null>(null)
  const [referidos, setReferidos] = useState<Referido[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<ReferidoFormData>(initialForm)
  const [saving, setSaving] = useState(false)
  const [editingComentario, setEditingComentario] = useState<number | null>(null)
  const [comentarioTemp, setComentarioTemp] = useState('')

  const totalPages = Math.ceil(total / PAGE_SIZE)

  // Cargar perfil del aliado
  useEffect(() => {
    if (!user?.id) return
    getAliadoPerfil(user.id).then(({ data }) => {
      if (data?.codigo_aliado) setCodigoAliado(data.codigo_aliado)
    })
  }, [user])

  const cargar = useCallback(async () => {
    if (!codigoAliado) return
    setLoading(true)
    const { data, error } = await listarReferidos(codigoAliado, page, search)
    if (error) setError(error)
    else { setReferidos(data?.data ?? []); setTotal(data?.total ?? 0) }
    setLoading(false)
  }, [codigoAliado, page, search])

  useEffect(() => { cargar() }, [cargar])

  // Resetear página al buscar
  useEffect(() => { setPage(0) }, [search])

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault()
    if (!codigoAliado) return
    setSaving(true)
    const { error } = await crearReferido(form, codigoAliado)
    setSaving(false)
    if (error) { setError(error); return }
    setShowModal(false)
    setForm(initialForm)
    cargar()
  }

  async function handleToggleSeguimiento(r: Referido) {
    await toggleSeguimiento(r.id, !r.seguimiento)
    setReferidos(prev => prev.map(x => x.id === r.id ? { ...x, seguimiento: !x.seguimiento } : x))
  }

  async function handleGuardarComentario(id: number) {
    await actualizarComentario(id, comentarioTemp)
    setReferidos(prev => prev.map(x => x.id === id ? { ...x, comentarios: comentarioTemp } : x))
    setEditingComentario(null)
  }

  const inputStyle = {
    width: '100%', background: '#111218', border: '1px solid #2e3040',
    borderRadius: '8px', padding: '10px 12px', fontSize: '14px',
    color: '#f3f4f6', outline: 'none', boxSizing: 'border-box' as const,
  }
  const labelStyle = { display: 'block', fontSize: '13px', color: '#d1d5db', marginBottom: '5px', fontWeight: 500 }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Mis referidos</h1>
          <p>{total} referido{total !== 1 ? 's' : ''} en total</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          style={{ padding: '9px 18px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 500, cursor: 'pointer' }}
        >
          + Agregar referido
        </button>
      </div>

      <div className="admin-content">
        {/* Buscador */}
        <input
          type="text"
          placeholder="Buscar por nombre o apellido..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ ...inputStyle, marginBottom: '16px', maxWidth: '320px' }}
        />

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando referidos...</p>
        ) : referidos.length === 0 ? (
          <p style={{ color: '#6b7280' }}>No hay referidos aún.</p>
        ) : (
          <>
            <div style={{ background: '#1a1c25', borderRadius: '12px', overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e2030' }}>
                    {['Nombre', 'Edad', 'Interés', 'Trazabilidad', 'Jornada', 'Seguimiento', 'Comentarios'].map(h => (
                      <th key={h} style={{ padding: '13px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {referidos.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #1e2030' }}>
                      <td style={{ padding: '13px 14px', color: '#f3f4f6', fontSize: '14px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {r.nombre} {r.apellido}
                      </td>
                      <td style={{ padding: '13px 14px', color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>
                        {calcularEdad(r.fecha_nacimiento)}
                      </td>
                      <td style={{ padding: '13px 14px', fontSize: '13px', color: '#9ca3af' }}>{r.interes ?? '—'}</td>
                      <td style={{ padding: '13px 14px', fontSize: '13px', color: '#9ca3af' }}>{r.trazabilidad ?? '—'}</td>
                      <td style={{ padding: '13px 14px', fontSize: '13px', color: '#9ca3af' }}>{r.jornada_interes ?? '—'}</td>
                      <td style={{ padding: '13px 14px' }}>
                        <button
                          onClick={() => handleToggleSeguimiento(r)}
                          style={{
                            padding: '4px 12px', borderRadius: '20px', border: 'none',
                            fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                            background: r.seguimiento ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
                            color: r.seguimiento ? '#6ee7b7' : '#9ca3af',
                          }}
                        >
                          {r.seguimiento ? 'Sí' : 'No'}
                        </button>
                      </td>
                      <td style={{ padding: '13px 14px', minWidth: '180px' }}>
                        {editingComentario === r.id ? (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              value={comentarioTemp}
                              onChange={e => setComentarioTemp(e.target.value)}
                              style={{ ...inputStyle, padding: '5px 8px', fontSize: '13px' }}
                              autoFocus
                            />
                            <button onClick={() => handleGuardarComentario(r.id)} style={{ padding: '4px 10px', background: '#6366f1', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '12px', cursor: 'pointer' }}>✓</button>
                            <button onClick={() => setEditingComentario(null)} style={{ padding: '4px 10px', background: '#232530', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '12px', cursor: 'pointer' }}>✕</button>
                          </div>
                        ) : (
                          <span
                            onClick={() => { setEditingComentario(r.id); setComentarioTemp(r.comentarios ?? '') }}
                            style={{ color: r.comentarios ? '#9ca3af' : '#4b5163', fontSize: '13px', cursor: 'pointer', display: 'block', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                            title={r.comentarios ?? 'Click para agregar comentario'}
                          >
                            {r.comentarios || 'Agregar...'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '16px', justifyContent: 'flex-end' }}>
                <button
                  disabled={page === 0}
                  onClick={() => setPage(p => p - 1)}
                  style={{ padding: '7px 14px', background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '8px', color: page === 0 ? '#4b5163' : '#9ca3af', cursor: page === 0 ? 'not-allowed' : 'pointer', fontSize: '13px' }}
                >
                  ← Anterior
                </button>
                <span style={{ color: '#6b7280', fontSize: '13px' }}>
                  Página {page + 1} de {totalPages}
                </span>
                <button
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage(p => p + 1)}
                  style={{ padding: '7px 14px', background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '8px', color: page >= totalPages - 1 ? '#4b5163' : '#9ca3af', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', fontSize: '13px' }}
                >
                  Siguiente →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Modal agregar referido ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '20px' }}>
          <div style={{ background: '#1a1c25', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ color: '#fff', fontSize: '18px', fontWeight: 600, margin: 0 }}>Agregar referido</h3>
              <button onClick={() => { setShowModal(false); setForm(initialForm) }} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✕</button>
            </div>

            <form onSubmit={handleCrear} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Campos obligatorios */}
              <p style={{ color: '#6366f1', fontSize: '12px', fontWeight: 600, margin: '0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Datos obligatorios</p>
              {[
                { name: 'nombre', label: 'Nombre', type: 'text', required: true },
                { name: 'apellido', label: 'Apellido', type: 'text', required: true },
                { name: 'telefono', label: 'Teléfono', type: 'text', required: true },
              ].map(f => (
                <div key={f.name}>
                  <label style={labelStyle}>{f.label}</label>
                  <input
                    name={f.name}
                    type={f.type}
                    value={form[f.name as keyof ReferidoFormData] ?? ''}
                    onChange={e => setForm(prev => ({ ...prev, [f.name]: e.target.value }))}
                    required={f.required}
                    style={inputStyle}
                  />
                </div>
              ))}

              {/* Campos opcionales */}
              <p style={{ color: '#4b5163', fontSize: '12px', fontWeight: 600, margin: '4px 0 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Opcional</p>
              {[
                { name: 'fecha_nacimiento', label: 'Fecha de nacimiento', type: 'date' },
                { name: 'interes', label: 'Interés', type: 'text' },
                { name: 'trazabilidad', label: 'Trazabilidad', type: 'text' },
                { name: 'jornada_interes', label: 'Jornada de interés', type: 'text' },
                { name: 'comentarios', label: 'Comentarios', type: 'text' },
              ].map(f => (
                <div key={f.name}>
                  <label style={labelStyle}>{f.label}</label>
                  <input
                    name={f.name}
                    type={f.type}
                    value={form[f.name as keyof ReferidoFormData] ?? ''}
                    onChange={e => setForm(prev => ({ ...prev, [f.name]: e.target.value }))}
                    style={inputStyle}
                  />
                </div>
              ))}

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => { setShowModal(false); setForm(initialForm) }}
                  style={{ flex: 1, padding: '11px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" disabled={saving}
                  style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer', opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'Guardando...' : 'Agregar referido'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
