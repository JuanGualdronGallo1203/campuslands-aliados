import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  listarGremiosAdmin,
  eliminarGremio,
  agregarSubgremio,
  eliminarSubgremio,
  actualizarComisionGremio,
  type GremioData,
} from '../../../services/gremio.service'
import { ROUTES } from '../../../constants/routes'

export default function GremiosList() {
  const navigate = useNavigate()
  const [gremios, setGremios] = useState<GremioData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Estado para agregar subgremio inline
  const [addingSubgremio, setAddingSubgremio] = useState<number | null>(null)
  const [nuevoSubgremio, setNuevoSubgremio] = useState('')
  const [savingSubgremio, setSavingSubgremio] = useState(false)

  // Estado para editar comisión inline
  const [editandoComision, setEditandoComision] = useState<number | null>(null)
  const [nuevaComision, setNuevaComision] = useState('')
  const [savingComision, setSavingComision] = useState(false)

  // Confirmación de eliminación
  const [confirmDeleteGremio, setConfirmDeleteGremio] = useState<number | null>(null)

  async function cargar() {
    setLoading(true)
    const { data, error } = await listarGremiosAdmin()
    setLoading(false)
    if (error) { setError(error); return }
    setGremios(data ?? [])
  }

  useEffect(() => { cargar() }, [])

  async function handleEliminarGremio(id: number) {
    const { error } = await eliminarGremio(id)
    if (error) { alert('Error al eliminar: ' + error); return }
    setConfirmDeleteGremio(null)
    setGremios(prev => prev.filter(g => g.id !== id))
  }

  async function handleAgregarSubgremio(gremioId: number) {
    if (!nuevoSubgremio.trim()) return
    setSavingSubgremio(true)
    const { data, error } = await agregarSubgremio(nuevoSubgremio.trim(), gremioId)
    setSavingSubgremio(false)
    if (error) { alert('Error: ' + error); return }
    setGremios(prev => prev.map(g =>
      g.id === gremioId ? { ...g, subgremios: [...g.subgremios, data!] } : g
    ))
    setNuevoSubgremio('')
    setAddingSubgremio(null)
  }

  async function handleEliminarSubgremio(subId: number, gremioId: number) {
    const { error } = await eliminarSubgremio(subId)
    if (error) { alert('Error: ' + error); return }
    setGremios(prev => prev.map(g =>
      g.id === gremioId
        ? { ...g, subgremios: g.subgremios.filter(s => s.id !== subId) }
        : g
    ))
  }

  async function handleGuardarComision(gremioId: number) {
    const val = parseFloat(nuevaComision)
    if (isNaN(val) || val < 0) { alert('Ingresa un valor válido'); return }
    setSavingComision(true)
    const { error } = await actualizarComisionGremio(gremioId, val)
    setSavingComision(false)
    if (error) { alert('Error: ' + error); return }
    setGremios(prev => prev.map(g => g.id === gremioId ? { ...g, comision_base: val } : g))
    setEditandoComision(null)
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Clasificaciones</h1>
          <p>Administra las clasificaciones y sus subclasificaciones</p>
        </div>
        <button
          onClick={() => navigate(ROUTES.ADMIN_GREMIOS_NUEVO)}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, padding: '10px 20px', cursor: 'pointer' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Nueva clasificación
        </button>
      </div>

      <div className="admin-content">
        {loading && (
          <div style={{ color: '#9ca3af', fontSize: '14px', padding: '40px 0', textAlign: 'center' }}>
            Cargando clasificaciones...
          </div>
        )}

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {!loading && !error && gremios.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#6b7280' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '12px', opacity: 0.5 }}>
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
            </svg>
            <p style={{ fontSize: '15px', marginBottom: '4px' }}>No hay clasificaciones registradas</p>
            <p style={{ fontSize: '13px' }}>Crea la primera clasificación usando el botón de arriba</p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {gremios.map(gremio => (
            <div
              key={gremio.id}
              style={{ background: '#13151e', border: '1px solid #2e3040', borderRadius: '12px', overflow: 'hidden' }}
            >
              {/* Header del gremio */}
              <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                      <circle cx="9" cy="7" r="4"/>
                      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
                    </svg>
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#f3f4f6' }}>
                      {gremio.nombre_gremio}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                      {editandoComision === gremio.id ? (
                        <>
                          <input
                            type="number"
                            value={nuevaComision}
                            onChange={e => setNuevaComision(e.target.value)}
                            min="0"
                            step="0.01"
                            style={{ background: '#1a1c25', border: '1px solid #6366f1', borderRadius: '5px', padding: '3px 8px', fontSize: '13px', color: '#f3f4f6', width: '80px', outline: 'none' }}
                            autoFocus
                            onKeyDown={e => { if (e.key === 'Enter') handleGuardarComision(gremio.id); if (e.key === 'Escape') setEditandoComision(null) }}
                          />
                          <span style={{ fontSize: '12px', color: '#9ca3af' }}>%</span>
                          <button onClick={() => handleGuardarComision(gremio.id)} disabled={savingComision} style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.4)', borderRadius: '4px', color: '#a5b4fc', fontSize: '12px', padding: '3px 8px', cursor: 'pointer' }}>
                            {savingComision ? '...' : 'Guardar'}
                          </button>
                          <button onClick={() => setEditandoComision(null)} style={{ background: 'transparent', border: 'none', color: '#6b7280', fontSize: '12px', cursor: 'pointer' }}>
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <span style={{ fontSize: '13px', color: '#a5b4fc', background: 'rgba(99,102,241,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                            {gremio.comision_base}% comisión
                          </span>
                          <button
                            onClick={() => { setEditandoComision(gremio.id); setNuevaComision(String(gremio.comision_base)) }}
                            title="Editar comisión"
                            style={{ background: 'transparent', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Acciones del gremio */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => { setAddingSubgremio(addingSubgremio === gremio.id ? null : gremio.id); setNuevoSubgremio('') }}
                    style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '7px', color: '#a5b4fc', fontSize: '13px', padding: '7px 13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                    Subclasificación
                  </button>
                  {confirmDeleteGremio === gremio.id ? (
                    <>
                      <button onClick={() => handleEliminarGremio(gremio.id)} style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '7px', color: '#f87171', fontSize: '13px', padding: '7px 13px', cursor: 'pointer' }}>
                        Confirmar
                      </button>
                      <button onClick={() => setConfirmDeleteGremio(null)} style={{ background: 'transparent', border: '1px solid #2e3040', borderRadius: '7px', color: '#9ca3af', fontSize: '13px', padding: '7px 13px', cursor: 'pointer' }}>
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteGremio(gremio.id)}
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '7px', color: '#f87171', fontSize: '13px', padding: '7px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                      title="Eliminar clasificación"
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
              </div>

              {/* Subgremios */}
              {(gremio.subgremios.length > 0 || addingSubgremio === gremio.id) && (
                <div style={{ borderTop: '1px solid #2e3040', padding: '12px 20px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  {gremio.subgremios.map(sub => (
                    <div
                      key={sub.id}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '6px', padding: '5px 10px' }}
                    >
                      <span style={{ fontSize: '13px', color: '#d1d5db' }}>{sub.nombre_subgremio}</span>
                      <button
                        onClick={() => handleEliminarSubgremio(sub.id, gremio.id)}
                        title="Eliminar subclasificación"
                        style={{ background: 'transparent', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0', display: 'flex', alignItems: 'center', lineHeight: 1 }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                        </svg>
                      </button>
                    </div>
                  ))}

                  {/* Input inline para agregar subgremio */}
                  {addingSubgremio === gremio.id && (
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="text"
                        placeholder="Nombre de la subclasificación"
                        value={nuevoSubgremio}
                        onChange={e => setNuevoSubgremio(e.target.value)}
                        autoFocus
                        onKeyDown={e => { if (e.key === 'Enter') handleAgregarSubgremio(gremio.id); if (e.key === 'Escape') setAddingSubgremio(null) }}
                        style={{ background: '#1a1c25', border: '1px solid #6366f1', borderRadius: '6px', padding: '6px 10px', fontSize: '13px', color: '#f3f4f6', outline: 'none', width: '180px' }}
                      />
                      <button
                        onClick={() => handleAgregarSubgremio(gremio.id)}
                        disabled={savingSubgremio || !nuevoSubgremio.trim()}
                        style={{ background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '13px', padding: '6px 12px', cursor: 'pointer', opacity: !nuevoSubgremio.trim() ? 0.5 : 1 }}
                      >
                        {savingSubgremio ? '...' : 'Agregar'}
                      </button>
                      <button
                        onClick={() => { setAddingSubgremio(null); setNuevoSubgremio('') }}
                        style={{ background: 'transparent', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '13px', padding: '6px 10px', cursor: 'pointer' }}
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
