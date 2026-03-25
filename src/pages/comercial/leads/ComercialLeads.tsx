import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getComercialPerfil,
  listarLeadsComercial,
  crearLead,
  actualizarLead,
  toggleSeguimientoLead,
  type LeadComercial,
  type LeadFormData,
  type Trazabilidad,
  type JornadaInteres,
  type Interes,
} from '../../../services/comercial.service'

const TRAZABILIDAD: Trazabilidad[] = ['En proceso', 'Agendado', 'Sandbox', 'Activo']
const JORNADAS: JornadaInteres[] = ['Diurna Presencial', 'Nocturna Presencial', 'Nocturna Virtual']
const INTERESES: Interes[] = ['Interesado', 'No interesado', 'Indeciso']

const TRAZABILIDAD_COLOR: Record<string, { bg: string; color: string }> = {
  'En proceso': { bg: 'rgba(245,158,11,0.15)',  color: '#fbbf24' },
  'Agendado':   { bg: 'rgba(99,102,241,0.15)',  color: '#818cf8' },
  'Sandbox':    { bg: 'rgba(20,184,166,0.15)',  color: '#2dd4bf' },
  'Activo':     { bg: 'rgba(16,185,129,0.15)',  color: '#6ee7b7' },
}

const inputStyle = {
  width: '100%', background: '#111218', border: '1px solid #2e3040',
  borderRadius: '8px', padding: '10px 12px', fontSize: '14px',
  color: '#f3f4f6', outline: 'none', boxSizing: 'border-box' as const,
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '13px', color: '#d1d5db', marginBottom: '5px', fontWeight: 500,
}

const emptyForm: LeadFormData = {
  nombre: '',
  apellido: '',
  telefono: '',
  fecha_nacimiento: '',
  interes: undefined,
  trazabilidad: undefined,
  jornada_interes: undefined,
  comentarios: '',
  seguimiento: false,
}

function calcularEdad(fecha?: string): string {
  if (!fecha) return '—'
  const hoy = new Date()
  const nac = new Date(fecha)
  const edad = hoy.getFullYear() - nac.getFullYear()
  const cumple = hoy.getMonth() > nac.getMonth() ||
    (hoy.getMonth() === nac.getMonth() && hoy.getDate() >= nac.getDate())
  return `${cumple ? edad : edad - 1} años`
}

