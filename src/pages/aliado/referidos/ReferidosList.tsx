import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { getAliadoPerfil } from '../../../services/aliado.service'
import {
  listarReferidos,
  crearReferido,
  type Referido,
  type ReferidoFormData,
} from '../../../services/referidos.service'

const PAGE_SIZE = 50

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
          style={{
            padding: '9px 18px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
            border: 'none', borderRadius: '8px', color: '#fff', fontSize: '14px',
            fontWeight: 500, cursor: 'pointer',
          }}
        >
          + Agregar referido
        </button>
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
            <div style={{ background: '#1a1c25', borderRadius: '12px', overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e2030' }}>
                    {['Nombre', 'Edad', 'Interés', 'Trazabilidad', 'Jornada', 'Comercial', 'Comentarios'].map(h => (
                      <th key={h} style={{ padding: '13px 14px', textAlign: 'left', fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {referidos.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #1e2030' }}>
                      <td data-label="Nombre" style={{ padding: '13px 14px', color: '#f3f4f6', fontSize: '14px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {[r.nombre, r.segundo_nombre, r.apellido, r.segund_apellido].filter(Boolean).join(' ')}
                      </td>
                      <td data-label="Edad" style={{ padding: '13px 14px', color: '#9ca3af', fontSize: '13px', whiteSpace: 'nowrap' }}>
                        {r.edad != null ? `${r.edad} años` : '—'}
                      </td>
                      <td data-label="Interés" style={{ padding: '13px 14px', fontSize: '13px', color: '#9ca3af' }}>{r.interes ?? '—'}</td>
                      <td data-label="Trazabilidad" style={{ padding: '13px 14px', fontSize: '13px', color: '#9ca3af' }}>{r.trazabilidad ?? '—'}</td>
                      <td data-label="Jornada" style={{ padding: '13px 14px', fontSize: '13px', color: '#9ca3af' }}>{r.jornada_interes ?? '—'}</td>
                      <td data-label="Comercial" style={{ padding: '13px 14px', fontSize: '13px', color: '#9ca3af', whiteSpace: 'nowrap' }}>{r.nombre_comercial ?? '—'}</td>
                      <td data-label="Comentarios" style={{ padding: '13px 14px', minWidth: '180px', maxWidth: '200px' }}>
                        {r.comentarios ? (
                          <button
                            type="button"
                            onClick={() => setComentarioAbierto(r.comentarios!)}
                            style={{
                              background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                              color: '#9ca3af', fontSize: '13px', textAlign: 'left', width: '100%',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                              display: 'block',
                            }}
                            title="Ver comentario completo"
                          >
                            {r.comentarios}
                          </button>
                        ) : (
                          <span style={{ color: '#4b5163', fontSize: '13px' }}>—</span>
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
    </>
  )
}
