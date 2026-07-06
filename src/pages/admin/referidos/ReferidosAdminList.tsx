import { useEffect, useRef, useState } from 'react'
import {
  listarReferidosAdmin, crearReferido, actualizarReferido, eliminarReferido, toggleContactado,
  exportarTodosReferidosAdmin,
  type Referido, type ReferidoFormData,
} from '../../../services/referidos.service'
import { exportToExcel } from '../../../utils/excel.utils'
import { listarAliadosAdmin, type AliadoAdmin } from '../../../services/aliado.service'
import { listarComerciales } from '../../../services/comerciales.service'
import type { Comercial } from '../../../types'
import ImportarReferidosModal from './ImportarReferidosModal'
import { supabase } from '../../../lib/supabase'

const INTERESES = ['Interesado', 'No interesado', 'Indeciso', 'Pospuesto']
const PRIORIDADES = ['Baja', 'Media', 'Alta', 'VIP']
const JORNADAS = ['Diurna Presencial', 'Nocturna Presencial', 'Nocturna Virtual']

const PRIORIDAD_COLOR: Record<string, { bg: string; color: string }> = {
  VIP:   { bg: 'rgba(251,191,36,0.15)',  color: '#fbbf24' },
  Alta:  { bg: 'rgba(239,68,68,0.15)',   color: '#f87171' },
  Media: { bg: 'rgba(99,102,241,0.15)',  color: '#818cf8' },
  Baja:  { bg: 'rgba(107,114,128,0.15)', color: '#9ca3af' },
}

const INTERES_COLOR: Record<string, { bg: string; color: string }> = {
  Interesado:      { bg: 'rgba(16,185,129,0.15)',  color: '#6ee7b7' },
  'No interesado': { bg: 'rgba(239,68,68,0.15)',   color: '#f87171' },
  Indeciso:        { bg: 'rgba(245,158,11,0.15)',  color: '#fcd34d' },
  Pospuesto:       { bg: 'rgba(168,85,247,0.15)',  color: '#d8b4fe' },
}

function Badge({ text, map }: { text?: string; map: Record<string, { bg: string; color: string }> }) {
  if (!text) return <span style={{ color: '#4b5163' }}>—</span>
  const style = map[text] ?? { bg: 'rgba(99,102,241,0.15)', color: '#818cf8' }
  return (
    <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: style.bg, color: style.color, whiteSpace: 'nowrap' }}>
      {text}
    </span>
  )
}


const selectStyle: React.CSSProperties = {
  background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '8px',
  padding: '9px 14px', fontSize: '14px', color: '#f3f4f6', outline: 'none',
}

const inputStyle: React.CSSProperties = {
  ...selectStyle, width: '100%', boxSizing: 'border-box',
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '12px', color: '#6b7280',
  textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px',
}

const FORM_INIT: ReferidoFormData = {
  nombre: '', apellido: '', telefono: '', segundo_nombre: '',
  segund_apellido: '', edad: undefined, interes: '', jornada_interes: '',
  prioridad: '', comentarios: '', fecha_pospuesto: null, fecha_visita: null,
}

const PAGE_SIZE = 6
const HEADERS = ['Nombre', 'Apellido', 'Código / Nombre Aliado', 'Interés', 'Jornada', 'Teléfono', 'Edad', 'Prioridad', 'Contactado', 'Fecha visita', '']

type ModalMode = 'crear' | 'editar'

