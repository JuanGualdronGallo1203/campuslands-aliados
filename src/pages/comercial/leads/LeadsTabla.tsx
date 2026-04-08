import { useRef, useState } from 'react'
import {
  type LeadComercial,
  type LeadFormData,
  type Trazabilidad,
  type JornadaInteres,
  type Interes,
  type Prioridad,
} from '../../../services/comercial.service'

const TRAZABILIDAD: Trazabilidad[] = ['En proceso', 'Agendado', 'Sandbox', 'Activo', 'Expulsado', 'Retirado', 'Egresado']
const JORNADAS: JornadaInteres[] = ['Diurna Presencial', 'Nocturna Presencial', 'Nocturna Virtual']
const INTERESES: Interes[] = ['Interesado', 'No interesado', 'Indeciso']
const PRIORIDADES: Prioridad[] = ['Baja', 'Media', 'Alta', 'VIP']

export const TRAZABILIDAD_COLOR: Record<string, { bg: string; color: string }> = {
  'En proceso': { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24' },
  'Agendado':   { bg: 'rgba(99,102,241,0.15)',  color: '#818cf8' },
  'Sandbox':    { bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf' },
  'Activo':     { bg: 'rgba(16,185,129,0.15)',  color: '#6ee7b7' },
  'Expulsado':  { bg: 'rgba(239,68,68,0.15)',   color: '#fca5a5' },
  'Retirado':   { bg: 'rgba(107,114,128,0.15)', color: '#9ca3af' },
  'Egresado':   { bg: 'rgba(59,130,246,0.15)',  color: '#93c5fd' },
}

export const INTERES_COLOR: Record<string, { bg: string; color: string }> = {
  'Interesado':    { bg: 'rgba(16,185,129,0.15)', color: '#6ee7b7' },
  'No interesado': { bg: 'rgba(239,68,68,0.15)',  color: '#fca5a5' },
  'Indeciso':      { bg: 'rgba(245,158,11,0.15)', color: '#fbbf24' },
}

export const PRIORIDAD_COLOR: Record<string, { bg: string; color: string }> = {
  'Baja':  { bg: 'rgba(107,114,128,0.15)', color: '#9ca3af' },
  'Media': { bg: 'rgba(59,130,246,0.15)',  color: '#93c5fd' },
  'Alta':  { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24' },
  'VIP':   { bg: 'rgba(168,85,247,0.15)',  color: '#d8b4fe' },
}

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

export function nombreCompleto(l: LeadComercial): string {
  return [l.nombre, l.segundo_nombre, l.apellido, l.segund_apellido].filter(Boolean).join(' ')
}

interface Props {
  leads: LeadComercial[]
  onSeguimiento: (lead: LeadComercial) => void
  onContactado: (lead: LeadComercial) => void
  onComentario: (lead: LeadComercial, texto: string) => void
  onEditar: (referidoId: number, editForm: Partial<LeadFormData>) => Promise<string | null>
}

export default function LeadsTabla({ leads, onSeguimiento, onContactado, onComentario, onEditar }: Props) {
  const [editingComentario, setEditingComentario] = useState<number | null>(null)
  const [comentarioTemp, setComentarioTemp] = useState('')
  const [pendingSeguimiento, setPendingSeguimiento] = useState<LeadComercial | null>(null)
  const [editando, setEditando] = useState<LeadComercial | null>(null)
  const [editForm, setEditForm] = useState<Partial<LeadFormData>>({})
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  function abrirEdicion(lead: LeadComercial) {
    setEditando(lead)
    setEditForm({
      nombre: lead.nombre, apellido: lead.apellido ?? '',
      telefono: lead.telefono ?? '', edad: lead.edad,
      interes: lead.interes, trazabilidad: lead.trazabilidad,
      jornada_interes: lead.jornada_interes, seguimiento: lead.seguimiento,
      prioridad: lead.prioridad,
    })
    setEditError(null)
  }

  async function guardar() {
    if (!editando) return
    setEditSaving(true)
    const err = await onEditar(editando.referido_id, editForm)
    setEditSaving(false)
    if (err) { setEditError(err); return }
    setEditando(null)
  }

  if (leads.length === 0) {
    return <p style={{ color: '#4b5163', fontSize: '14px', padding: '16px' }}>Sin leads en esta sección.</p>
  }

  return (
    <>
      <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', overflow: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              {['Nombre', 'Teléfono', 'Edad', 'Prioridad', 'Interés', 'Trazabilidad', 'Jornada', 'Aliado', 'Seguimiento', 'Contactado', 'Comentario', ''].map(h => (
                <th key={h} style={thStyle}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map(l => {
              const trazColor = l.trazabilidad ? TRAZABILIDAD_COLOR[l.trazabilidad] : null
              return (
                <tr key={l.lead_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.2s', backgroundColor: 'transparent' }} onMouseOver={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.015)'} onMouseOut={e => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td data-label="Nombre" style={{ ...tdStyle, color: '#f3f4f6', fontWeight: 500, whiteSpace: 'nowrap' }}>{nombreCompleto(l)}</td>
                  <td data-label="Teléfono" style={{ ...tdStyle, color: '#9ca3af', whiteSpace: 'nowrap' }}>{l.telefono ?? '—'}</td>
                  <td data-label="Edad" style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>
                    {l.edad != null ? `${l.edad} años` : '—'}
                  </td>
                  <td data-label="Prioridad" style={tdStyle}>
                    {l.prioridad ? (
                      <span style={{ padding: '3px 9px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, background: PRIORIDAD_COLOR[l.prioridad]?.bg, color: PRIORIDAD_COLOR[l.prioridad]?.color, whiteSpace: 'nowrap' }}>
                        {l.prioridad}
                      </span>
                    ) : <span style={{ color: '#4b5163' }}>—</span>}
                  </td>
                  <td data-label="Interés" style={{ ...tdStyle, fontSize: '13px' }}>
                    {l.interes ? (
                      <span style={{ padding: '3px 9px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: INTERES_COLOR[l.interes]?.bg, color: INTERES_COLOR[l.interes]?.color, whiteSpace: 'nowrap' }}>
                        {l.interes}
                      </span>
                    ) : <span style={{ color: '#4b5163' }}>—</span>}
                  </td>
                  <td data-label="Trazabilidad" style={tdStyle}>
                    {trazColor ? (
                      <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: trazColor.bg, color: trazColor.color, whiteSpace: 'nowrap' }}>
                        {l.trazabilidad}
                      </span>
                    ) : <span style={{ color: '#4b5163' }}>—</span>}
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
                  <td data-label="Comentario" style={{ ...tdStyle, minWidth: '180px' }}>
                    {editingComentario === l.lead_id ? (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input value={comentarioTemp} onChange={e => setComentarioTemp(e.target.value)}
                          style={{ ...inputStyle, padding: '5px 8px', fontSize: '13px' }} autoFocus
                          onKeyDown={e => { if (e.key === 'Enter') { onComentario(l, comentarioTemp); setEditingComentario(null) } }}
                        />
                        <button onClick={() => { onComentario(l, comentarioTemp); setEditingComentario(null) }} style={{ padding: '4px 10px', background: '#6366f1', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '12px', cursor: 'pointer' }}>✓</button>
                        <button onClick={() => setEditingComentario(null)} style={{ padding: '4px 10px', background: '#232530', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '12px', cursor: 'pointer' }}>✕</button>
                      </div>
                    ) : (
                      <span onClick={() => { setEditingComentario(l.lead_id); setComentarioTemp(l.comentarios ?? '') }}
                        style={{ color: l.comentarios ? '#9ca3af' : '#4b5163', fontSize: '13px', cursor: 'pointer', display: 'block', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                        title={l.comentarios ?? 'Click para agregar comentario'}>
                        {l.comentarios || 'Agregar...'}
                      </span>
                    )}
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
