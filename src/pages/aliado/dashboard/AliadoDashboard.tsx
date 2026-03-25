import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getAliadoPerfil,
  getAliadoStats,
  getUltimos5Meses,
  type AliadoPerfil,
  type AliadoStats,
  type MesData,
} from '../../../services/aliado.service'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'

function StatCard({ label, value, prefix = '' }: { label: string; value: number; prefix?: string }) {
  return (
    <div style={{ background: '#1a1c25', borderRadius: '12px', padding: '24px', borderLeft: '3px solid #6366f1' }}>
      <p style={{ color: '#9ca3af', fontSize: '13px', margin: '0 0 8px' }}>{label}</p>
      <p style={{ color: '#fff', fontSize: '32px', fontWeight: 700, margin: 0 }}>
        {prefix}{value.toLocaleString('es-CO')}
      </p>
    </div>
  )
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '8px', padding: '10px 14px', fontSize: '13px' }}>
      <p style={{ color: '#9ca3af', margin: '0 0 4px' }}>{label}</p>
      <p style={{ color: '#818cf8', margin: '0 0 2px' }}>Referidos: <strong>{payload[0]?.value}</strong></p>
      <p style={{ color: '#6ee7b7', margin: 0 }}>Ganancia: <strong>${payload[0]?.payload?.ganancia?.toLocaleString('es-CO')}</strong></p>
    </div>
  )
}

export default function AliadoDashboard() {
  const { user } = useAuth()
  const [perfil, setPerfil] = useState<AliadoPerfil | null>(null)
  const [stats, setStats] = useState<AliadoStats | null>(null)
  const [meses, setMeses] = useState<MesData[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!user?.id) return
    async function cargar() {
      const { data: p } = await getAliadoPerfil(user!.id)
      if (!p) { setLoading(false); return }
      setPerfil(p)
      const [s, m] = await Promise.all([
        getAliadoStats(p.id, p.codigo_aliado ?? ''),
        getUltimos5Meses(p.id, p.codigo_aliado ?? ''),
      ])
      setStats(s)
      setMeses(m)
      setLoading(false)
    }
    cargar()
  }, [user])

  function copiarCodigo() {
    if (!perfil?.codigo_aliado) return
    navigator.clipboard.writeText(perfil.codigo_aliado)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <>
        <div className="admin-topbar"><div><h1>Dashboard</h1></div></div>
        <div className="admin-content"><p style={{ color: '#6b7280' }}>Cargando...</p></div>
      </>
    )
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Bienvenido, {perfil?.nombre}</h1>
          <p>Resumen de tu actividad como aliado</p>
        </div>
      </div>

      <div className="admin-content" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <StatCard label="Total referidos" value={stats?.totalReferidos ?? 0} />
          <StatCard label="Ganancia este mes" value={stats?.gananciaMes ?? 0} prefix="$" />
          <StatCard label="Total ganado" value={stats?.gananciaTotal ?? 0} prefix="$" />
        </div>

        {/* Gráfico + Código */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          {/* Gráfico últimos 5 meses */}
          <div style={{ background: '#1a1c25', borderRadius: '12px', padding: '24px' }}>
            <p style={{ color: '#fff', fontWeight: 600, fontSize: '15px', margin: '0 0 20px' }}>
              Referidos últimos 5 meses
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={meses} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2030" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                <Bar dataKey="referidos" fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Código de aliado */}
          <div style={{ background: '#1a1c25', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>
              🔗
            </div>
            <div>
              <p style={{ color: '#9ca3af', fontSize: '12px', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tu código de aliado</p>
              <p style={{ color: '#fff', fontSize: '22px', fontWeight: 700, margin: 0, letterSpacing: '2px' }}>
                {perfil?.codigo_aliado ?? '—'}
              </p>
            </div>
            <button
              onClick={copiarCodigo}
              style={{
                padding: '9px 20px',
                background: copied ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)',
                border: `1px solid ${copied ? 'rgba(16,185,129,0.3)' : 'rgba(99,102,241,0.3)'}`,
                borderRadius: '8px',
                color: copied ? '#6ee7b7' : '#818cf8',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {copied ? '¡Copiado!' : 'Copiar código'}
            </button>
            <p style={{ color: '#4b5163', fontSize: '12px', margin: 0 }}>
              Comparte este código para que tus referidos se registren
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
