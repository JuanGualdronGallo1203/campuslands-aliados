import { useEffect, useState } from 'react'
import {
  listarGruposAdmin,
  crearGrupo,
  actualizarNombreGrupo,
  eliminarGrupo,
  listarAliadosSinGrupo,
  asignarAliadoGrupo,
  removerAliadoDeGrupo,
  asignarLiderGrupo,
  quitarLiderGrupo,
  type GrupoAdmin,
  type AliadoSinGrupo,
} from '../../../services/grupo.service'

export default function GruposAdminList() {
  const [grupos, setGrupos] = useState<GrupoAdmin[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Crear grupo
  const [creando, setCreando] = useState(false)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [savingCrear, setSavingCrear] = useState(false)

  // Editar nombre inline
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [editNombre, setEditNombre] = useState('')
  const [savingEditar, setSavingEditar] = useState(false)

  // Confirmar eliminación
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  // Agregar miembro
  const [agregandoEnGrupo, setAgregandoEnGrupo] = useState<number | null>(null)
  const [aliadosSinGrupo, setAliadosSinGrupo] = useState<AliadoSinGrupo[]>([])
  const [busquedaAliado, setBusquedaAliado] = useState('')
  const [savingMiembro, setSavingMiembro] = useState(false)

  async function cargar() {
    setLoading(true)
    const { data, error } = await listarGruposAdmin()
    setLoading(false)
    if (error) { setError(error); return }
    setGrupos(data ?? [])
  }

  useEffect(() => { cargar() }, [])

  async function handleCrearGrupo() {
    if (!nuevoNombre.trim()) return
    setSavingCrear(true)
    const { data, error } = await crearGrupo(nuevoNombre.trim())
    setSavingCrear(false)
    if (error) { alert('Error: ' + error); return }
    setGrupos(prev => [...prev, data!].sort((a, b) => a.grupo_nombre.localeCompare(b.grupo_nombre)))
    setNuevoNombre('')
    setCreando(false)
  }

  async function handleActualizarNombre(id: number) {
    if (!editNombre.trim()) return
    setSavingEditar(true)
    const { error } = await actualizarNombreGrupo(id, editNombre.trim())
    setSavingEditar(false)
    if (error) { alert('Error: ' + error); return }
    setGrupos(prev => prev.map(g => g.id === id ? { ...g, grupo_nombre: editNombre.trim() } : g))
    setEditandoId(null)
  }

  async function handleEliminarGrupo(id: number) {
    const { error } = await eliminarGrupo(id)
    if (error) { alert('Error al eliminar: ' + error); return }
    setConfirmDeleteId(null)
    setGrupos(prev => prev.filter(g => g.id !== id))
  }

  async function abrirAgregador(grupoId: number) {
    if (agregandoEnGrupo === grupoId) { setAgregandoEnGrupo(null); return }
    setBusquedaAliado('')
    const { data } = await listarAliadosSinGrupo()
    setAliadosSinGrupo(data ?? [])
    setAgregandoEnGrupo(grupoId)
  }

  async function handleAgregarMiembro(grupoId: number, aliadoId: number) {
    setSavingMiembro(true)
    const { error } = await asignarAliadoGrupo(aliadoId, grupoId)
    setSavingMiembro(false)
    if (error) { alert('Error: ' + error); return }

    const aliado = aliadosSinGrupo.find(a => a.id === aliadoId)!
    setGrupos(prev => prev.map(g =>
      g.id === grupoId
        ? { ...g, miembros: [...g.miembros, { id: aliado.id, nombre: aliado.nombre, apellido: aliado.apellido, lider_grupo: false }] }
        : g
    ))
    setAliadosSinGrupo(prev => prev.filter(a => a.id !== aliadoId))
    setBusquedaAliado('')
  }

  async function handleRemoverMiembro(grupoId: number, aliadoId: number) {
    const { error } = await removerAliadoDeGrupo(aliadoId)
    if (error) { alert('Error: ' + error); return }
    setGrupos(prev => prev.map(g =>
      g.id === grupoId
        ? { ...g, miembros: g.miembros.filter(m => m.id !== aliadoId) }
        : g
    ))
  }

  async function handleAsignarLider(grupoId: number, aliadoId: number) {
    const { error } = await asignarLiderGrupo(grupoId, aliadoId)
    if (error) { alert('Error: ' + error); return }
    setGrupos(prev => prev.map(g =>
      g.id === grupoId
        ? { ...g, miembros: g.miembros.map(m => ({ ...m, lider_grupo: m.id === aliadoId })) }
        : g
    ))
  }

  async function handleQuitarLider(grupoId: number, aliadoId: number) {
    const { error } = await quitarLiderGrupo(aliadoId)
    if (error) { alert('Error: ' + error); return }
    setGrupos(prev => prev.map(g =>
      g.id === grupoId
        ? { ...g, miembros: g.miembros.map(m => m.id === aliadoId ? { ...m, lider_grupo: false } : m) }
        : g
    ))
  }

  const aliadosFiltrados = aliadosSinGrupo.filter(a => {
    const q = busquedaAliado.toLowerCase()
    return a.nombre.toLowerCase().includes(q) || (a.apellido ?? '').toLowerCase().includes(q)
  })

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Grupos</h1>
          <p>Administra los grupos del concurso de referidos</p>
        </div>
        <button
          onClick={() => { setCreando(true); setNuevoNombre('') }}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, padding: '10px 20px', cursor: 'pointer' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Nuevo grupo
        </button>
      </div>

      <div className="admin-content">

        {/* Form crear grupo inline */}
        {creando && (
          <div style={{ background: '#13151e', border: '1px solid #6366f1', borderRadius: '12px', padding: '16px 20px', marginBottom: '16px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Nombre del grupo"
              value={nuevoNombre}
              onChange={e => setNuevoNombre(e.target.value)}
              autoFocus
              onKeyDown={e => { if (e.key === 'Enter') handleCrearGrupo(); if (e.key === 'Escape') setCreando(false) }}
              style={{ flex: 1, minWidth: '200px', background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '8px', padding: '9px 14px', fontSize: '14px', color: '#f3f4f6', outline: 'none' }}
            />
            <button
              onClick={handleCrearGrupo}
              disabled={savingCrear || !nuevoNombre.trim()}
              style={{ background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, padding: '9px 18px', cursor: 'pointer', opacity: !nuevoNombre.trim() ? 0.5 : 1 }}
            >
              {savingCrear ? 'Creando...' : 'Crear'}
            </button>
            <button
              onClick={() => setCreando(false)}
              style={{ background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', padding: '9px 14px', cursor: 'pointer' }}
            >
              Cancelar
            </button>
          </div>
        )}

        {loading && (
          <div style={{ color: '#9ca3af', fontSize: '14px', padding: '40px 0', textAlign: 'center' }}>
            Cargando grupos...
          </div>
        )}

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {!loading && !error && grupos.length === 0 && !creando && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#6b7280' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '12px', opacity: 0.5 }}>
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
            </svg>
            <p style={{ fontSize: '15px', marginBottom: '4px' }}>No hay grupos creados</p>
            <p style={{ fontSize: '13px' }}>Crea el primer grupo usando el botón de arriba</p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {grupos.map(grupo => (
            <div
              key={grupo.id}
              style={{ background: '#13151e', border: '1px solid #2e3040', borderRadius: '12px', overflow: 'hidden' }}
            >
              {/* Header del grupo */}
              <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0 }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                      <circle cx="9" cy="7" r="4"/>
                      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
                    </svg>
                  </div>

                  <div style={{ minWidth: 0 }}>
                    {editandoId === grupo.id ? (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          value={editNombre}
                          onChange={e => setEditNombre(e.target.value)}
                          autoFocus
                          onKeyDown={e => { if (e.key === 'Enter') handleActualizarNombre(grupo.id); if (e.key === 'Escape') setEditandoId(null) }}
                          style={{ background: '#1a1c25', border: '1px solid #6366f1', borderRadius: '6px', padding: '5px 10px', fontSize: '15px', color: '#f3f4f6', outline: 'none', width: '180px' }}
                        />
                        <button onClick={() => handleActualizarNombre(grupo.id)} disabled={savingEditar} style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.4)', borderRadius: '6px', color: '#a5b4fc', fontSize: '13px', padding: '5px 10px', cursor: 'pointer' }}>
                          {savingEditar ? '...' : 'Guardar'}
                        </button>
                        <button onClick={() => setEditandoId(null)} style={{ background: 'transparent', border: 'none', color: '#6b7280', fontSize: '13px', cursor: 'pointer' }}>Cancelar</button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#f3f4f6', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {grupo.grupo_nombre}
                        </h3>
                        <button
                          onClick={() => { setEditandoId(grupo.id); setEditNombre(grupo.grupo_nombre) }}
                          title="Editar nombre"
                          style={{ background: 'transparent', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center', flexShrink: 0 }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                      </div>
                    )}
                    <span style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px', display: 'block' }}>
                      {grupo.miembros.length} {grupo.miembros.length === 1 ? 'integrante' : 'integrantes'}
                    </span>
                  </div>
                </div>

                {/* Acciones */}
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button
                    onClick={() => abrirAgregador(grupo.id)}
                    style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '7px', color: '#a5b4fc', fontSize: '13px', padding: '7px 13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                    Aliado
                  </button>

                  {confirmDeleteId === grupo.id ? (
                    <>
                      <button onClick={() => handleEliminarGrupo(grupo.id)} style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '7px', color: '#f87171', fontSize: '13px', padding: '7px 13px', cursor: 'pointer' }}>
                        Confirmar
                      </button>
                      <button onClick={() => setConfirmDeleteId(null)} style={{ background: 'transparent', border: '1px solid #2e3040', borderRadius: '7px', color: '#9ca3af', fontSize: '13px', padding: '7px 13px', cursor: 'pointer' }}>
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(grupo.id)}
                      title="Eliminar grupo"
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '7px', color: '#f87171', fontSize: '13px', padding: '7px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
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

              {/* Sección miembros + agregador */}
              {(grupo.miembros.length > 0 || agregandoEnGrupo === grupo.id) && (
                <div style={{ borderTop: '1px solid #2e3040', padding: '12px 20px' }}>

                  {/* Tags de miembros */}
                  {grupo.miembros.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: agregandoEnGrupo === grupo.id ? '12px' : '0' }}>
                      {grupo.miembros.map(m => (
                        <div
                          key={m.id}
                          style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#1a1c25', border: `1px solid ${m.lider_grupo ? 'rgba(251,191,36,0.4)' : '#2e3040'}`, borderRadius: '6px', padding: '5px 10px' }}
                        >
                          {m.lider_grupo && (
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1">
                              <path d="M2 4L3.89 16H20.1L22 4L16 9L12 2L8 9L2 4Z"/>
                            </svg>
                          )}
                          <span style={{ fontSize: '13px', color: m.lider_grupo ? '#fbbf24' : '#d1d5db' }}>
                            {m.nombre}{m.apellido ? ` ${m.apellido[0]}.` : ''}
                          </span>
                          {/* Asignar / quitar líder */}
                          {m.lider_grupo ? (
                            <button
                              onClick={() => handleQuitarLider(grupo.id, m.id)}
                              title="Quitar líder"
                              style={{ background: 'transparent', border: 'none', color: '#fbbf24', cursor: 'pointer', padding: '0 2px', display: 'flex', alignItems: 'center', lineHeight: 1 }}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1.5">
                                <path d="M2 4L3.89 16H20.1L22 4L16 9L12 2L8 9L2 4Z"/>
                              </svg>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleAsignarLider(grupo.id, m.id)}
                              title="Hacer líder"
                              style={{ background: 'transparent', border: 'none', color: '#4b5563', cursor: 'pointer', padding: '0 2px', display: 'flex', alignItems: 'center', lineHeight: 1 }}
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M2 4L3.89 16H20.1L22 4L16 9L12 2L8 9L2 4Z"/>
                              </svg>
                            </button>
                          )}
                          {/* Remover */}
                          <button
                            onClick={() => handleRemoverMiembro(grupo.id, m.id)}
                            title="Remover del grupo"
                            style={{ background: 'transparent', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0', display: 'flex', alignItems: 'center', lineHeight: 1 }}
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Buscador para agregar aliado */}
                  {agregandoEnGrupo === grupo.id && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder="Buscar aliado por nombre..."
                        value={busquedaAliado}
                        onChange={e => setBusquedaAliado(e.target.value)}
                        autoFocus
                        style={{ background: '#1a1c25', border: '1px solid #6366f1', borderRadius: '8px', padding: '8px 12px', fontSize: '13px', color: '#f3f4f6', outline: 'none', width: '100%', boxSizing: 'border-box' }}
                      />
                      {aliadosFiltrados.length === 0 ? (
                        <p style={{ color: '#6b7280', fontSize: '13px', margin: '4px 0' }}>
                          {busquedaAliado ? 'Sin resultados' : 'Todos los aliados ya tienen grupo'}
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '160px', overflowY: 'auto' }}>
                          {aliadosFiltrados.map(a => (
                            <button
                              key={a.id}
                              onClick={() => handleAgregarMiembro(grupo.id, a.id)}
                              disabled={savingMiembro}
                              style={{ background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '6px', color: '#d1d5db', fontSize: '13px', padding: '6px 12px', cursor: 'pointer', textAlign: 'left' }}
                            >
                              {a.nombre}{a.apellido ? ` ${a.apellido}` : ''}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        onClick={() => setAgregandoEnGrupo(null)}
                        style={{ alignSelf: 'flex-start', background: 'transparent', border: 'none', color: '#6b7280', fontSize: '13px', cursor: 'pointer', padding: 0 }}
                      >
                        Cerrar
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
