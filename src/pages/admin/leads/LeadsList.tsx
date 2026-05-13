import { useEffect, useRef, useState } from 'react'
import { listarTodosLosLeads, actualizarComercialLead } from '../../../services/leads.service'
import { listarComerciales } from '../../../services/comerciales.service'
import type { Lead, Comercial } from '../../../types'

const BADGE: Record<string, { bg: string; color: string }> = {
  default: { bg: 'rgba(99,102,241,0.15)', color: '#818cf8' },
}

function Badge({ text }: { text?: string }) {
  if (!text) return <span style={{ color: '#4b5163' }}>—</span>
  const style = BADGE.default
  return (
    <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: style.bg, color: style.color }}>
      {text}
    </span>
  )
}

const selectStyle: React.CSSProperties = {
  background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '8px',
  padding: '9px 14px', fontSize: '14px', color: '#f3f4f6', outline: 'none',
  width: '100%', boxSizing: 'border-box',
}

export default function LeadsList() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(0)
  const PAGE_SIZE = 6

  // Modal editar comercial
  const [showModal, setShowModal] = useState(false)
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [comerciales, setComerciales] = useState<Comercial[]>([])
  const [nuevoComercialId, setNuevoComercialId] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  function cargarLeads() {
    setLoading(true)
    listarTodosLosLeads().then(({ data, error }) => {
      if (error) setError(error)
      else setLeads(data ?? [])
      setLoading(false)
    })
  }

  useEffect(() => { cargarLeads() }, [])

  useEffect(() => {
    if (!showModal) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') cerrarModal() }
    function onClick(e: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) cerrarModal()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick) }
  }, [showModal])

  function abrirModal(lead: Lead) {
    setSelectedLead(lead)
    setNuevoComercialId(lead.comercial ? String(lead.comercial.id) : '')
    setModalError(null)
    setShowModal(true)
    if (comerciales.length === 0) {
      listarComerciales().then(({ data }) => setComerciales((data ?? []).filter(c => c.activo)))
    }
  }

  function cerrarModal() {
    setShowModal(false)
    setModalError(null)
    setSelectedLead(null)
  }

  async function handleGuardar() {
    if (!nuevoComercialId) { setModalError('Debes seleccionar un comercial.'); return }
    if (!selectedLead) return
    setGuardando(true)
    setModalError(null)
    const { error } = await actualizarComercialLead(selectedLead.id, Number(nuevoComercialId))
    setGuardando(false)
    if (error) { setModalError(error); return }
    cerrarModal()
    cargarLeads()
  }

  const filtered = leads.filter(l => {
    const q = search.toLowerCase()
    return (
      l.referido?.nombre?.toLowerCase().includes(q) ||
      l.referido?.apellido?.toLowerCase().includes(q) ||
      l.comercial?.nombre?.toLowerCase().includes(q)
    )
  })

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginados = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Leads</h1>
          <p>Todos los leads de todos los comerciales</p>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                placeholder="Buscar por nombre o comercial..."
                value={search}
                onChange={e => { setSearch(e.target.value); setCurrentPage(0) }}
                style={{
                  width: '100%', background: '#111218',
                  border: '1px solid #2e3040', borderRadius: '8px',
                  padding: '10px 14px 10px 38px', fontSize: '14px', color: '#f3f4f6',
                  outline: 'none', boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
              />
              <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando leads...</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: '#6b7280' }}>{search ? 'Sin resultados.' : 'No hay leads registrados aún.'}</p>
        ) : (
          <div style={{ background: '#1a1c25', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e2030' }}>
                    {['Referido', 'Interés', 'Trazabilidad', 'Jornada', 'Comercial', 'Fecha', ''].map(h => (
                      <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginados.map(lead => (
                    <tr key={lead.id} style={{ borderBottom: '1px solid #1e2030' }}>
                      <td data-label="Referido" style={{ padding: '14px 16px', color: '#f3f4f6', fontSize: '14px', fontWeight: 500 }}>
                        {lead.referido?.nombre} {lead.referido?.apellido}
                      </td>
                      <td data-label="Interés" style={{ padding: '14px 16px' }}>
                        <Badge text={lead.referido?.interes} />
                      </td>
                      <td data-label="Trazabilidad" style={{ padding: '14px 16px' }}>
                        <Badge text={lead.referido?.trazabilidad} />
                      </td>
                      <td data-label="Jornada" style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '13px' }}>
                        {lead.referido?.jornada_interes ?? '—'}
                      </td>
                      <td data-label="Comercial" style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '14px' }}>
                        {lead.comercial ? `${lead.comercial.nombre} ${lead.comercial.apellido ?? ''}` : (
                          <span style={{ color: '#4b5163' }}>Sin asignar</span>
                        )}
                      </td>
                      <td data-label="Fecha" style={{ padding: '14px 16px', color: '#6b7280', fontSize: '13px', whiteSpace: 'nowrap' }}>
                        {lead.fecha_creacion ? new Date(lead.fecha_creacion).toLocaleDateString('es-CO') : '—'}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {lead.referido?.contactado ? (
                          <span title="No se puede cambiar: el referido ya fue contactado" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(107,114,128,0.08)', border: '1px solid rgba(107,114,128,0.2)', borderRadius: '7px', padding: '6px 10px', color: '#4b5163', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', cursor: 'not-allowed' }}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                              <path d="M7 11V7a5 5 0 0110 0v4"/>
                            </svg>
                            Contactado
                          </span>
                        ) : (
                          <button
                            onClick={() => abrirModal(lead)}
                            title="Cambiar comercial"
                            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', borderRadius: '7px', padding: '6px 10px', color: '#818cf8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap' }}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                              <circle cx="9" cy="7" r="4"/>
                              <path d="M23 21v-2a4 4 0 00-3-3.87"/>
                              <path d="M16 3.13a4 4 0 010 7.75"/>
                            </svg>
                            Comercial
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* ── Paginación ── */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid #1e2030', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '13px', color: '#4b5163' }}>
                {filtered.length} lead{filtered.length !== 1 ? 's' : ''} en total
              </span>
              {totalPages > 1 && (() => {
                const maxVisible = 5
                const half = Math.floor(maxVisible / 2)
                let start = Math.max(0, currentPage - half)
                let end = Math.min(totalPages, start + maxVisible)
                if (end - start < maxVisible) start = Math.max(0, end - maxVisible)
                const pageNums = Array.from({ length: end - start }, (_, i) => start + i)
                return (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button onClick={() => setCurrentPage(p => Math.max(0, p - 1))} disabled={currentPage === 0}
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: currentPage === 0 ? 'not-allowed' : 'pointer', background: currentPage === 0 ? 'transparent' : 'rgba(99,102,241,0.12)', border: currentPage === 0 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: currentPage === 0 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                      ← Anterior
                    </button>
                    {pageNums.map(n => (
                      <button key={n} onClick={() => setCurrentPage(n)}
                        style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: n === currentPage ? 'default' : 'pointer', minWidth: '36px', background: n === currentPage ? 'linear-gradient(135deg, #6366f1, #7c3aed)' : 'rgba(99,102,241,0.08)', border: n === currentPage ? 'none' : '1px solid rgba(99,102,241,0.3)', color: n === currentPage ? '#fff' : '#818cf8', transition: 'all 0.2s' }}>
                        {n + 1}
                      </button>
                    ))}
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))} disabled={currentPage >= totalPages - 1}
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: currentPage >= totalPages - 1 ? 'not-allowed' : 'pointer', background: currentPage >= totalPages - 1 ? 'transparent' : 'rgba(99,102,241,0.12)', border: currentPage >= totalPages - 1 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: currentPage >= totalPages - 1 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                      Siguiente →
                    </button>
                  </div>
                )
              })()}
            </div>
          </div>
        )}
      </div>

      {/* ── Modal cambiar comercial ── */}
      {showModal && selectedLead && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div ref={modalRef} style={{ background: '#13141c', border: '1px solid #2e3040', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', color: '#f3f4f6', fontWeight: 600 }}>Cambiar Comercial</h2>
              <button onClick={cerrarModal} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <p style={{ margin: '0 0 20px', fontSize: '13px', color: '#6b7280' }}>
              Referido: <span style={{ color: '#9ca3af' }}>{selectedLead.referido?.nombre} {selectedLead.referido?.apellido}</span>
            </p>

            {modalError && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '14px' }}>
                {modalError}
              </div>
            )}

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                Comercial asignado
              </label>
              <select value={nuevoComercialId} onChange={e => setNuevoComercialId(e.target.value)} style={selectStyle}>
                <option value="">Seleccionar comercial...</option>
                {comerciales.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} {c.apellido ?? ''}{c.solo_asignacion_manual ? ' (solo asignación manual)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={cerrarModal}
                style={{ background: '#1e2030', border: '1px solid #2e3040', borderRadius: '8px', padding: '9px 18px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleGuardar}
                disabled={guardando}
                style={{ background: guardando ? '#4338ca' : '#6366f1', border: 'none', borderRadius: '8px', padding: '9px 20px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: guardando ? 'default' : 'pointer' }}
              >
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
