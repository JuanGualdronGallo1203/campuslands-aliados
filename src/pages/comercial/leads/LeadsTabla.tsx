import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import {
  type LeadComercial,
  type LeadFormData,
  type Trazabilidad,
  type JornadaInteres,
  type Interes,
  type Prioridad,
  type Observacion,
  listarObservaciones,
  listarTrazabilidadHistorial,
  editarObservacion,
  eliminarObservacion,
  type TrazabilidadHistorial,
} from '../../../services/comercial.service'
import { listarMensajesAliado, type MensajeAliado } from '../../../services/referidos.service'

type ChatItem =
  | { tipo: 'comercial'; id: number; texto: string; created_at: string }
  | { tipo: 'aliado';    id: number; texto: string; created_at: string }

import {
  TRAZABILIDAD,
  JORNADAS,
  INTERESES,
  PRIORIDADES,
  TRAZABILIDAD_COLOR,
  INTERES_COLOR,
  PRIORIDAD_COLOR,
  nombreCompleto
} from '../../../utils/leads.utils'

const inputStyle = {
  width: '100%', background: '#111218', border: '1px solid #2e3040',
  borderRadius: '8px', padding: '10px 12px', fontSize: '14px',
  color: '#f3f4f6', outline: 'none', boxSizing: 'border-box' as const,
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '13px', color: '#d1d5db', marginBottom: '5px', fontWeight: 500,
}

const thStyle = {
  padding: '13px 14px', textAlign: 'left' as const, fontSize: '11px',
  fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' as const,
  letterSpacing: '0.5px', whiteSpace: 'nowrap' as const,
}
const tdStyle = { padding: '12px 14px', fontSize: '14px' }

interface Props {
  leads: LeadComercial[]
  onSeguimiento: (lead: LeadComercial) => void
  onContactado: (lead: LeadComercial) => void
  onEditar: (referidoId: number, editForm: Partial<LeadFormData>) => Promise<string | null>
  onObservacion: (lead: LeadComercial, texto: string) => Promise<Observacion | null>
}

