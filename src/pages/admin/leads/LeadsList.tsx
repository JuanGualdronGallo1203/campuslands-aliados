import { useEffect, useState } from 'react'
import { listarTodosLosLeads } from '../../../services/leads.service'
import type { Lead } from '../../../types'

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

export default function LeadsList() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    listarTodosLosLeads().then(({ data, error }) => {
      if (error) setError(error)
      else setLeads(data ?? [])
      setLoading(false)
    })
  }, [])

  const filtered = leads.filter(l => {
    const q = search.toLowerCase()
    return (
      l.referido?.nombre?.toLowerCase().includes(q) ||
      l.referido?.apellido?.toLowerCase().includes(q) ||
      l.comercial?.nombre?.toLowerCase().includes(q)
    )
  })

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Leads</h1>
          <p>Todos los leads de todos los comerciales</p>
        </div>
        <input
          type="text"
          placeholder="Buscar por nombre o comercial..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            background: '#1a1c25',
            border: '1px solid #2e3040',
            borderRadius: '8px',
            padding: '9px 14px',
            fontSize: '14px',
            color: '#f3f4f6',
            outline: 'none',
            width: '260px',
          }}
        />
      </div>

      <div className="admin-content">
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
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2030' }}>
                  {['Referido', 'Interés', 'Trazabilidad', 'Jornada', 'Comercial', 'Fecha'].map(h => (
                    <th key={h} style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(lead => (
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
                      {lead.comercial ? `${lead.comercial.nombre} ${lead.comercial.apellido ?? ''}` : '—'}
                    </td>
                    <td data-label="Fecha" style={{ padding: '14px 16px', color: '#6b7280', fontSize: '13px', whiteSpace: 'nowrap' }}>
                      {lead.fecha_creacion
                        ? new Date(lead.fecha_creacion).toLocaleDateString('es-CO')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ padding: '12px 16px', borderTop: '1px solid #1e2030', fontSize: '13px', color: '#4b5163' }}>
              {filtered.length} lead{filtered.length !== 1 ? 's' : ''}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