export default function ComercialLeads() {
  const { user } = useAuth()
  const [comercialId, setComercialId] = useState<number | null>(null)
  const [leads, setLeads] = useState<LeadComercial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  // Modal nuevo lead
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<LeadFormData>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Panel edición lateral
  const [editando, setEditando] = useState<LeadComercial | null>(null)
  const [editForm, setEditForm] = useState<Partial<LeadFormData>>({})
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!user?.id) return
    getComercialPerfil(user.id).then(({ data }) => {
      if (!data?.id) return
      setComercialId(data.id)
      listarLeadsComercial(data.id).then(({ data: l, error: e }) => {
        if (e) setError(e)
        else setLeads(l ?? [])
        setLoading(false)
      })
    })
  }, [user])

  async function recargar(id: number) {
    const { data } = await listarLeadsComercial(id)
    setLeads(data ?? [])
  }

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault()
    if (!comercialId) return
    setSaving(true)
    setFormError(null)
    const { error: err } = await crearLead(comercialId, form)
    setSaving(false)
    if (err) { setFormError(err); return }
    setShowModal(false)
    setForm(emptyForm)
    recargar(comercialId)
  }

  function handleAbrirEdicion(lead: LeadComercial) {
    setEditando(lead)
    setEditForm({
      nombre: lead.nombre,
      apellido: lead.apellido ?? '',
      telefono: lead.telefono ?? '',
      fecha_nacimiento: lead.fecha_nacimiento ?? '',
      interes: lead.interes,
      trazabilidad: lead.trazabilidad,
      jornada_interes: lead.jornada_interes,
      comentarios: lead.comentarios ?? '',
      seguimiento: lead.seguimiento,
    })
    setEditError(null)
  }

  async function handleGuardarEdicion() {
    if (!editando || !comercialId) return
    setEditSaving(true)
    setEditError(null)
    const { error: err } = await actualizarLead(editando.referido_id, editForm)
    setEditSaving(false)
    if (err) { setEditError(err); return }
    setLeads(prev => prev.map(l =>
      l.referido_id === editando.referido_id
        ? { ...l, ...editForm, nombre: editForm.nombre ?? l.nombre }
        : l
    ))
    setEditando(null)
  }

  async function handleToggleSeguimiento(lead: LeadComercial) {
    const nuevo = !lead.seguimiento
    await toggleSeguimientoLead(lead.referido_id, nuevo)
    setLeads(prev => prev.map(l => l.referido_id === lead.referido_id ? { ...l, seguimiento: nuevo } : l))
    if (editando?.referido_id === lead.referido_id) {
      setEditando(prev => prev ? { ...prev, seguimiento: nuevo } : prev)
      setEditForm(prev => ({ ...prev, seguimiento: nuevo }))
    }
  }

  // Cerrar modal al click fuera
  useEffect(() => {
    function outside(e: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setShowModal(false)
        setForm(emptyForm)
      }
    }
    if (showModal) document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [showModal])

  const filtrados = leads.filter(l => {
    const q = search.toLowerCase()
    return (
      l.nombre?.toLowerCase().includes(q) ||
      l.apellido?.toLowerCase().includes(q) ||
      l.telefono?.toLowerCase().includes(q)
    )
  })

  const thStyle = {
    padding: '13px 14px', textAlign: 'left' as const, fontSize: '11px',
    fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' as const,
    letterSpacing: '0.5px', whiteSpace: 'nowrap' as const,
  }
  const tdStyle = { padding: '13px 14px', fontSize: '14px' }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Mis leads</h1>
          <p>{leads.length} lead{leads.length !== 1 ? 's' : ''} asignados</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          style={{
            padding: '9px 18px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
            border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px',
            fontWeight: 500, cursor: 'pointer',
          }}
        >
          + Nuevo lead
        </button>
      </div>

      <div className="admin-content">
        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <input
          type="text"
          placeholder="Buscar por nombre, apellido o teléfono..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%', maxWidth: '360px', background: '#111218',
            border: '1px solid #2e3040', borderRadius: '8px',
            padding: '10px 14px', fontSize: '14px', color: '#f3f4f6',
            outline: 'none', marginBottom: '16px', boxSizing: 'border-box' as const,
          }}
        />

        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando leads...</p>
        ) : filtrados.length === 0 ? (
          <p style={{ color: '#6b7280' }}>{search ? 'Sin resultados.' : 'No tienes leads aún.'}</p>
        ) : (
          <div style={{ background: '#1a1c25', borderRadius: '12px', overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '780px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2030' }}>
                  {['Nombre', 'Teléfono', 'Edad', 'Interés', 'Trazabilidad', 'Jornada', 'Seguimiento', 'Acciones'].map(h => (
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtrados.map(l => {
                  const trazColor = l.trazabilidad ? TRAZABILIDAD_COLOR[l.trazabilidad] : null
                  return (
                    <tr key={l.lead_id} style={{ borderBottom: '1px solid #1e2030' }}>
                      <td style={{ ...tdStyle, color: '#f3f4f6', fontWeight: 500 }}>
                        {l.nombre} {l.apellido ?? ''}
                      </td>
                      <td style={{ ...tdStyle, color: '#9ca3af' }}>{l.telefono ?? '—'}</td>
                      <td style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px' }}>
                        {calcularEdad(l.fecha_nacimiento)}
                      </td>
                      <td style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px' }}>{l.interes ?? '—'}</td>
                      <td style={tdStyle}>
                        {trazColor ? (
                          <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500, background: trazColor.bg, color: trazColor.color }}>
                            {l.trazabilidad}
                          </span>
                        ) : <span style={{ color: '#4b5163' }}>—</span>}
                      </td>
                      <td style={{ ...tdStyle, color: '#9ca3af', fontSize: '13px' }}>{l.jornada_interes ?? '—'}</td>
                      <td style={tdStyle}>
                        <button
                          onClick={() => handleToggleSeguimiento(l)}
                          style={{
                            padding: '4px 12px', borderRadius: '20px', border: 'none',
                            fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                            background: l.seguimiento ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
                            color: l.seguimiento ? '#6ee7b7' : '#9ca3af',
                          }}
                        >
                          {l.seguimiento ? 'Sí' : 'No'}
                        </button>
                      </td>
                      <td style={tdStyle}>
                        <button
                          onClick={() => handleAbrirEdicion(l)}
                          style={{ padding: '6px 14px', background: '#232530', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer' }}
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modal nuevo lead ── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '20px' }}>
          <div ref={modalRef} style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ color: '#f3f4f6', fontSize: '18px', fontWeight: 600, margin: 0 }}>Nuevo lead</h3>
              <button onClick={() => { setShowModal(false); setForm(emptyForm) }} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '20px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>

            <form onSubmit={handleCrear} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Datos del contacto</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Nombre <span style={{ color: '#f87171' }}>*</span></label>
                  <input type="text" value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))} required style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Apellido <span style={{ color: '#f87171' }}>*</span></label>
                  <input type="text" value={form.apellido} onChange={e => setForm(p => ({ ...p, apellido: e.target.value }))} required style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Teléfono <span style={{ color: '#f87171' }}>*</span></label>
                <input type="text" value={form.telefono} onChange={e => setForm(p => ({ ...p, telefono: e.target.value }))} required style={inputStyle} />
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: '4px 0' }} />
              <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#4b5163', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Información del lead</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Fecha de nacimiento</label>
                  <input type="date" value={form.fecha_nacimiento ?? ''} onChange={e => setForm(p => ({ ...p, fecha_nacimiento: e.target.value }))} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Interés</label>
                  <select value={form.interes ?? ''} onChange={e => setForm(p => ({ ...p, interes: (e.target.value || undefined) as Interes | undefined }))} style={inputStyle}>
                    <option value="">Seleccionar...</option>
                    {INTERESES.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Trazabilidad</label>
                  <select value={form.trazabilidad ?? ''} onChange={e => setForm(p => ({ ...p, trazabilidad: (e.target.value || undefined) as Trazabilidad | undefined }))} style={inputStyle}>
                    <option value="">Seleccionar...</option>
                    {TRAZABILIDAD.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Jornada de interés</label>
                  <select value={form.jornada_interes ?? ''} onChange={e => setForm(p => ({ ...p, jornada_interes: (e.target.value || undefined) as JornadaInteres | undefined }))} style={inputStyle}>
                    <option value="">Seleccionar...</option>
                    {JORNADAS.map(j => <option key={j} value={j}>{j}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Comentarios</label>
                <textarea value={form.comentarios ?? ''} onChange={e => setForm(p => ({ ...p, comentarios: e.target.value }))} placeholder="Notas adicionales..." rows={3} style={{ ...inputStyle, resize: 'vertical' as const }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setForm(p => ({ ...p, seguimiento: !p.seguimiento }))}
                  style={{
                    padding: '5px 14px', borderRadius: '20px', border: 'none', cursor: 'pointer',
                    fontSize: '13px', fontWeight: 600,
                    background: form.seguimiento ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
                    color: form.seguimiento ? '#6ee7b7' : '#9ca3af',
                  }}
                >
                  Seguimiento: {form.seguimiento ? 'Sí' : 'No'}
                </button>
              </div>

              {formError && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{formError}</p>}

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button type="button" onClick={() => { setShowModal(false); setForm(emptyForm) }}
                  style={{ flex: 1, padding: '11px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" disabled={saving}
                  style={{ flex: 1, padding: '11px', background: saving ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Guardando...' : 'Crear lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Panel lateral edición ── */}
      {editando && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', justifyContent: 'flex-end' }}>
          <div
            ref={panelRef}
            style={{ background: '#111218', borderLeft: '1px solid #2e3040', width: '100%', maxWidth: '420px', height: '100%', overflowY: 'auto', padding: '28px', display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', color: '#f3f4f6', fontWeight: 700 }}>
                  {editando.nombre} {editando.apellido ?? ''}
                </h3>
                <span style={{ fontSize: '13px', color: '#6b7280' }}>{editando.telefono ?? ''}</span>
              </div>
              <button onClick={() => setEditando(null)} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />

            <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Datos del contacto</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Nombre <span style={{ color: '#f87171' }}>*</span></label>
                <input
                  type="text"
                  value={editForm.nombre ?? ''}
                  onChange={e => setEditForm(p => ({ ...p, nombre: e.target.value }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Apellido</label>
                <input
                  type="text"
                  value={editForm.apellido ?? ''}
                  onChange={e => setEditForm(p => ({ ...p, apellido: e.target.value }))}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Teléfono</label>
              <input
                type="text"
                value={editForm.telefono ?? ''}
                onChange={e => setEditForm(p => ({ ...p, telefono: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid #1e2030', margin: 0 }} />
            <p style={{ margin: 0, fontSize: '11px', fontWeight: 600, color: '#4b5163', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Información del lead</p>

            <div>
              <label style={labelStyle}>Fecha de nacimiento</label>
              <input
                type="date"
                value={editForm.fecha_nacimiento ?? ''}
                onChange={e => setEditForm(p => ({ ...p, fecha_nacimiento: e.target.value }))}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Interés</label>
              <select
                value={editForm.interes ?? ''}
                onChange={e => setEditForm(p => ({ ...p, interes: (e.target.value || undefined) as Interes | undefined }))}
                style={inputStyle}
              >
                <option value="">Seleccionar...</option>
                {INTERESES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Trazabilidad</label>
              <select
                value={editForm.trazabilidad ?? ''}
                onChange={e => setEditForm(p => ({ ...p, trazabilidad: (e.target.value || undefined) as Trazabilidad | undefined }))}
                style={inputStyle}
              >
                <option value="">Seleccionar...</option>
                {TRAZABILIDAD.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Jornada de interés</label>
              <select
                value={editForm.jornada_interes ?? ''}
                onChange={e => setEditForm(p => ({ ...p, jornada_interes: (e.target.value || undefined) as JornadaInteres | undefined }))}
                style={inputStyle}
              >
                <option value="">Seleccionar...</option>
                {JORNADAS.map(j => <option key={j} value={j}>{j}</option>)}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Comentarios</label>
              <textarea
                value={editForm.comentarios ?? ''}
                onChange={e => setEditForm(p => ({ ...p, comentarios: e.target.value }))}
                placeholder="Notas adicionales..."
                rows={4}
                style={{ ...inputStyle, resize: 'vertical' as const }}
              />
            </div>

            <div>
              <label style={labelStyle}>Seguimiento</label>
              <button
                onClick={() => setEditForm(p => ({ ...p, seguimiento: !p.seguimiento }))}
                style={{
                  padding: '6px 16px', borderRadius: '20px', border: 'none', cursor: 'pointer',
                  fontSize: '13px', fontWeight: 600,
                  background: editForm.seguimiento ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
                  color: editForm.seguimiento ? '#6ee7b7' : '#9ca3af',
                }}
              >
                {editForm.seguimiento ? 'Sí' : 'No'}
              </button>
            </div>

            {editError && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{editError}</p>}

            <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '8px' }}>
              <button
                onClick={() => setEditando(null)}
                style={{ flex: 1, padding: '11px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleGuardarEdicion}
                disabled={editSaving}
                style={{
                  flex: 1, padding: '11px',
                  background: editSaving ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  border: 'none', borderRadius: '8px', color: '#fff',
                  fontSize: '14px', fontWeight: 600, cursor: editSaving ? 'not-allowed' : 'pointer',
                }}
              >
                {editSaving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
