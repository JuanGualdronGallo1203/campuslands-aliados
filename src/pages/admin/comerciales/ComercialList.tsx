import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listarComerciales, toggleActivo, eliminarComercial } from '../../../services/comerciales.service'
import type { Comercial } from '../../../types'
import { ROUTES } from '../../../constants/routes'

export default function ComercialList() {
  const [comerciales, setComerciales] = useState<Comercial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => { cargar() }, [])

  async function cargar() {
    setLoading(true)
    const { data, error } = await listarComerciales()
    if (error) setError(error)
    else setComerciales(data ?? [])
    setLoading(false)
  }

  async function handleToggle(comercial: Comercial) {
    const { error } = await toggleActivo(comercial.id, !comercial.activo)
    if (error) { setError(error); return }
    setComerciales(prev =>
      prev.map(c => c.id === comercial.id ? { ...c, activo: !c.activo } : c)
    )
  }

  async function handleEliminar(comercial: Comercial) {
    if (!window.confirm(`¿Eliminar a ${comercial.nombre} ${comercial.apellido ?? ''}? Esta acción no se puede deshacer.`)) return
    const { error } = await eliminarComercial(comercial.id)
    if (error) { setError(error); return }
    setComerciales(prev => prev.filter(c => c.id !== comercial.id))
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Comerciales</h1>
          <p>Gestión del equipo comercial</p>
        </div>
        <button
          onClick={() => navigate(ROUTES.ADMIN_COMERCIALES_NUEVO)}
          style={{
            padding: '9px 18px',
            background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
            border: 'none',
            borderRadius: '8px',
            color: '#fff',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          + Nuevo comercial
        </button>
      </div>

      <div className="admin-content">
        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando...</p>
        ) : comerciales.length === 0 ? (
          <p style={{ color: '#6b7280' }}>No hay comerciales registrados aún.</p>
        ) : (
          <div style={{ background: '#1a1c25', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2030' }}>
                  {['Nombre', 'Correo', 'Teléfono', 'Estado', 'Acciones'].map(h => (
                    <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comerciales.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #1e2030' }}>
                    <td style={{ padding: '14px 16px', color: '#f3f4f6', fontSize: '14px' }}>
                      {c.nombre} {c.apellido}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '14px' }}>{c.correo ?? '—'}</td>
                    <td style={{ padding: '14px 16px', color: '#9ca3af', fontSize: '14px' }}>{c.telefono ?? '—'}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <button
                        onClick={() => handleToggle(c)}
                        style={{
                          padding: '4px 12px',
                          borderRadius: '20px',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          background: c.activo ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                          color: c.activo ? '#6ee7b7' : '#fca5a5',
                        }}
                      >
                        {c.activo ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td style={{ padding: '14px 16px', display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => navigate(ROUTES.ADMIN_COMERCIALES_EDITAR.replace(':id', String(c.id)))}
                        style={{ padding: '6px 14px', background: '#232530', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleEliminar(c)}
                        style={{ padding: '6px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: '#fca5a5', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
