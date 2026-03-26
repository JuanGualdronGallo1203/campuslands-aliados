import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

interface Stats {
  comerciales: number
  aliados: number
  leads: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({ comerciales: 0, aliados: 0, leads: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchStats() {
      const [comercialesRes, aliadosRes, leadsRes] = await Promise.all([
        supabase.from('comercial').select('id', { count: 'exact', head: true }),
        supabase.from('aliado').select('id', { count: 'exact', head: true }),
        supabase.from('leads').select('id', { count: 'exact', head: true }),
      ])
      setStats({
        comerciales: comercialesRes.count ?? 0,
        aliados: aliadosRes.count ?? 0,
        leads: leadsRes.count ?? 0,
      })
      setLoading(false)
    }
    fetchStats()
  }, [])

  const cards = [
    { label: 'Comerciales', value: stats.comerciales, color: '#6366f1' },
    { label: 'Aliados', value: stats.aliados, color: '#7c3aed' },
    { label: 'Leads totales', value: stats.leads, color: '#0ea5e9' },
  ]

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Dashboard</h1>
          <p>Resumen general de la plataforma</p>
        </div>
      </div>

      <div className="admin-content">
        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando estadísticas...</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            {cards.map(card => (
              <div key={card.label} style={{
                background: '#1a1c25',
                borderRadius: '12px',
                padding: '24px',
                borderLeft: `3px solid ${card.color}`,
              }}>
                <p style={{ color: '#9ca3af', fontSize: '13px', margin: '0 0 8px' }}>{card.label}</p>
                <p style={{ color: '#fff', fontSize: '36px', fontWeight: 700, margin: 0 }}>{card.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