export default function ReferidosAdminList() {
  const [referidos, setReferidos] = useState<Referido[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [filtroInteres, setFiltroInteres] = useState('')
  const [filtroPrioridad, setFiltroPrioridad] = useState('')
  const [filtroContactado, setFiltroContactado] = useState<'' | 'true' | 'false'>('')

  // Modal
  const [showImportar, setShowImportar] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [modalMode, setModalMode] = useState<ModalMode>('crear')
  const [editId, setEditId] = useState<number | null>(null)
  const [aliados, setAliados] = useState<AliadoAdmin[]>([])
  const [comerciales, setComerciales] = useState<Comercial[]>([])
  const [codigoAliado, setCodigoAliado] = useState('')
  const [comercialId, setComercialId] = useState('')
  const [form, setForm] = useState<ReferidoFormData>(FORM_INIT)
  const [guardando, setGuardando] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [eliminandoId, setEliminandoId] = useState<number | null>(null)
  const [confirmEliminarId, setConfirmEliminarId] = useState<number | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const cargarReferidosRef = useRef(cargarReferidos)
  useEffect(() => {
    cargarReferidosRef.current = cargarReferidos
  }, [page, search, filtroInteres, filtroPrioridad, filtroContactado])

  function cargarReferidos() {
    setLoading(true)
    const contactadoVal =
      filtroContactado === 'true' ? true :
      filtroContactado === 'false' ? false : null
    listarReferidosAdmin(page, search, filtroInteres || undefined, contactadoVal, filtroPrioridad || undefined)
      .then(({ data, error }) => {
        if (error) setError(error)
        else { setReferidos(data?.data ?? []); setTotal(data?.total ?? 0) }
        setLoading(false)
      })
  }

  useEffect(() => { cargarReferidos() }, [page, search, filtroInteres, filtroPrioridad, filtroContactado])

  useEffect(() => {
    const channel = supabase
      .channel('referidos-admin-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'referido' }, () => {
        cargarReferidosRef.current()
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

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

  // Bloquear scroll si hay alguna ventana emergente abierta
  useEffect(() => {
    if (showModal || showImportar) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showModal, showImportar])

  // Oculta el scrollbar vertical del admin-content en esta página
  useEffect(() => {
    const el = document.querySelector('.admin-content')
    el?.classList.add('hide-v-scroll')
    return () => { el?.classList.remove('hide-v-scroll') }
  }, [])

  function cargarDatosModal() {
    if (aliados.length === 0) listarAliadosAdmin().then(({ data }) => setAliados(data ?? []))
    if (comerciales.length === 0) listarComerciales().then(({ data }) => setComerciales((data ?? []).filter(c => c.activo)))
  }

  function abrirCrear() {
    setModalMode('crear')
    setEditId(null)
    setForm(FORM_INIT)
    setCodigoAliado('')
    setComercialId('')
    setFormError(null)
    setShowModal(true)
    cargarDatosModal()
  }

  function abrirEditar(r: Referido) {
    setModalMode('editar')
    setEditId(r.id)
    setForm({
      nombre: r.nombre ?? '',
      segundo_nombre: r.segundo_nombre ?? '',
      apellido: r.apellido ?? '',
      segund_apellido: r.segund_apellido ?? '',
      telefono: r.telefono ?? '',
      edad: r.edad,
      interes: r.interes ?? '',
      jornada_interes: r.jornada_interes ?? '',
      prioridad: r.prioridad ?? '',
      comentarios: r.comentarios ?? '',
      fecha_pospuesto: r.fecha_pospuesto ?? null,
      fecha_visita: r.fecha_visita ?? null,
    })
    setFormError(null)
    setShowModal(true)
  }

  function cerrarModal() { setShowModal(false); setFormError(null) }

  function setField(key: keyof ReferidoFormData, value: string | number | undefined) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleGuardar() {
    if (!form.nombre.trim()) { setFormError('El nombre es obligatorio.'); return }
    if (!form.telefono.trim()) { setFormError('El teléfono es obligatorio.'); return }

    setGuardando(true)
    setFormError(null)

    // Sincronización automática: Si el interés es 'Pospuesto' y no hay fecha de visita manual, usamos fecha_pospuesto
    const finalForm = { ...form }
    if (finalForm.interes === 'Pospuesto' && finalForm.fecha_pospuesto && !finalForm.fecha_visita) {
      const baseDate = finalForm.fecha_pospuesto.slice(0, 10)
      const dateWithTime = new Date(baseDate + 'T12:00:00').toISOString()
      finalForm.fecha_visita = dateWithTime
      finalForm.fecha_pospuesto = dateWithTime
    }

    let error: string | null = null

    if (modalMode === 'crear') {
      if (!codigoAliado) { setFormError('Debes seleccionar un aliado.'); setGuardando(false); return }
      ;({ error } = await crearReferido(finalForm, codigoAliado, comercialId ? Number(comercialId) : undefined))
    } else {
      ;({ error } = await actualizarReferido(editId!, finalForm))
    }

    setGuardando(false)
    if (error) { setFormError(error); return }
    cerrarModal()
    cargarReferidos()
  }

  async function handleEliminar(id: number) {
    setEliminandoId(id)
    const { error } = await eliminarReferido(id)
    setEliminandoId(null)
    setConfirmEliminarId(null)
    if (error) { setError(error); return }
    cargarReferidos()
  }

  async function handleToggleContactado(r: Referido) {
    const nuevoValor = !r.contactado
    const nuevaTrazabilidad = nuevoValor && !r.trazabilidad ? 'En proceso' : undefined
    const { error } = await toggleContactado(r.id, nuevoValor, nuevaTrazabilidad)
    if (error) { setError(error); return }
    setReferidos(prev => prev.map(x => x.id === r.id ? { ...x, contactado: nuevoValor, ...(nuevaTrazabilidad ? { trazabilidad: nuevaTrazabilidad } : {}) } : x))
  }

  function handleSearch(value: string) { setSearch(value); setPage(0) }
  function handleFiltro(setter: (v: any) => void, value: any) { setter(value); setPage(0) }

  async function handleExportExcel() {
    setLoading(true);
    const contactadoVal =
      filtroContactado === 'true' ? true :
      filtroContactado === 'false' ? false : null
    
    const { data, error } = await exportarTodosReferidosAdmin(search, filtroInteres || undefined, contactadoVal, filtroPrioridad || undefined);
    
    if (error) {
      setError(error);
    } else if (data) {
      const dataToExport = data.map(r => ({
        'Nombre': r.nombre,
        'Segundo Nombre': r.segundo_nombre || '',
        'Apellido': r.apellido || '',
        'Segundo Apellido': r.segund_apellido || '',
        'Teléfono': r.telefono || '',
        'Código Aliado': r.codigo_aliado || '',
        'Aliado': r.nombre_aliado || '',
        'Interés': r.interes || '',
        'Prioridad': r.prioridad || '',
        'Jornada': r.jornada_interes || '',
        'Contactado': r.contactado ? 'Sí' : 'No',
        'Fecha Visita': r.fecha_visita ? new Date(r.fecha_visita).toLocaleString('es-CO') : '',
        'Comentarios': r.comentarios || ''
      }));
      exportToExcel(dataToExport, 'referidos');
    }
    setLoading(false);
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Referidos</h1>
          <p>Todos los referidos registrados en el sistema</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={handleExportExcel}
            style={{
              padding: '10px', background: '#1a1c25',
              border: '1px solid #2e3040', borderRadius: '8px', color: '#10b981',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
            title="Exportar a Excel"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="8" y1="13" x2="16" y2="13"></line>
              <line x1="8" y1="17" x2="16" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          </button>
          <button
            onClick={() => setShowImportar(true)}
            style={{ background: 'none', border: '1px solid #2e3040', borderRadius: '8px', padding: '9px 18px', color: '#9ca3af', fontSize: '14px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            Importar
          </button>
          <button
            onClick={abrirCrear}
            style={{ background: '#6366f1', border: 'none', borderRadius: '8px', padding: '9px 18px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            + Nuevo Referido
          </button>
        </div>
      </div>

      <div className="admin-content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
          {/* Fila superior: Búsqueda */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                placeholder="Buscar por nombre, apellido, código o teléfono..."
                value={search}
                onChange={e => handleSearch(e.target.value)}
                style={{
                  width: '100%', background: '#111218',
                  border: '1px solid #2e3040', borderRadius: '8px',
                  padding: '10px 14px 10px 38px', fontSize: '14px', color: '#f3f4f6',
                  outline: 'none', boxSizing: 'border-box' as const,
                  transition: 'border-color 0.2s',
                }}
              />
              <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
          </div>

          {/* Fila inferior: Filtros */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <select value={filtroInteres} onChange={e => handleFiltro(setFiltroInteres, e.target.value)} style={selectStyle}>
            <option value="">Todos los intereses</option>
            {INTERESES.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
          <select value={filtroPrioridad} onChange={e => handleFiltro(setFiltroPrioridad, e.target.value)} style={selectStyle}>
            <option value="">Todas las prioridades</option>
            {PRIORIDADES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={filtroContactado} onChange={e => handleFiltro(setFiltroContactado, e.target.value as any)} style={selectStyle}>
            <option value="">Contactado: todos</option>
            <option value="true">Contactado: Sí</option>
            <option value="false">Contactado: No</option>
          </select>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando referidos...</p>
        ) : referidos.length === 0 ? (
          <p style={{ color: '#6b7280' }}>
            {search || filtroInteres || filtroPrioridad || filtroContactado ? 'Sin resultados para los filtros aplicados.' : 'No hay referidos registrados aún.'}
          </p>
        ) : (
          <div style={{ background: '#1a1c25', borderRadius: '12px', overflowX: 'auto', overflowY: 'hidden', flexShrink: 0 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e2030' }}>
                    {HEADERS.map(h => (
                      <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {referidos.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #1e2030' }}>
                      <td style={{ padding: '14px 16px', color: '#f3f4f6', fontSize: '14px', fontWeight: 500, whiteSpace: 'nowrap' }}>{r.nombre}</td>
                      <td style={{ padding: '14px 16px', color: '#f3f4f6', fontSize: '14px', whiteSpace: 'nowrap' }}>{r.apellido ?? '—'}</td>
                      <td style={{ padding: '14px 16px' }}>
                        {r.codigo_aliado ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            {r.nombre_aliado && (
                              <span style={{ fontSize: '13px', color: '#f3f4f6', fontWeight: 500 }}>
                                {r.nombre_aliado}
                              </span>
                            )}
                            <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#818cf8', background: 'rgba(99,102,241,0.1)', padding: '2px 8px', borderRadius: '6px', alignSelf: 'flex-start' }}>
                              {r.codigo_aliado}
                            </span>
                          </div>
                        ) : <span style={{ color: '#4b5163' }}>—</span>}
                      </td>
                      <td style={{ padding: '14px 16px' }}><Badge text={r.interes} map={INTERES_COLOR} /></td>
                      <td style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>{r.jornada_interes ?? '—'}</td>
                      <td style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '14px', whiteSpace: 'nowrap' }}>{r.telefono ?? '—'}</td>
                      <td style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '14px', textAlign: 'center' }}>{r.edad ?? '—'}</td>
                      <td style={{ padding: '14px 16px' }}><Badge text={r.prioridad} map={PRIORIDAD_COLOR} /></td>
                      <td style={{ padding: '14px 16px' }}>
                        <button
                          onClick={() => handleToggleContactado(r)}
                          style={{
                            padding: '4px 12px', borderRadius: '20px', border: 'none',
                            fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                            background: r.contactado ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                            color: r.contactado ? '#6ee7b7' : '#fca5a5',
                          }}
                        >
                          {r.contactado ? 'Sí' : 'No'}
                        </button>
                      </td>
                      {/* Fecha visita — entre Contactado y acciones */}
                      <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                        {r.fecha_visita ? (
                          <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '1px' }}>
                            <span style={{ fontSize: '12px', color: '#c4b5fd', fontWeight: 500 }}>
                              📅 {new Date(r.fecha_visita).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                            <span style={{ fontSize: '11px', color: '#7c6fa0' }}>
                              {new Date(r.fecha_visita).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </span>
                        ) : r.interes === 'Pospuesto' ? (
                          <button
                            onClick={() => abrirEditar(r)}
                            title="Agendar visita"
                            style={{ padding: '3px 10px', borderRadius: '20px', border: '1px dashed rgba(168,85,247,0.4)', fontSize: '11px', fontWeight: 500, cursor: 'pointer', background: 'rgba(168,85,247,0.08)', color: '#d8b4fe' }}
                          >
                            + Agendar visita
                          </button>
                        ) : (
                          <span style={{ color: '#4b5163' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <button
                            onClick={() => abrirEditar(r)}
                            title="Editar referido"
                            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', borderRadius: '7px', padding: '6px 10px', color: '#818cf8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap' }}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                            Editar
                          </button>
                          {confirmEliminarId === r.id ? (
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <button
                                onClick={() => handleEliminar(r.id)}
                                disabled={eliminandoId === r.id}
                                title="Confirmar eliminación"
                                style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '7px', padding: '6px 10px', color: '#f87171', cursor: eliminandoId === r.id ? 'default' : 'pointer', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' }}
                              >
                                {eliminandoId === r.id ? '...' : 'Confirmar'}
                              </button>
                              <button
                                onClick={() => setConfirmEliminarId(null)}
                                title="Cancelar"
                                style={{ background: 'none', border: '1px solid #2e3040', borderRadius: '7px', padding: '6px 8px', color: '#6b7280', cursor: 'pointer', fontSize: '13px' }}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmEliminarId(r.id)}
                              title="Eliminar referido"
                              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '7px', padding: '6px 10px', color: '#f87171', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap' }}
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                                <path d="M10 11v6M14 11v6"/>
                                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                              </svg>
                              Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            <div style={{ padding: '12px 16px', borderTop: '1px solid #1e2030', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '13px', color: '#4b5163' }}>{total} referido{total !== 1 ? 's' : ''} en total</span>
              {totalPages > 1 && (() => {
                const maxVisible = 5
                const half = Math.floor(maxVisible / 2)
                let start = Math.max(0, page - half)
                let end = Math.min(totalPages, start + maxVisible)
                if (end - start < maxVisible) start = Math.max(0, end - maxVisible)
                const pageNums = Array.from({ length: end - start }, (_, i) => start + i)
                return (
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: page === 0 ? 'not-allowed' : 'pointer', background: page === 0 ? 'transparent' : 'rgba(99,102,241,0.12)', border: page === 0 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: page === 0 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                      ← Anterior
                    </button>
                    {pageNums.map(n => (
                      <button key={n} onClick={() => setPage(n)}
                        style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: n === page ? 'default' : 'pointer', minWidth: '36px', background: n === page ? 'linear-gradient(135deg, #6366f1, #7c3aed)' : 'rgba(99,102,241,0.08)', border: n === page ? 'none' : '1px solid rgba(99,102,241,0.3)', color: n === page ? '#fff' : '#818cf8', transition: 'all 0.2s' }}>
                        {n + 1}
                      </button>
                    ))}
                    <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', background: page >= totalPages - 1 ? 'transparent' : 'rgba(99,102,241,0.12)', border: page >= totalPages - 1 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: page >= totalPages - 1 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                      Siguiente →
                    </button>
                  </div>
                )
              })()}
            </div>
          </div>
        )}
      </div>

      {/* ── Modal Crear / Editar Referido ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div ref={modalRef} style={{ background: '#13141c', border: '1px solid #2e3040', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', color: '#f3f4f6', fontWeight: 600 }}>
                {modalMode === 'crear' ? 'Nuevo Referido' : 'Editar Referido'}
              </h2>
              <button onClick={cerrarModal} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>

            {formError && (
              <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '14px' }}>
                {formError}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              {/* Aliado y Comercial — solo al crear */}
              {modalMode === 'crear' && (
                <>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Aliado *</label>
                    <select value={codigoAliado} onChange={e => setCodigoAliado(e.target.value)} style={inputStyle}>
                      <option value="">Seleccionar aliado...</option>
                      {aliados.map(a => (
                        <option key={a.id} value={a.codigo_aliado ?? ''}>
                          {a.codigo_aliado} — {a.nombre} {a.apellido ?? ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Comercial asignado <span style={{ color: '#4b5163', textTransform: 'none', letterSpacing: 0, fontSize: '11px' }}>(opcional — si no se elige, se asigna automáticamente)</span></label>
                    <select value={comercialId} onChange={e => setComercialId(e.target.value)} style={inputStyle}>
                      <option value="">Asignar automáticamente</option>
                      {comerciales.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.nombre} {c.apellido ?? ''}{c.solo_asignacion_manual ? ' (solo asignación manual)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label style={labelStyle}>Nombre *</label>
                <input value={form.nombre} onChange={e => setField('nombre', e.target.value)} style={inputStyle} placeholder="Nombre" />
              </div>

              <div>
                <label style={labelStyle}>Segundo nombre</label>
                <input value={form.segundo_nombre ?? ''} onChange={e => setField('segundo_nombre', e.target.value)} style={inputStyle} placeholder="Opcional" />
              </div>

              <div>
                <label style={labelStyle}>Apellido</label>
                <input value={form.apellido ?? ''} onChange={e => setField('apellido', e.target.value)} style={inputStyle} placeholder="Opcional" />
              </div>

              <div>
                <label style={labelStyle}>Segundo apellido</label>
                <input value={form.segund_apellido ?? ''} onChange={e => setField('segund_apellido', e.target.value)} style={inputStyle} placeholder="Opcional" />
              </div>

              <div>
                <label style={labelStyle}>Teléfono *</label>
                <input value={form.telefono} onChange={e => setField('telefono', e.target.value)} style={inputStyle} placeholder="3001234567" />
              </div>

              <div>
                <label style={labelStyle}>Edad</label>
                <input
                  type="number" min={1} max={120}
                  value={form.edad ?? ''}
                  onChange={e => setField('edad', e.target.value ? Number(e.target.value) : undefined)}
                  style={inputStyle}
                  placeholder="Ej: 25"
                />
              </div>

              <div>
                <label style={labelStyle}>Interés</label>
                <select value={form.interes ?? ''} onChange={e => setField('interes', e.target.value)} style={inputStyle}>
                  <option value="">Sin definir</option>
                  {INTERESES.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              {/* Sección de agenda visible solo cuando interés es Pospuesto */}
              {form.interes === 'Pospuesto' && (
                <div style={{ gridColumn: '1 / -1', background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.2)', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#d8b4fe', textTransform: 'uppercase', letterSpacing: '0.5px' }}>📅 Agenda de pospuesto</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={labelStyle}>Fecha de pospuesto <span style={{ color: '#f87171' }}>*</span></label>
                      <input
                        type="date"
                        value={form.fecha_pospuesto ? form.fecha_pospuesto.slice(0, 10) : ''}
                        onChange={e => setField('fecha_pospuesto', e.target.value ? new Date(e.target.value).toISOString() : '')}
                        style={{ ...inputStyle, colorScheme: 'dark' }}
                      />
                      <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#6b7280' }}>Fecha para retomar el contacto.</p>
                    </div>
                    <div>
                      <label style={labelStyle}>Fecha y hora de visita <span style={{ color: '#6b7280', fontWeight: 400 }}>(opcional)</span></label>
                      <input
                        type="datetime-local"
                        value={form.fecha_visita ? form.fecha_visita.slice(0, 16) : ''}
                        onChange={e => setField('fecha_visita', e.target.value ? new Date(e.target.value).toISOString() : '')}
                        style={{ ...inputStyle, colorScheme: 'dark' }}
                      />
                      <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#6b7280' }}>Fecha y hora exacta de la visita.</p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label style={labelStyle}>Jornada de interés</label>
                <select value={form.jornada_interes ?? ''} onChange={e => setField('jornada_interes', e.target.value)} style={inputStyle}>
                  <option value="">Sin definir</option>
                  {JORNADAS.map(j => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Prioridad</label>
                <select value={form.prioridad ?? ''} onChange={e => setField('prioridad', e.target.value)} style={inputStyle}>
                  <option value="">Sin definir</option>
                  {PRIORIDADES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Comentarios</label>
                <textarea
                  value={form.comentarios ?? ''}
                  onChange={e => setField('comentarios', e.target.value)}
                  style={{ ...inputStyle, resize: 'vertical', minHeight: '72px' }}
                  placeholder="Notas adicionales..."
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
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
                {guardando ? 'Guardando...' : modalMode === 'crear' ? 'Guardar Referido' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showImportar && (
        <ImportarReferidosModal
          onClose={() => setShowImportar(false)}
          onImportado={async () => {
            const { data } = await listarReferidosAdmin(0, '')
            if (data) { setReferidos(data.data); setTotal(data.total) }
          }}
        />
      )}
    </>
  )
}