export default function LeadsTabla({ leads, onSeguimiento, onContactado, onEditar, onObservacion }: Props) {
  const [comentarioModal, setComentarioModal] = useState<LeadComercial | null>(null)
  const [pendingSeguimiento, setPendingSeguimiento] = useState<LeadComercial | null>(null)
  const [editando, setEditando] = useState<LeadComercial | null>(null)
  const [editForm, setEditForm] = useState<Partial<LeadFormData>>({})
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const [panelObs, setPanelObs] = useState<LeadComercial | null>(null)
  const [chatItems, setChatItems] = useState<ChatItem[]>([])
  const [historialTraz, setHistorialTraz] = useState<TrazabilidadHistorial[]>([])
  const [obsTexto, setObsTexto] = useState('')
  const [obsSaving, setObsSaving] = useState(false)
  const [obsLoading, setObsLoading] = useState(false)
  const [obsError, setObsError] = useState<string | null>(null)
  const [mostrarHistorial, setMostrarHistorial] = useState(false)
  const [editandoItem, setEditandoItem] = useState<{ id: number; texto: string } | null>(null)
  const [editSavingChat, setEditSavingChat] = useState(false)
  const [confirmEliminar, setConfirmEliminar] = useState<number | null>(null)
  const [editingInline, setEditingInline] = useState<{ leadId: number; field: 'interes' | 'trazabilidad' | 'prioridad' } | null>(null)
  const [inlineSaving, setInlineSaving] = useState(false)
  const [agendaModal, setAgendaModal] = useState<{ lead: LeadComercial; fechaVisita: string } | null>(null)
  const [agendaSaving, setAgendaSaving] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const PAGE_SIZE = 6

  async function handleInlineEdit(lead: LeadComercial, field: 'interes' | 'trazabilidad' | 'prioridad', value: string) {
    if ((lead[field] ?? '') === value) { setEditingInline(null); return }
    // Si seleccionan 'Pospuesto', abrir modal de agenda antes de guardar
    if (field === 'interes' && value === 'Pospuesto') {
      setEditingInline(null)
      setAgendaModal({
        lead,
        fechaVisita: lead.fecha_visita ? lead.fecha_visita.slice(0, 16) : '',
      })
      return
    }
    setInlineSaving(true)
    await onEditar(lead.referido_id, {
      nombre: lead.nombre,
      apellido: lead.apellido ?? '',
      telefono: lead.telefono ?? '',
      edad: lead.edad,
      interes: lead.interes,
      trazabilidad: lead.trazabilidad,
      jornada_interes: lead.jornada_interes,
      seguimiento: lead.seguimiento,
      prioridad: lead.prioridad,
      [field]: value || undefined,
    })
    setEditingInline(null)
    setInlineSaving(false)
  }

  async function guardarAgenda() {
    if (!agendaModal) return
    if (!agendaModal.fechaVisita) return
    setAgendaSaving(true)
    const { lead } = agendaModal

    const fechaVisitaISO = new Date(agendaModal.fechaVisita).toISOString() 

    await onEditar(lead.referido_id, {
      nombre: lead.nombre,
      apellido: lead.apellido ?? '',
      telefono: lead.telefono ?? '',
      edad: lead.edad,
      interes: 'Pospuesto',
      trazabilidad: lead.trazabilidad,
      jornada_interes: lead.jornada_interes,
      seguimiento: lead.seguimiento,
      prioridad: lead.prioridad,
      fecha_pospuesto: fechaVisitaISO,
      fecha_visita: fechaVisitaISO,
    })
    setAgendaSaving(false)
    setAgendaModal(null)
  }

  function buildChat(obs: Observacion[], mens: MensajeAliado[]): ChatItem[] {
    const items: ChatItem[] = [
      ...obs.map(o  => ({ tipo: 'comercial' as const, id: o.id,  texto: o.texto,  created_at: o.created_at })),
      ...mens.map(m => ({ tipo: 'aliado'    as const, id: m.id,  texto: m.texto,  created_at: m.created_at })),
    ]
    return items.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  }

  async function abrirPanelObs(lead: LeadComercial) {
    setPanelObs(lead)
    setObsTexto('')
    setObsError(null)
    setChatItems([])
    setMostrarHistorial(false)
    setObsLoading(true)
    const [resObs, resMens, resHist] = await Promise.all([
      listarObservaciones(lead.referido_id),
      listarMensajesAliado(lead.referido_id),
      listarTrazabilidadHistorial(lead.referido_id),
    ])
    if (resObs.error || resMens.error) {
      setObsError(`Error al cargar el chat: ${resObs.error ?? resMens.error}`)
    }
    setChatItems(buildChat(resObs.data ?? [], resMens.data ?? []))
    setHistorialTraz(resHist.data ?? [])
    setObsLoading(false)
  }

  async function enviarObservacion() {
    if (!panelObs || !obsTexto.trim()) return
    setObsSaving(true)
    setObsError(null)
    try {
      const nueva = await onObservacion(panelObs, obsTexto.trim())
      if (nueva) {
        setChatItems(prev => [...prev, { tipo: 'comercial', id: nueva.id, texto: nueva.texto, created_at: nueva.created_at }])
        setObsTexto('')
      } else {
        setObsError('No se pudo guardar. Intenta de nuevo.')
      }
    } catch {
      setObsError('Error inesperado al guardar.')
    } finally {
      setObsSaving(false)
    }
  }

  function dentroDeVentana(created_at: string): boolean {
    return (Date.now() - new Date(created_at).getTime()) / 60000 <= 10
  }

  async function guardarEdicion() {
    if (!editandoItem || !editandoItem.texto.trim()) return
    setEditSavingChat(true)
    const { error } = await editarObservacion(editandoItem.id, editandoItem.texto.trim())
    if (!error) {
      setChatItems(prev => prev.map(i => i.id === editandoItem.id && i.tipo === 'comercial' ? { ...i, texto: editandoItem.texto.trim() } : i))
      setEditandoItem(null)
    }
    setEditSavingChat(false)
  }

  async function confirmarEliminar(id: number) {
    const { error } = await eliminarObservacion(id)
    if (!error) {
      setChatItems(prev => prev.filter(i => !(i.id === id && i.tipo === 'comercial')))
    }
    setConfirmEliminar(null)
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

  // Suscripción en tiempo real: mensajes del aliado (insert, update, delete)
  useEffect(() => {
    if (!panelObs) return
    const referidoId = panelObs.referido_id
    const channel = supabase
      .channel(`chat_comercial_${referidoId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes_aliado', filter: `referido_id=eq.${referidoId}` },
        (payload) => {
          const m = payload.new as { id: number; texto: string; created_at: string }
          setChatItems(prev => [...prev, { tipo: 'aliado', id: m.id, texto: m.texto, created_at: m.created_at }])
        }
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mensajes_aliado', filter: `referido_id=eq.${referidoId}` },
        (payload) => {
          const m = payload.new as { id: number; texto: string; created_at: string }
          setChatItems(prev => prev.map(i => i.id === m.id && i.tipo === 'aliado' ? { ...i, texto: m.texto } : i))
        }
      )
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'mensajes_aliado', filter: `referido_id=eq.${referidoId}` },
        (payload) => {
          const id = (payload.old as { id: number }).id
          setChatItems(prev => prev.filter(i => !(i.id === id && i.tipo === 'aliado')))
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [panelObs])

  function abrirEdicion(lead: LeadComercial) {
    setEditando(lead)
    setEditForm({
      nombre: lead.nombre, apellido: lead.apellido ?? '',
      telefono: lead.telefono ?? '', edad: lead.edad,
      interes: lead.interes, trazabilidad: lead.trazabilidad,
      jornada_interes: lead.jornada_interes, seguimiento: lead.seguimiento,
      prioridad: lead.prioridad,
      fecha_pospuesto: lead.fecha_pospuesto ?? null,
      fecha_visita: lead.fecha_visita ?? null,
    })
    setEditError(null)
  }

  async function guardar() {
    if (!editando) return
    setEditSaving(true)

    const finalForm = { ...editForm }
    if (finalForm.interes === 'Pospuesto') {
      if (finalForm.fecha_visita) {
        finalForm.fecha_pospuesto = finalForm.fecha_visita;
      } else {
        // Si no hay fecha de visita, nos aseguramos de limpiar también la fecha de pospuesto
        finalForm.fecha_pospuesto = null;
        finalForm.fecha_visita = null;
      }
    }

    const err = await onEditar(editando.referido_id, finalForm)
    setEditSaving(false)
    if (err) { setEditError(err); return }
    setEditando(null)
  }

  if (leads.length === 0) {
    return <p style={{ color: '#4b5163', fontSize: '14px', padding: '16px' }}>Sin leads en esta sección.</p>
  }

  const totalPages = Math.ceil(leads.length / PAGE_SIZE)
  const paginados = leads.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  return (
    <>
      <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', overflow: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              {['Fecha registro', 'Nombre', 'Teléfono', 'Edad', 'Prioridad', 'Interés', 'Trazabilidad', 'Fecha visita', 'Jornada', 'Aliado', 'Seguimiento', 'Contactado', 'Fecha contactado', 'Comentario aliado', 'Chat', ''].map(h => (
                <th key={h} style={thStyle}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginados.map(l => {
              const trazColor = l.trazabilidad ? TRAZABILIDAD_COLOR[l.trazabilidad] : null
              return (
                <tr key={l.lead_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s', backgroundColor: 'transparent' }} onMouseOver={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.015)'} onMouseOut={e => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td data-label="Fecha registro" style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>
                    {l.fecha_registro
                      ? new Date(l.fecha_registro).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
                      : <span style={{ color: '#4b5163' }}>—</span>}
                  </td>
                  <td data-label="Nombre" style={{ ...tdStyle, color: '#f3f4f6', fontWeight: 500, whiteSpace: 'nowrap' }}>{nombreCompleto(l)}</td>
                  <td data-label="Teléfono" style={{ ...tdStyle, color: '#9ca3af', whiteSpace: 'nowrap' }}>{l.telefono ?? '—'}</td>
                  <td data-label="Edad" style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>
                    {l.edad != null ? `${l.edad} años` : '—'}
                  </td>
                  <td data-label="Prioridad" style={tdStyle}>
                    {editingInline?.leadId === l.lead_id && editingInline.field === 'prioridad' ? (
                      <select autoFocus disabled={inlineSaving} defaultValue={l.prioridad ?? ''}
                        onChange={e => handleInlineEdit(l, 'prioridad', e.target.value)}
                        onBlur={() => { if (!inlineSaving) setEditingInline(null) }}
                        style={{ background: '#1a1c25', border: '1px solid #4b5163', borderRadius: '8px', padding: '4px 8px', fontSize: '12px', color: '#f3f4f6', outline: 'none', cursor: 'pointer' }}>
                        <option value="">—</option>
                        {PRIORIDADES.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    ) : (
                      <button onClick={() => setEditingInline({ leadId: l.lead_id, field: 'prioridad' })}
                        title="Click para cambiar prioridad"
                        style={{ padding: '4px 10px', borderRadius: '20px', border: l.prioridad ? '1px dashed rgba(255,255,255,0.2)' : '1px dashed #4b5163', fontSize: '12px', fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', ...(l.prioridad ? { background: PRIORIDAD_COLOR[l.prioridad]?.bg, color: PRIORIDAD_COLOR[l.prioridad]?.color } : { background: 'transparent', color: '#4b5163' }) }}>
                        {l.prioridad ?? '—'} <span style={{ fontSize: '10px', opacity: 0.7 }}>▾</span>
                      </button>
                    )}
                  </td>
                  <td data-label="Interés" style={{ ...tdStyle, fontSize: '13px' }}>
                    {editingInline?.leadId === l.lead_id && editingInline.field === 'interes' ? (
                      <select autoFocus disabled={inlineSaving} defaultValue={l.interes ?? ''}
                        onChange={e => handleInlineEdit(l, 'interes', e.target.value)}
                        onBlur={() => { if (!inlineSaving) setEditingInline(null) }}
                        style={{ background: '#1a1c25', border: '1px solid #4b5163', borderRadius: '8px', padding: '4px 8px', fontSize: '12px', color: '#f3f4f6', outline: 'none', cursor: 'pointer' }}>
                        <option value="">—</option>
                        {INTERESES.map(i => <option key={i} value={i}>{i}</option>)}
                      </select>
                    ) : (
                      <button onClick={() => setEditingInline({ leadId: l.lead_id, field: 'interes' })}
                        title="Click para cambiar interés"
                        style={{ padding: '4px 10px', borderRadius: '20px', border: l.interes ? '1px dashed rgba(255,255,255,0.2)' : '1px dashed #4b5163', fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', ...(l.interes ? { background: INTERES_COLOR[l.interes]?.bg, color: INTERES_COLOR[l.interes]?.color } : { background: 'transparent', color: '#4b5163' }) }}>
                        {l.interes ?? '—'} <span style={{ fontSize: '10px', opacity: 0.7 }}>▾</span>
                      </button>
                    )}
                  </td>
                  <td data-label="Trazabilidad" style={tdStyle}>
                    {editingInline?.leadId === l.lead_id && editingInline.field === 'trazabilidad' ? (
                      <select autoFocus disabled={inlineSaving} defaultValue={l.trazabilidad ?? ''}
                        onChange={e => handleInlineEdit(l, 'trazabilidad', e.target.value)}
                        onBlur={() => { if (!inlineSaving) setEditingInline(null) }}
                        style={{ background: '#1a1c25', border: '1px solid #4b5163', borderRadius: '8px', padding: '4px 8px', fontSize: '12px', color: '#f3f4f6', outline: 'none', cursor: 'pointer' }}>
                        <option value="">—</option>
                        {TRAZABILIDAD.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    ) : (
                      <button onClick={() => setEditingInline({ leadId: l.lead_id, field: 'trazabilidad' })}
                        title="Click para cambiar trazabilidad"
                        style={{ padding: '4px 10px', borderRadius: '20px', border: trazColor ? '1px dashed rgba(255,255,255,0.2)' : '1px dashed #4b5163', fontSize: '12px', fontWeight: 500, whiteSpace: 'nowrap', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', ...(trazColor ? { background: trazColor.bg, color: trazColor.color } : { background: 'transparent', color: '#4b5163' }) }}>
                        {l.trazabilidad ?? '—'} <span style={{ fontSize: '10px', opacity: 0.7 }}>▾</span>
                      </button>
                    )}
                  </td>
                  {/* Fecha visita — entre Trazabilidad y Jornada */}
                  <td data-label="Fecha visita" style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {l.fecha_visita ? (
                      <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '1px' }}>
                        <span style={{ fontSize: '12px', color: '#c4b5fd', fontWeight: 500 }}>
                          📅 {new Date(l.fecha_visita).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                        <span style={{ fontSize: '11px', color: '#7c6fa0' }}>
                          {new Date(l.fecha_visita).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </span>
                    ) : l.interes === 'Pospuesto' ? (
                      <button
                        onClick={() => setAgendaModal({ lead: l, fechaVisita: '' })}
                        title="Agendar visita"
                        style={{ padding: '3px 10px', borderRadius: '20px', border: '1px dashed rgba(168,85,247,0.4)', fontSize: '11px', fontWeight: 500, cursor: 'pointer', background: 'rgba(168,85,247,0.08)', color: '#d8b4fe' }}>
                        + Agendar visita
                      </button>
                    ) : (
                      <span style={{ color: '#4b5163' }}>—</span>
                    )}
                  </td>
                  <td data-label="Jornada" style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>{l.jornada_interes ?? '—'}</td>
                  <td data-label="Aliado" style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {l.nombre_aliado ? (
                      <span style={{ padding: '3px 9px', borderRadius: '6px', background: 'rgba(99,102,241,0.1)', color: '#818cf8', fontSize: '12px', fontWeight: 500 }}>
                        {l.nombre_aliado}
                      </span>
                    ) : <span style={{ color: '#4b5163' }}>—</span>}
                  </td>
                  <td data-label="Seguimiento" style={tdStyle}>
                    <button onClick={() => setPendingSeguimiento(l)}
                      style={{ padding: '4px 12px', borderRadius: '20px', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', background: l.seguimiento ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)', color: l.seguimiento ? '#6ee7b7' : '#9ca3af' }}>
                      {l.seguimiento ? 'Sí' : 'No'}
                    </button>
                  </td>
                  <td data-label="Contactado" style={tdStyle}>
                    <button onClick={() => onContactado(l)}
                      style={{ padding: '4px 12px', borderRadius: '20px', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', background: l.contactado ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)', color: l.contactado ? '#6ee7b7' : '#9ca3af' }}>
                      {l.contactado ? 'Sí' : 'No'}
                    </button>
                  </td>
                  {/* Fecha contactado — ahora entre Contactado y Comentario aliado */}
                  <td data-label="Fecha contactado" style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>
                    {l.fecha_contactado
                      ? new Date(l.fecha_contactado).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
                      : <span style={{ color: '#4b5163' }}>—</span>}
                  </td>
                  <td data-label="Comentario aliado" style={{ ...tdStyle, minWidth: '160px' }}>
                    {l.comentarios ? (
                      <span onClick={() => setComentarioModal(l)}
                        style={{ color: '#9ca3af', fontSize: '13px', cursor: 'pointer', display: 'block', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                        title="Click para ver comentario completo">
                        {l.comentarios}
                      </span>
                    ) : (
                      <span style={{ color: '#4b5163', fontSize: '13px' }}>—</span>
                    )}
                  </td>
                  <td data-label="Chat" style={tdStyle}>
                    <button onClick={() => abrirPanelObs(l)}
                      style={{ padding: '4px 12px', borderRadius: '20px', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
                      💬 Abrir chat
                    </button>
                  </td>
                  <td data-label="Acciones" style={tdStyle}>
                    <button onClick={() => abrirEdicion(l)} style={{ padding: '6px 14px', background: '#232530', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      Editar
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {/* ── Paginación ── */}
      {totalPages > 1 && (() => {
        const maxVisible = 5
        const half = Math.floor(maxVisible / 2)
        let start = Math.max(0, currentPage - half)
        let end = Math.min(totalPages, start + maxVisible)
        if (end - start < maxVisible) start = Math.max(0, end - maxVisible)
        const pageNums = Array.from({ length: end - start }, (_, i) => start + i)
        return (
          <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
            <span style={{ fontSize: '13px', color: '#4b5163' }}>
              {leads.length} lead{leads.length !== 1 ? 's' : ''} en total
            </span>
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
          </div>
        )
      })()}

      {/* Modal comentario aliado (solo lectura) */}
      {comentarioModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '20px' }}>
          <div style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '440px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h3 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 600, margin: '0 0 4px' }}>Comentario del aliado</h3>
                <span style={{ fontSize: '13px', color: '#6b7280' }}>{nombreCompleto(comentarioModal)}</span>
              </div>
              <button onClick={() => setComentarioModal(null)} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', padding: '16px' }}>
              <p style={{ margin: 0, fontSize: '14px', color: '#e5e7eb', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{comentarioModal.comentarios}</p>
            </div>
            <button onClick={() => setComentarioModal(null)} style={{ marginTop: '20px', width: '100%', padding: '10px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}>
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Modal confirmación seguimiento */}
      {pendingSeguimiento && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '20px' }}>
          <div style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '360px' }}>
            <h3 style={{ color: '#f3f4f6', fontSize: '16px', fontWeight: 600, margin: '0 0 8px' }}>Cambiar seguimiento</h3>
            <p style={{ color: '#9ca3af', fontSize: '14px', margin: '0 0 24px', lineHeight: 1.5 }}>
              ¿Confirmas el cambio de seguimiento para{' '}
              <strong style={{ color: '#f3f4f6' }}>{nombreCompleto(pendingSeguimiento)}</strong>?
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setPendingSeguimiento(null)} style={{ flex: 1, padding: '10px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
              <button onClick={() => { onSeguimiento(pendingSeguimiento); setPendingSeguimiento(null) }} style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* Panel lateral chat */}
      {panelObs && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#111218', borderLeft: '1px solid #2e3040', width: '100%', maxWidth: '460px', height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>

            {/* Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #1e2030', flexShrink: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '16px', color: '#f3f4f6', fontWeight: 700 }}>{nombreCompleto(panelObs)}</h3>
                  <span style={{ fontSize: '12px', color: '#6b7280' }}>
                    {panelObs.nombre_aliado ? `Aliado: ${panelObs.nombre_aliado}` : 'Sin aliado'}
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
                <button onClick={() => setPanelObs(null)} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
              </div>
            </div>

            {/* Historial de trazabilidad colapsable */}
            {mostrarHistorial && (
              <div style={{ borderBottom: '1px solid #1e2030', padding: '12px 16px', flexShrink: 0, maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(255,255,255,0.01)' }}>
                {historialTraz.length === 0 ? (
                  <p style={{ color: '#4b5163', fontSize: '13px', textAlign: 'center', margin: '8px 0' }}>Sin cambios de trazabilidad aún.</p>
                ) : (
                  historialTraz.slice().reverse().map(h => {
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

            {/* Chat */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {obsLoading ? (
                <p style={{ color: '#6b7280', fontSize: '14px', textAlign: 'center', marginTop: '32px' }}>Cargando actividad...</p>
              ) : (
                <>
                  {/* Comentario del aliado (legacy) */}
                  {panelObs.comentarios && (
                    <div style={{ textAlign: 'center', margin: '0 0 4px' }}>
                      <span style={{ fontSize: '11px', color: '#4b5163', background: '#1a1c25', padding: '3px 12px', borderRadius: '20px' }}>
                        Nota inicial del aliado
                      </span>
                    </div>
                  )}
                  {panelObs.comentarios && (
                    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                      <div style={{ maxWidth: '80%', background: '#1e2030', border: '1px solid #2e3040', borderRadius: '14px 14px 14px 2px', padding: '10px 14px' }}>
                        <p style={{ margin: '0 0 5px', fontSize: '14px', color: '#e5e7eb', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{panelObs.comentarios}</p>
                        <span style={{ fontSize: '10px', color: '#6b7280', display: 'block', textAlign: 'right' }}>{panelObs.nombre_aliado ?? 'Aliado'} · nota inicial</span>
                      </div>
                    </div>
                  )}

                  {chatItems.length === 0 && !panelObs.comentarios && (
                    <p style={{ color: '#4b5163', fontSize: '13px', textAlign: 'center', marginTop: '40px' }}>Sin mensajes aún.</p>
                  )}

                  {chatItems.map(item => (
                    item.tipo === 'comercial' ? (
                      <div key={`c-${item.id}`} style={{ display: 'flex', justifyContent: 'flex-end', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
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
                      <div key={`a-${item.id}`} style={{ display: 'flex', justifyContent: 'flex-start' }}>
                        <div style={{ maxWidth: '80%', background: '#1e2030', border: '1px solid #2e3040', borderRadius: '14px 14px 14px 2px', padding: '10px 14px' }}>
                          <p style={{ margin: '0 0 5px', fontSize: '14px', color: '#e5e7eb', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{item.texto}</p>
                          <span style={{ fontSize: '10px', color: '#6b7280', display: 'block', textAlign: 'right' }}>{panelObs.nombre_aliado ?? 'Aliado'} · {formatFechaChat(item.created_at)}</span>
                        </div>
                      </div>
                    )
                  ))}

                </>
              )}
            </div>

            {/* Input */}
            <div style={{ padding: '12px 16px 20px', borderTop: '1px solid #1e2030', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {obsError && (
                <p style={{ margin: 0, fontSize: '12px', color: '#f87171', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', padding: '8px 10px' }}>
                  {obsError}
                </p>
              )}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
                <textarea
                  value={obsTexto}
                  onChange={e => setObsTexto(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarObservacion() } }}
                  placeholder="Escribe una observación... (Enter para enviar)"
                  rows={2}
                  style={{ flex: 1, background: '#0d0e14', border: '1px solid #2e3040', borderRadius: '10px', padding: '10px 12px', fontSize: '14px', color: '#f3f4f6', outline: 'none', boxSizing: 'border-box', resize: 'none', fontFamily: 'inherit' }}
                />
                <button onClick={enviarObservacion} disabled={obsSaving || !obsTexto.trim()}
                  style={{ padding: '10px 16px', background: obsSaving || !obsTexto.trim() ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: obsSaving || !obsTexto.trim() ? 'not-allowed' : 'pointer', flexShrink: 0, height: '42px' }}>
                  {obsSaving ? '...' : 'Enviar'}
                </button>
              </div>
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

      {/* Modal de Agenda — se abre al seleccionar 'Pospuesto' */}
      {agendaModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 70, padding: '20px' }}>
          <div style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '17px', color: '#f3f4f6', fontWeight: 700 }}>📅 Agendar pospuesto</h3>
                <span style={{ fontSize: '13px', color: '#6b7280' }}>{nombreCompleto(agendaModal.lead)}</span>
              </div>
              <button onClick={() => setAgendaModal(null)} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: '16px 0' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Fecha y hora de visita <span style={{ color: '#f87171' }}>*</span></label>
                <input
                  type="datetime-local"
                  value={agendaModal.fechaVisita}
                  min={new Date().toISOString().slice(0, 16)}
                  onChange={e => setAgendaModal(prev => prev ? { ...prev, fechaVisita: e.target.value } : null)}
                  style={{ ...inputStyle, colorScheme: 'dark' }}
                />
                <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#6b7280' }}>Fecha y hora exacta en la que se realizará la visita al lead.</p>
              </div>
            </div>
            {!agendaModal.fechaVisita && (
              <p style={{ margin: '12px 0 0', fontSize: '12px', color: '#f87171' }}>La fecha de visita es obligatoria para agendar.</p>
            )}
            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              <button onClick={() => setAgendaModal(null)} style={{ flex: 1, padding: '11px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
              <button
                onClick={guardarAgenda}
                disabled={agendaSaving || !agendaModal.fechaVisita}
                style={{ flex: 1, padding: '11px', background: agendaSaving || !agendaModal.fechaVisita ? '#374151' : 'linear-gradient(135deg, #7c3aed, #6366f1)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: agendaSaving || !agendaModal.fechaVisita ? 'not-allowed' : 'pointer' }}>
                {agendaSaving ? 'Guardando...' : '📅 Confirmar agenda'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Panel lateral edición */}
      {editando && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', justifyContent: 'flex-end' }}>
          <div ref={panelRef} style={{ background: '#111218', borderLeft: '1px solid #2e3040', width: '100%', maxWidth: '420px', height: '100%', boxSizing: 'border-box', overflowY: 'auto', padding: '28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', color: '#f3f4f6', fontWeight: 700 }}>{nombreCompleto(editando)}</h3>
                <span style={{ fontSize: '13px', color: '#6b7280' }}>{editando.telefono ?? ''}</span>
              </div>
              <button onClick={() => setEditando(null)} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />
            <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Datos del contacto</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div><label style={labelStyle}>Nombre</label><input type="text" value={editForm.nombre ?? ''} onChange={e => setEditForm(p => ({ ...p, nombre: e.target.value }))} style={inputStyle} /></div>
              <div><label style={labelStyle}>Apellido</label><input type="text" value={editForm.apellido ?? ''} onChange={e => setEditForm(p => ({ ...p, apellido: e.target.value }))} style={inputStyle} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div><label style={labelStyle}>Teléfono</label><input type="text" value={editForm.telefono ?? ''} onChange={e => setEditForm(p => ({ ...p, telefono: e.target.value }))} style={inputStyle} /></div>
              <div><label style={labelStyle}>Edad</label><input type="number" min={0} max={120} value={editForm.edad ?? ''} onChange={e => setEditForm(p => ({ ...p, edad: e.target.value ? Number(e.target.value) : undefined }))} style={inputStyle} placeholder="Años" /></div>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />
            <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#4b5163', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Información del lead</p>
            <div><label style={labelStyle}>Interés</label>
              <select value={editForm.interes ?? ''} onChange={e => setEditForm(p => ({ ...p, interes: (e.target.value || undefined) as Interes | undefined }))} style={inputStyle}>
                <option value="">Seleccionar...</option>{INTERESES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            {/* Sección de agenda para Pospuesto en el panel de edición */}
            {editForm.interes === 'Pospuesto' && (
              <div style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.2)', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#d8b4fe', textTransform: 'uppercase', letterSpacing: '0.5px' }}>📅 Agenda de pospuesto</p>
                  {editForm.fecha_visita && (
                    <button
                      type="button"
                      onClick={() => setEditForm(p => ({ ...p, fecha_visita: null, fecha_pospuesto: null }))}
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: '#f87171', fontSize: '10px', padding: '4px 8px', cursor: 'pointer', fontWeight: 600 }}>
                      CANCELAR CITA
                    </button>
                  )}
                </div>
                <div>
                  <label style={labelStyle}>Fecha y hora de visita <span style={{ color: '#f87171' }}>*</span></label>
                  <input
                    type="datetime-local"
                    value={editForm.fecha_visita ? editForm.fecha_visita.slice(0, 16) : ''}
                    onChange={e => setEditForm(p => ({ ...p, fecha_visita: e.target.value ? new Date(e.target.value).toISOString() : null }))}
                    style={{ ...inputStyle, colorScheme: 'dark' }}
                  />
                </div>
              </div>
            )}
            <div><label style={labelStyle}>Trazabilidad</label>
              <select value={editForm.trazabilidad ?? ''} onChange={e => setEditForm(p => ({ ...p, trazabilidad: (e.target.value || undefined) as Trazabilidad | undefined }))} style={inputStyle}>
                <option value="">Seleccionar...</option>{TRAZABILIDAD.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div><label style={labelStyle}>Jornada de interés</label>
              <select value={editForm.jornada_interes ?? ''} onChange={e => setEditForm(p => ({ ...p, jornada_interes: (e.target.value || undefined) as JornadaInteres | undefined }))} style={inputStyle}>
                <option value="">Seleccionar...</option>{JORNADAS.map(j => <option key={j} value={j}>{j}</option>)}
              </select>
            </div>
            <div><label style={labelStyle}>Prioridad</label>
              <select value={editForm.prioridad ?? ''} onChange={e => setEditForm(p => ({ ...p, prioridad: (e.target.value || undefined) as Prioridad | undefined }))} style={inputStyle}>
                <option value="">Seleccionar...</option>{PRIORIDADES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            {editError && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{editError}</p>}
            <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '8px' }}>
              <button onClick={() => setEditando(null)} style={{ flex: 1, padding: '11px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}>Cancelar</button>
              <button onClick={guardar} disabled={editSaving} style={{ flex: 1, padding: '11px', background: editSaving ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: editSaving ? 'not-allowed' : 'pointer' }}>
                {editSaving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
