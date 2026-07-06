import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { getAliadoPerfil } from '../../../services/aliado.service'
import { supabase } from '../../../lib/supabase'
import {
  listarReferidos,
  crearReferido,
  agregarMensajeAliado,
  listarMensajesAliado,
  editarMensajeAliado,
  eliminarMensajeAliado,
  toggleContactado,
  exportarTodosReferidosAliado,
  type Referido,
  type ReferidoFormData,
  type MensajeAliado,
} from '../../../services/referidos.service'
import { exportToExcel } from '../../../utils/excel.utils'
import { listarObservaciones, listarTrazabilidadHistorial, type Observacion, type TrazabilidadHistorial } from '../../../services/comercial.service'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { es } from 'date-fns/locale'

const TRAZABILIDAD_COLOR: Record<string, { bg: string; color: string }> = {
  'En proceso': { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24' },
  'Agendado':   { bg: 'rgba(99,102,241,0.15)',  color: '#818cf8' },
  'Sandbox':    { bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf' },
  'Activo':     { bg: 'rgba(16,185,129,0.15)',  color: '#6ee7b7' },
  'Expulsado':  { bg: 'rgba(239,68,68,0.15)',   color: '#fca5a5' },
  'Retirado':   { bg: 'rgba(107,114,128,0.15)', color: '#9ca3af' },
  'Egresado':   { bg: 'rgba(59,130,246,0.15)',  color: '#93c5fd' },
}

const INTERES_COLOR: Record<string, { bg: string; color: string }> = {
  'Interesado':    { bg: 'rgba(16,185,129,0.15)', color: '#6ee7b7' },
  'No interesado': { bg: 'rgba(239,68,68,0.15)',  color: '#fca5a5' },
  'Indeciso':      { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24' },
  'Pospuesto':     { bg: 'rgba(168,85,247,0.15)', color: '#d8b4fe' },
}

const JORNADA_COLOR: Record<string, { bg: string; color: string }> = {
  'Diurna Presencial':   { bg: 'rgba(250,204,21,0.12)',  color: '#fde68a' },
  'Nocturna Presencial': { bg: 'rgba(124,58,237,0.15)',  color: '#c4b5fd' },
  'Nocturna Virtual':    { bg: 'rgba(20,184,166,0.15)',  color: '#5eead4' },
}

type ChatItem =
  | { tipo: 'aliado'; id: number; texto: string; created_at: string }
  | { tipo: 'comercial'; id: number; texto: string; created_at: string }

const PAGE_SIZE = 6

const initialForm: ReferidoFormData = {
  nombre: '', segundo_nombre: '', apellido: '', segund_apellido: '',
  telefono: '', edad: undefined, interes: '', trazabilidad: '', jornada_interes: '', comentarios: '',
}

export default function ReferidosList() {
  const { user } = useAuth()
  const [codigoAliado, setCodigoAliado] = useState<string | null>(null)
  const [referidos, setReferidos] = useState<Referido[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [filtroTrazabilidad, setFiltroTrazabilidad] = useState('')
  const [filtroInteres, setFiltroInteres] = useState('')
  const [filtroContactado, setFiltroContactado] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<ReferidoFormData>(initialForm)
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [comentarioAbierto, setComentarioAbierto] = useState<string | null>(null)
  const [panelActividad, setPanelActividad] = useState<Referido | null>(null)
  const [chatItems, setChatItems] = useState<ChatItem[]>([])
  const [obsLoading, setObsLoading] = useState(false)
  const [nuevoMensaje, setNuevoMensaje] = useState('')
  const [mensajeSaving, setMensajeSaving] = useState(false)
  const [historialTraz, setHistorialTraz] = useState<TrazabilidadHistorial[]>([])
  const [mostrarHistorial, setMostrarHistorial] = useState(false)
  const [editandoItem, setEditandoItem] = useState<{ id: number; texto: string } | null>(null)
  const [editSavingChat, setEditSavingChat] = useState(false)
  const [confirmEliminar, setConfirmEliminar] = useState<number | null>(null)

  // Estados para contacto
  const [contactandoReferido, setContactandoReferido] = useState<Referido | null>(null)
  const [selectedContactDate, setSelectedContactDate] = useState<Date | null>(new Date())
  const [savingContact, setSavingContact] = useState(false)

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
    const contactadoFiltro = filtroContactado === '' ? null : filtroContactado === 'true'
    const { data, error } = await listarReferidos(codigoAliado, page, search, filtroTrazabilidad || undefined, filtroInteres || undefined, contactadoFiltro)
    if (error) setError(error)
    else { setReferidos(data?.data ?? []); setTotal(data?.total ?? 0) }
    setLoading(false)
  }, [codigoAliado, page, search, filtroTrazabilidad, filtroInteres, filtroContactado])

  useEffect(() => { cargar() }, [cargar])

  // Resetear página al cambiar filtros
  useEffect(() => { setPage(0) }, [search, filtroTrazabilidad, filtroInteres, filtroContactado])

  // Oculta el scrollbar vertical del admin-content (compartido con aliado) en esta página
  useEffect(() => {
    const el = document.querySelector('.admin-content')
    el?.classList.add('hide-v-scroll')
    return () => { el?.classList.remove('hide-v-scroll') }
  }, [])

  async function handleExportExcel() {
    if (!codigoAliado) return;
    setLoading(true);
    const contactadoFiltro = filtroContactado === '' ? null : filtroContactado === 'true';
    
    // Para simplificar, exportaremos solo los referidos que están cargados (paginados)
    // o podríamos buscar todo. Pero en este contexto, vamos a exportar todo el listado de este aliado sin límite.
    const { data, error } = await exportarTodosReferidosAliado(codigoAliado, search, filtroTrazabilidad || undefined, filtroInteres || undefined, contactadoFiltro);
    if (error) {
      setError(error);
    } else if (data) {
      const dataToExport = data.map(r => ({
        'Fecha Registro': r.fecha_registro ? new Date(r.fecha_registro).toLocaleString('es-CO') : '',
        'Nombre': r.nombre,
        'Segundo Nombre': r.segundo_nombre || '',
        'Apellido': r.apellido || '',
        'Segundo Apellido': r.segund_apellido || '',
        'Edad': r.edad || '',
        'Interés': r.interes || '',
        'Contactado': r.contactado ? 'Sí' : 'No',
        'Fecha Contacto': r.fecha_contactado ? new Date(r.fecha_contactado).toLocaleString('es-CO') : '',
        'Trazabilidad': r.trazabilidad || '',
        'Jornada': r.jornada_interes || '',
        'Comercial': r.nombre_comercial || ''
      }));
      exportToExcel(dataToExport, 'mis-referidos');
    }
    setLoading(false);
  }

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault()
    if (!codigoAliado) return
    setSaving(true)
    const { error } = await crearReferido(form, codigoAliado)
    setSaving(false)
    if (error) { setModalError(error); return }
    setShowModal(false)
    setModalError(null)
    setForm(initialForm)
    cargar()
  }

  function buildChat(mensajes: MensajeAliado[], observaciones: Observacion[]): ChatItem[] {
    const items: ChatItem[] = [
      ...mensajes.map(m => ({ tipo: 'aliado' as const, id: m.id, texto: m.texto, created_at: m.created_at })),
      ...observaciones.map(o => ({ tipo: 'comercial' as const, id: o.id, texto: o.texto, created_at: o.created_at })),
    ]
    return items.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  }

  async function abrirActividad(r: Referido) {
    setPanelActividad(r)
    setNuevoMensaje('')
    setChatItems([])
    setHistorialTraz([])
    setMostrarHistorial(false)
    setObsLoading(true)
    const [{ data: mensajes }, { data: obs }, { data: hist }] = await Promise.all([
      listarMensajesAliado(r.id),
      listarObservaciones(r.id),
      listarTrazabilidadHistorial(r.id),
    ])
    setChatItems(buildChat(mensajes ?? [], obs ?? []))
    setHistorialTraz(hist ?? [])
    setObsLoading(false)
  }

  async function enviarMensajeAliado() {
    if (!panelActividad || !codigoAliado || !nuevoMensaje.trim()) return
    setMensajeSaving(true)
    const { data } = await agregarMensajeAliado(panelActividad.id, codigoAliado, nuevoMensaje.trim())
    if (data) {
      setChatItems(prev => [...prev, { tipo: 'aliado', id: data.id, texto: data.texto, created_at: data.created_at }])
      setNuevoMensaje('')
    }
    setMensajeSaving(false)
  }

  function dentroDeVentana(created_at: string): boolean {
    return (Date.now() - new Date(created_at).getTime()) / 60000 <= 10
  }

  async function guardarEdicion() {
    if (!editandoItem || !editandoItem.texto.trim()) return
    setEditSavingChat(true)
    const { error } = await editarMensajeAliado(editandoItem.id, editandoItem.texto.trim())
    if (!error) {
      setChatItems(prev => prev.map(i => i.id === editandoItem.id && i.tipo === 'aliado' ? { ...i, texto: editandoItem.texto.trim() } : i))
      setEditandoItem(null)
    }
    setEditSavingChat(false)
  }

  async function confirmarEliminar(id: number) {
    const { error } = await eliminarMensajeAliado(id)
    if (!error) {
      setChatItems(prev => prev.filter(i => !(i.id === id && i.tipo === 'aliado')))
    }
    setConfirmEliminar(null)
  }

  async function handleUpdateContacto(r: Referido, valor: string) {
    if (valor === 'false') {
      // Marcar como NO contactado (Pendiente)
      setLoading(true)
      const { error } = await toggleContactado(r.id, false, null)
      if (error) {
        alert(`La base de datos rechazó la actualización:\n\n${error}\n\nRevisa las políticas (RLS) en Supabase para la tabla 'referido'.`)
      }
      await cargar()
    } else if (valor === 'true') {
      // Abrir modal para marcar como SÍ contactado
      setContactandoReferido(r)
      setSelectedContactDate(new Date())
    }
  }

  async function guardarContacto() {
    if (!contactandoReferido || !selectedContactDate) return
    setSavingContact(true)
    const { error } = await toggleContactado(
      contactandoReferido.id, 
      true, 
      selectedContactDate.toISOString()
    )
    if (error) {
      alert(`Error al guardar contacto: ${error}`)
    } else {
      setContactandoReferido(null)
      await cargar()
    }
    setSavingContact(false)
  }

  function formatFechaChat(iso: string): string {
    const fecha = new Date(iso)
    const hoy = new Date()
    const ayer = new Date(hoy); ayer.setDate(hoy.getDate() - 1)
    const hora = fecha.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
    if (fecha.toDateString() === hoy.toDateString()) return `Hoy · ${hora}`
    if (fecha.toDateString() === ayer.toDateString()) return `Ayer · ${hora}`
    const diffDays = Math.floor((hoy.getTime() - fecha.getTime()) / 86400000)
    if (diffDays < 7) {
      const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
      return `${dias[fecha.getDay()]} · ${hora}`
    }
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
    return `${fecha.getDate()} ${meses[fecha.getMonth()]} · ${hora}`
  }

  // Suscripción en tiempo real: observaciones y cambios de trazabilidad del comercial
  useEffect(() => {
    if (!panelActividad) return
    const referidoId = panelActividad.id
    const channel = supabase
      .channel(`chat_aliado_${referidoId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'observaciones_comercial', filter: `referido_id=eq.${referidoId}` },
        (payload) => {
          const o = payload.new as { id: number; texto: string; created_at: string }
          setChatItems(prev => [...prev, { tipo: 'comercial', id: o.id, texto: o.texto, created_at: o.created_at }])
        }
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'observaciones_comercial', filter: `referido_id=eq.${referidoId}` },
        (payload) => {
          const o = payload.new as { id: number; texto: string; created_at: string }
          setChatItems(prev => prev.map(i => i.id === o.id && i.tipo === 'comercial' ? { ...i, texto: o.texto } : i))
        }
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'observaciones_comercial', filter: `referido_id=eq.${referidoId}` },
        (payload) => {
          const id = (payload.old as { id: number }).id
          setChatItems(prev => prev.filter(i => !(i.id === id && i.tipo === 'comercial')))
        }
      )
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trazabilidad_historial', filter: `referido_id=eq.${referidoId}` },
        (payload) => {
          setHistorialTraz(prev => [payload.new as TrazabilidadHistorial, ...prev])
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [panelActividad?.id])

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
          <p style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              padding: '2px 10px', borderRadius: '20px',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(124,58,237,0.18))',
              border: '1px solid rgba(99,102,241,0.35)',
              color: '#c4b5fd', fontSize: '12px', fontWeight: 600,
            }}>
              {total}
            </span>
            referido{total !== 1 ? 's' : ''} en total
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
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
            onClick={() => setShowModal(true)}
            style={{
              padding: '9px 18px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
              border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px',
              fontWeight: 500, cursor: 'pointer',
            }}
          >
            + Agregar referido
          </button>
        </div>
      </div>

      <div className="admin-content">
        {/* Buscador y filtros */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Buscar por nombre o apellido..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ ...inputStyle, flex: '1 1 220px', maxWidth: '300px' }}
          />
          <select value={filtroTrazabilidad} onChange={e => setFiltroTrazabilidad(e.target.value)} style={{ ...inputStyle, flex: '0 0 auto', width: 'auto' }}>
            <option value="">Trazabilidad: Todas</option>
            <option value="En proceso">En proceso</option>
            <option value="Agendado">Agendado</option>
            <option value="Sandbox">Sandbox</option>
            <option value="Activo">Activo</option>
            <option value="Expulsado">Expulsado</option>
            <option value="Retirado">Retirado</option>
            <option value="Egresado">Egresado</option>
          </select>
          <select value={filtroInteres} onChange={e => setFiltroInteres(e.target.value)} style={{ ...inputStyle, flex: '0 0 auto', width: 'auto' }}>
            <option value="">Interés: Todos</option>
            <option value="Interesado">Interesado</option>
            <option value="No interesado">No interesado</option>
            <option value="Indeciso">Indeciso</option>
          </select>
          <select value={filtroContactado} onChange={e => setFiltroContactado(e.target.value)} style={{ ...inputStyle, flex: '0 0 auto', width: 'auto' }}>
            <option value="">Contactado: Todos</option>
            <option value="true">Contactado</option>
            <option value="false">No contactado</option>
          </select>
        </div>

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
            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', overflowX: 'auto', overflowY: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.1)', flexShrink: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    {['Registro', 'Nombre', 'Edad', 'Interés', 'Contactado', 'Fecha Contacto', 'Trazabilidad', 'Jornada', 'Comercial', 'Actividad'].map(h => (
                      <th key={h} style={{ padding: '13px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {referidos.map(r => {
                    const trazColor = r.trazabilidad ? TRAZABILIDAD_COLOR[r.trazabilidad] : null
                    const interesColor = r.interes ? INTERES_COLOR[r.interes] : null
                    const jornadaColor = r.jornada_interes ? JORNADA_COLOR[r.jornada_interes] : null
                    return (
                      <tr key={r.id}
                        style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s', backgroundColor: 'transparent' }}
                        onMouseOver={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.015)'}
                        onMouseOut={e => e.currentTarget.style.backgroundColor = 'transparent'}>
                        <td data-label="Registro" style={{ padding: '13px 14px', color: '#6b7280', fontSize: '13px', whiteSpace: 'nowrap' }}>
                          {r.fecha_registro ? new Date(r.fecha_registro).toLocaleDateString('es-CO') : '—'}
                        </td>
                        <td data-label="Nombre" style={{ padding: '13px 14px', color: '#f3f4f6', fontSize: '14px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {[r.nombre, r.segundo_nombre, r.apellido, r.segund_apellido].filter(Boolean).join(' ')}
                        </td>
                        <td data-label="Edad" style={{ padding: '13px 14px', color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>
                          {r.edad != null ? `${r.edad} años` : '—'}
                        </td>
                        <td data-label="Interés" style={{ padding: '13px 14px' }}>
                          {interesColor ? (
                            <span style={{ padding: '3px 9px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: interesColor.bg, color: interesColor.color, whiteSpace: 'nowrap' }}>
                              {r.interes}
                            </span>
                          ) : <span style={{ color: '#4b5163' }}>—</span>}
                        </td>
                        <td data-label="Contactado" style={{ padding: '13px 14px' }}>
                          <select
                            key={`${r.id}-${r.contactado}`}
                            defaultValue={String(r.contactado)}
                            onChange={(e) => handleUpdateContacto(r, e.target.value)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              background: r.contactado ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                              border: `1px solid ${r.contactado ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                              color: r.contactado ? '#6ee7b7' : '#fca5a5',
                              fontSize: '12px',
                              fontWeight: 600,
                              outline: 'none',
                              cursor: 'pointer',
                              width: '100%'
                            }}
                          >
                            <option value="false" style={{ background: '#111218', color: '#fca5a5' }}>No (Pendiente)</option>
                            <option value="true" style={{ background: '#111218', color: '#6ee7b7' }}>Sí (Contactado)</option>
                          </select>
                        </td>
                        <td data-label="Fecha Contacto" style={{ padding: '13px 14px' }}>
                          {r.contactado ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div 
                                onClick={() => {
                                  setContactandoReferido(r)
                                  setSelectedContactDate(r.fecha_contactado ? new Date(r.fecha_contactado) : new Date())
                                }}
                                style={{ 
                                  fontSize: '13px', 
                                  color: '#9ca3af',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  transition: 'color 0.2s'
                                }}
                                onMouseOver={e => e.currentTarget.style.color = '#818cf8'}
                                onMouseOut={e => e.currentTarget.style.color = '#9ca3af'}
                                title="Haga clic para editar fecha de contacto"
                              >
                                <span style={{ whiteSpace: 'nowrap' }}>
                                  {r.fecha_contactado ? new Date(r.fecha_contactado).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) : 'Sin fecha'}
                                </span>
                                <span style={{ fontSize: '14px', opacity: 0.7 }}>✎</span>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (confirm('¿Deseas eliminar la fecha de contacto y marcar al referido como pendiente?')) {
                                    handleUpdateContacto(r, 'false')
                                  }
                                }}
                                style={{
                                  background: 'rgba(239,68,68,0.1)',
                                  border: '1px solid rgba(239,68,68,0.3)',
                                  color: '#fca5a5',
                                  borderRadius: '6px',
                                  padding: '2px 6px',
                                  fontSize: '12px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'all 0.2s'
                                }}
                                onMouseOver={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.2)'; e.currentTarget.style.color = '#f87171' }}
                                onMouseOut={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#fca5a5' }}
                                title="Eliminar fecha de contacto"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <span style={{ color: '#4b5163', fontSize: '13px' }}>—</span>
                          )}
                        </td>
                        <td data-label="Trazabilidad" style={{ padding: '13px 14px' }}>
                          {trazColor ? (
                            <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: trazColor.bg, color: trazColor.color, whiteSpace: 'nowrap' }}>
                              {r.trazabilidad}
                            </span>
                          ) : <span style={{ color: '#4b5163' }}>—</span>}
                        </td>
                        <td data-label="Jornada" style={{ padding: '13px 14px' }}>
                          {jornadaColor ? (
                            <span style={{ padding: '3px 9px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: jornadaColor.bg, color: jornadaColor.color, whiteSpace: 'nowrap' }}>
                              {r.jornada_interes}
                            </span>
                          ) : <span style={{ color: '#4b5163' }}>—</span>}
                        </td>
                        <td data-label="Comercial" style={{ padding: '13px 14px', whiteSpace: 'nowrap' }}>
                          {r.nombre_comercial ? (
                            <span style={{ padding: '3px 9px', borderRadius: '6px', background: 'rgba(99,102,241,0.1)', color: '#818cf8', fontSize: '12px', fontWeight: 500 }}>
                              {r.nombre_comercial}
                            </span>
                          ) : <span style={{ color: '#4b5163', fontSize: '13px' }}>—</span>}
                        </td>
                        <td data-label="Actividad" style={{ padding: '13px 14px' }}>
                          <button
                            type="button"
                            onClick={() => abrirActividad(r)}
                            style={{
                              padding: '5px 14px', background: 'rgba(99,102,241,0.1)',
                              border: '1px solid rgba(99,102,241,0.3)', borderRadius: '20px',
                              color: '#818cf8', fontSize: '12px', fontWeight: 600,
                              cursor: 'pointer', whiteSpace: 'nowrap',
                            }}
                          >
                            💬 Ver actividad
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (() => {
              const maxVisible = 5
              const half = Math.floor(maxVisible / 2)
              let start = Math.max(0, page - half)
              let end = Math.min(totalPages, start + maxVisible)
              if (end - start < maxVisible) start = Math.max(0, end - maxVisible)
              const pageNums = Array.from({ length: end - start }, (_, i) => start + i)
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '16px', justifyContent: 'flex-end' }}>
                  <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
                    style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: page === 0 ? 'not-allowed' : 'pointer', background: page === 0 ? 'transparent' : 'rgba(99,102,241,0.12)', border: page === 0 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: page === 0 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                    ← Anterior
                  </button>
                  {pageNums.map(n => (
                    <button key={n} onClick={() => setPage(n)}
                      style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: n === page ? 'default' : 'pointer', minWidth: '36px', background: n === page ? 'linear-gradient(135deg, #6366f1, #7c3aed)' : 'rgba(99,102,241,0.08)', border: n === page ? 'none' : '1px solid rgba(99,102,241,0.3)', color: n === page ? '#fff' : '#818cf8', transition: 'all 0.2s' }}>
                      {n + 1}
                    </button>
                  ))}
                  <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}
                    style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', background: page >= totalPages - 1 ? 'transparent' : 'rgba(99,102,241,0.12)', border: page >= totalPages - 1 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: page >= totalPages - 1 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                    Siguiente →
                  </button>
                </div>
              )
            })()}
          </>
        )}
      </div>

      {/* ── Panel actividad (chat) ── */}
      {panelActividad && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#111218', borderLeft: '1px solid #2e3040', width: '100%', maxWidth: '460px', height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>

            {/* Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #1e2030', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '16px', color: '#f3f4f6', fontWeight: 700 }}>
                  {[panelActividad.nombre, panelActividad.apellido].filter(Boolean).join(' ')}
                </h3>
                <span style={{ fontSize: '12px', color: '#6b7280' }}>
                  {panelActividad.nombre_comercial ? `Comercial: ${panelActividad.nombre_comercial}` : 'Sin comercial asignado'}
                </span>
                <div style={{ marginTop: '10px' }}>
                  <button
                    onClick={() => setMostrarHistorial(prev => !prev)}
                    style={{ padding: '5px 14px', background: mostrarHistorial ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.35)', borderRadius: '20px', color: '#818cf8', fontSize: '11px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    📋 Historial Trazabilidad {mostrarHistorial ? '▲' : '▼'}
                  </button>
                </div>
              </div>
              <button onClick={() => setPanelActividad(null)} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>

            {/* Historial de trazabilidad colapsable */}
            {mostrarHistorial && (
              <div style={{ borderBottom: '1px solid #1e2030', padding: '12px 16px', flexShrink: 0, maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(255,255,255,0.01)' }}>
                {historialTraz.length === 0 ? (
                  <p style={{ color: '#4b5163', fontSize: '13px', textAlign: 'center', margin: '8px 0' }}>Sin cambios de trazabilidad aún.</p>
                ) : (
                  historialTraz.map(h => {
                    const col = TRAZABILIDAD_COLOR[h.estado]
                    return (
                      <div key={h.id} style={{ display: 'flex', justifyContent: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '5px 14px' }}>
                          <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: 500, background: col?.bg, color: col?.color }}>{h.estado}</span>
                          <span style={{ fontSize: '10px', color: '#4b5163' }}>{formatFechaChat(h.created_at)}</span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {/* Chat area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px 8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {obsLoading ? (
                <p style={{ color: '#6b7280', fontSize: '14px', textAlign: 'center', marginTop: '32px' }}>Cargando actividad...</p>
              ) : (
                <>
                  {/* Marca de registro */}
                  {panelActividad.fecha_registro && (
                    <div style={{ textAlign: 'center', margin: '0 0 4px' }}>
                      <span style={{ fontSize: '11px', color: '#4b5163', background: '#1a1c25', padding: '3px 12px', borderRadius: '20px' }}>
                        Referido registrado · {formatFechaChat(panelActividad.fecha_registro)}
                      </span>
                    </div>
                  )}

                  {/* Comentario legacy del aliado (campo original) */}
                  {panelActividad.comentarios && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <div style={{ maxWidth: '80%', background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '14px 14px 2px 14px', padding: '10px 14px' }}>
                        <p style={{ margin: '0 0 5px', fontSize: '14px', color: '#e5e7eb', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{panelActividad.comentarios}</p>
                        <span style={{ fontSize: '10px', color: '#818cf8', display: 'block', textAlign: 'right' }}>Tú · nota inicial</span>
                      </div>
                    </div>
                  )}

                  {/* Mensajes mezclados y ordenados por fecha */}
                  {chatItems.length === 0 && !panelActividad.comentarios && (
                    <p style={{ color: '#4b5163', fontSize: '13px', textAlign: 'center', marginTop: '40px' }}>Sin mensajes aún. Sé el primero en escribir.</p>
                  )}
                  {chatItems.map(item => (
                    item.tipo === 'aliado' ? (
                      <div key={`a-${item.id}`} style={{ display: 'flex', justifyContent: 'flex-end', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        <div style={{ maxWidth: '80%', background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '14px 14px 2px 14px', padding: '10px 14px' }}>
                          {editandoItem?.id === item.id ? (
                            <>
                              <textarea
                                value={editandoItem.texto}
                                onChange={e => setEditandoItem({ id: item.id, texto: e.target.value })}
                                rows={2}
                                style={{ width: '100%', background: '#0d0e14', border: '1px solid rgba(99,102,241,0.4)', borderRadius: '6px', padding: '6px 8px', fontSize: '14px', color: '#f3f4f6', outline: 'none', resize: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
                              />
                              <div style={{ display: 'flex', gap: '6px', marginTop: '6px', justifyContent: 'flex-end' }}>
                                <button onClick={() => setEditandoItem(null)} style={{ background: 'none', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '11px', padding: '3px 10px', cursor: 'pointer' }}>Cancelar</button>
                                <button onClick={guardarEdicion} disabled={editSavingChat} style={{ background: 'rgba(99,102,241,0.3)', border: 'none', borderRadius: '6px', color: '#c4b5fd', fontSize: '11px', padding: '3px 10px', cursor: 'pointer', fontWeight: 600 }}>
                                  {editSavingChat ? '...' : 'Guardar'}
                                </button>
                              </div>
                            </>
                          ) : (
                            <p style={{ margin: '0 0 5px', fontSize: '14px', color: '#e5e7eb', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{item.texto}</p>
                          )}
                          <span style={{ fontSize: '10px', color: '#818cf8', display: 'block', textAlign: 'right' }}>Tú · {formatFechaChat(item.created_at)}</span>
                        </div>
                        {dentroDeVentana(item.created_at) && editandoItem?.id !== item.id && (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button onClick={() => setEditandoItem({ id: item.id, texto: item.texto })} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '11px', cursor: 'pointer', padding: '0 4px' }}>Editar</button>
                            <button onClick={() => setConfirmEliminar(item.id)} style={{ background: 'none', border: 'none', color: '#f87171', fontSize: '11px', cursor: 'pointer', padding: '0 4px' }}>Eliminar</button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div key={`c-${item.id}`} style={{ display: 'flex', justifyContent: 'flex-start' }}>
                        <div style={{ maxWidth: '80%', background: '#1e2030', border: '1px solid #2e3040', borderRadius: '14px 14px 14px 2px', padding: '10px 14px' }}>
                          <p style={{ margin: '0 0 5px', fontSize: '14px', color: '#e5e7eb', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{item.texto}</p>
                          <span style={{ fontSize: '10px', color: '#6b7280', display: 'block', textAlign: 'right' }}>{panelActividad.nombre_comercial ?? 'Comercial'} · {formatFechaChat(item.created_at)}</span>
                        </div>
                      </div>
                    )
                  ))}

                </>
              )}
            </div>

            {/* Input nuevo mensaje */}
            <div style={{ padding: '12px 16px 20px', borderTop: '1px solid #1e2030', flexShrink: 0, display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
              <textarea
                value={nuevoMensaje}
                onChange={e => setNuevoMensaje(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarMensajeAliado() } }}
                placeholder="Escribe un mensaje... (Enter para enviar)"
                rows={2}
                style={{ flex: 1, background: '#0d0e14', border: '1px solid #2e3040', borderRadius: '10px', padding: '10px 12px', fontSize: '14px', color: '#f3f4f6', outline: 'none', boxSizing: 'border-box', resize: 'none', fontFamily: 'inherit' }}
              />
              <button
                onClick={enviarMensajeAliado}
                disabled={mensajeSaving || !nuevoMensaje.trim()}
                style={{ padding: '10px 16px', background: mensajeSaving || !nuevoMensaje.trim() ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: mensajeSaving || !nuevoMensaje.trim() ? 'not-allowed' : 'pointer', flexShrink: 0, height: '42px' }}
              >
                {mensajeSaving ? '...' : 'Enviar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmación eliminar mensaje */}
      {confirmEliminar !== null && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 70, padding: '20px' }}>
          <div style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '360px' }}>
            <h3 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 600, margin: '0 0 8px' }}>Eliminar mensaje</h3>
            <p style={{ color: '#9ca3af', fontSize: '14px', margin: '0 0 24px', lineHeight: 1.5 }}>¿Seguro que quieres eliminar este mensaje? Esta acción no se puede deshacer.</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setConfirmEliminar(null)} style={{ flex: 1, padding: '10px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
              <button onClick={() => confirmarEliminar(confirmEliminar)} style={{ flex: 1, padding: '10px', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '8px', color: '#f87171', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal comentario completo ── */}
      {comentarioAbierto !== null && (
        <div
          onClick={() => setComentarioAbierto(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '20px' }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{ background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '460px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ color: '#f3f4f6', fontSize: '15px', fontWeight: 600, margin: 0 }}>Comentario</h3>
              <button
                onClick={() => setComentarioAbierto(null)}
                style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}
              >
                ✕
              </button>
            </div>
            <p style={{ color: '#d1d5db', fontSize: '14px', lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {comentarioAbierto}
            </p>
          </div>
        </div>
      )}

      {/* ── Modal agregar referido ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '20px' }}>
          <div style={{ background: '#1a1c25', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ color: '#fff', fontSize: '18px', fontWeight: 600, margin: 0 }}>Agregar referido</h3>
              <button onClick={() => { setShowModal(false); setForm(initialForm); setModalError(null) }} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✕</button>
            </div>

            <form onSubmit={handleCrear} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Campos obligatorios */}
              <p style={{ color: '#6366f1', fontSize: '12px', fontWeight: 600, margin: '0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Datos obligatorios</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Primer nombre <span style={{ color: '#f87171' }}>*</span></label>
                  <input name="nombre" type="text" required value={form.nombre} onChange={e => setForm(prev => ({ ...prev, nombre: e.target.value }))} style={inputStyle} placeholder="Primer nombre" />
                </div>
                <div>
                  <label style={labelStyle}>Primer apellido</label>
                  <input name="apellido" type="text" value={form.apellido ?? ''} onChange={e => setForm(prev => ({ ...prev, apellido: e.target.value }))} style={inputStyle} placeholder="Primer apellido" />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Teléfono <span style={{ color: '#f87171' }}>*</span></label>
                <input name="telefono" type="text" required value={form.telefono} onChange={e => setForm(prev => ({ ...prev, telefono: e.target.value }))} style={inputStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Interés <span style={{ color: '#f87171' }}>*</span></label>
                  <select required value={form.interes ?? ''} onChange={e => setForm(prev => ({ ...prev, interes: e.target.value }))} style={inputStyle}>
                    <option value="">Seleccionar...</option>
                    <option value="Interesado">Interesado</option>
                    <option value="No interesado">No interesado</option>
                    <option value="Indeciso">Indeciso</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Jornada de interés <span style={{ color: '#f87171' }}>*</span></label>
                  <select required value={form.jornada_interes ?? ''} onChange={e => setForm(prev => ({ ...prev, jornada_interes: e.target.value }))} style={inputStyle}>
                    <option value="">Seleccionar...</option>
                    <option value="Diurna Presencial">Diurna Presencial</option>
                    <option value="Nocturna Presencial">Nocturna Presencial</option>
                    <option value="Nocturna Virtual">Nocturna Virtual</option>
                  </select>
                </div>
              </div>

              {/* Campos opcionales */}
              <p style={{ color: '#4b5163', fontSize: '12px', fontWeight: 600, margin: '4px 0 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Opcional</p>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Segundo nombre</label>
                  <input name="segundo_nombre" type="text" value={form.segundo_nombre ?? ''} onChange={e => setForm(prev => ({ ...prev, segundo_nombre: e.target.value }))} style={inputStyle} placeholder="Segundo nombre" />
                </div>
                <div>
                  <label style={labelStyle}>Segundo apellido</label>
                  <input name="segund_apellido" type="text" value={form.segund_apellido ?? ''} onChange={e => setForm(prev => ({ ...prev, segund_apellido: e.target.value }))} style={inputStyle} placeholder="Segundo apellido" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Edad</label>
                  <input
                    name="edad"
                    type="number"
                    min={0}
                    max={120}
                    value={form.edad ?? ''}
                    onChange={e => setForm(prev => ({ ...prev, edad: e.target.value ? Number(e.target.value) : undefined }))}
                    style={inputStyle}
                    placeholder="Años"
                  />
                </div>
                <div>
                  <label style={labelStyle}>Comentarios</label>
                  <input name="comentarios" type="text" value={form.comentarios ?? ''} onChange={e => setForm(prev => ({ ...prev, comentarios: e.target.value }))} style={inputStyle} placeholder="Comentario u observación..." />
                </div>
              </div>

              {modalError && (
                <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', borderRadius: '10px', padding: '14px 16px', fontSize: '14px', lineHeight: 1.5 }}>
                  <strong style={{ display: 'block', marginBottom: '4px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.4px', color: '#f87171' }}>No se puede registrar</strong>
                  {modalError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => { setShowModal(false); setForm(initialForm); setModalError(null) }}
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
      {/* Modal fecha de contacto */}
      {contactandoReferido && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '380px' }}>
            <h3 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 700, margin: '0 0 8px' }}>Registrar fecha de contacto</h3>
            <p style={{ color: '#9ca3af', fontSize: '13px', margin: '0 0 20px', lineHeight: 1.5 }}>
              Indica la fecha y hora en que lograste contactar a <strong>{contactandoReferido.nombre}</strong>.
            </p>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Fecha y Hora *</label>
              <DatePicker
                selected={selectedContactDate}
                onChange={(date: Date | null) => setSelectedContactDate(date)}
                showTimeSelect
                dateFormat="Pp"
                locale={es}
                placeholderText="Seleccionar fecha y hora"
                customInput={
                  <input style={{
                    width: '100%', background: '#0d0e14', border: '1px solid #2e3040',
                    borderRadius: '8px', padding: '11px 12px', fontSize: '14px',
                    color: '#f3f4f6', outline: 'none', boxSizing: 'border-box'
                  }} />
                }
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setContactandoReferido(null)}
                style={{ flex: 1, padding: '10px', background: 'transparent', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                onClick={guardarContacto}
                disabled={savingContact || !selectedContactDate}
                style={{
                  flex: 1, padding: '10px',
                  background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  border: 'none', borderRadius: '8px', color: '#fff',
                  fontSize: '14px', fontWeight: 600, cursor: (savingContact || !selectedContactDate) ? 'not-allowed' : 'pointer',
                  opacity: (savingContact || !selectedContactDate) ? 0.7 : 1
                }}
              >
                {savingContact ? 'Guardando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
