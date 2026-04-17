import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts'
import {
  fetchReferidosRaw,
  fetchAliadosRaw,
  fetchComisionesRaw,
  calcTrazabilidad,
  calcTendencia,
  calcTopAliados,
  calcJornada,
  calcComisionesPorMes,
  calcComisionesAnioActual,
  type TrazabilidadItem,
  type TendenciaItem,
  type TopAliadoItem,
  type JornadaItem,
  type ComisionMesItem,
} from '../../../services/informes.service'

// ── Colores ──────────────────────────────────────────────────────────────────
const COLORS = ['#6366f1', '#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6']

const CARD: React.CSSProperties = {
  background: '#13151e',
  border: '1px solid #2e3040',
  borderRadius: '12px',
  padding: '20px 24px',
}

const CARD_TITLE: React.CSSProperties = {
  fontSize: '14px',
  fontWeight: 600,
  color: '#d1d5db',
  marginBottom: '20px',
}

const TICK_STYLE = { fill: '#6b7280', fontSize: 12 }
const TOOLTIP_STYLE = { background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '8px', fontSize: '13px', color: '#f3f4f6' }

// ── Tooltip personalizado ────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ ...TOOLTIP_STYLE, padding: '10px 14px' }}>
      {label && <p style={{ margin: '0 0 6px', color: '#9ca3af', fontSize: '12px' }}>{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ margin: '2px 0', color: p.color ?? '#f3f4f6' }}>
          {p.name}: <strong>{typeof p.value === 'number' && p.name?.toLowerCase().includes('comisión')
            ? `$${p.value.toLocaleString()}`
            : p.value}</strong>
        </p>
      ))}
    </div>
  )
}

// ── Componente principal ─────────────────────────────────────────────────────
export default function Informes() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [trazabilidad, setTrazabilidad] = useState<TrazabilidadItem[]>([])
  const [tendencia, setTendencia] = useState<TendenciaItem[]>([])
  const [topAliados, setTopAliados] = useState<TopAliadoItem[]>([])
  const [jornada, setJornada] = useState<JornadaItem[]>([])
  const [comisionesMes, setComisionesMes] = useState<ComisionMesItem[]>([])

  // Totales rápidos
  const [totales, setTotales] = useState({ referidos: 0, aliados: 0, comisionTotal: 0 })

  useEffect(() => {
    async function cargar() {
      setLoading(true)
      try {
        const [referidos, aliados, comisiones] = await Promise.all([
          fetchReferidosRaw(),
          fetchAliadosRaw(),
          fetchComisionesRaw(),
        ])

        setTrazabilidad(calcTrazabilidad(referidos))
        setTendencia(calcTendencia(referidos, aliados))
        setTopAliados(calcTopAliados(referidos, aliados))
        setJornada(calcJornada(referidos))
        setComisionesMes(calcComisionesAnioActual(comisiones))
        const ahora = new Date()
        const mesActual = ahora.getMonth() + 1
        const anioActual = ahora.getFullYear()
        setTotales({
          referidos: referidos.length,
          aliados: aliados.length,
          comisionTotal: comisiones
            .filter(c => c.mes === mesActual && c.anio === anioActual)
            .reduce((s, c) => s + (c.ganancia_mes ?? 0), 0),
        })
      } catch (e) {
        setError('Error cargando los datos de informes.')
      } finally {
        setLoading(false)
      }
    }
    cargar()
  }, [])

  if (loading) return (
    <>
      <div className="admin-topbar"><div><h1>Informes</h1><p>Cargando datos...</p></div></div>
      <div className="admin-content">
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#6b7280', fontSize: '14px' }}>
          Cargando informes...
        </div>
      </div>
    </>
  )

  if (error) return (
    <>
      <div className="admin-topbar"><div><h1>Informes</h1></div></div>
      <div className="admin-content">
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '16px', fontSize: '14px' }}>
          {error}
        </div>
      </div>
    </>
  )

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Informes</h1>
          <p>Métricas y análisis generales de la plataforma</p>
        </div>
      </div>

      <div className="admin-content">

        {/* ── KPIs rápidos ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '24px' }}>
          {[
            { label: 'Total referidos', value: totales.referidos, color: '#6366f1' },
            { label: 'Total aliados', value: totales.aliados, color: '#7c3aed' },
            { label: 'Comisión mensual', value: `$${totales.comisionTotal.toLocaleString()}`, color: '#10b981' },
          ].map(k => (
            <div key={k.label} style={{ ...CARD, borderTop: `3px solid ${k.color}` }}>
              <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#6b7280' }}>{k.label}</p>
              <p style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#f3f4f6' }}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* ── Fila 1: Tendencia (ancho completo) ── */}
        <div style={{ ...CARD, marginBottom: '16px' }}>
          <p style={CARD_TITLE}>Nuevos referidos y aliados por mes (últimos 12 meses)</p>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={tendencia} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3040" />
              <XAxis dataKey="label" tick={TICK_STYLE} tickLine={false} axisLine={false} />
              <YAxis tick={TICK_STYLE} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '13px', color: '#9ca3af' }} />
              <Line type="monotone" dataKey="referidos" name="Referidos" stroke="#6366f1" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="aliados" name="Aliados" stroke="#10b981" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* ── Fila 2: Trazabilidad + Jornada ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px', marginBottom: '16px' }}>

          {/* Embudo trazabilidad */}
          <div style={CARD}>
            <p style={CARD_TITLE}>Embudo de referidos por trazabilidad</p>
            {trazabilidad.length === 0
              ? <EmptyChart />
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={trazabilidad} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2e3040" horizontal={false} />
                    <XAxis type="number" tick={TICK_STYLE} tickLine={false} axisLine={false} allowDecimals={false} />
                    <YAxis type="category" dataKey="etapa" tick={TICK_STYLE} tickLine={false} axisLine={false} width={100} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="total" name="Referidos" radius={[0, 4, 4, 0]}>
                      {trazabilidad.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )
            }
          </div>

          {/* Por jornada */}
          <div style={CARD}>
            <p style={CARD_TITLE}>Referidos por jornada de interés</p>
            {jornada.length === 0
              ? <EmptyChart />
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={jornada}
                      dataKey="total"
                      nameKey="jornada"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ jornada, percent }: any) => `${jornada} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {jornada.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#9ca3af' }} />
                  </PieChart>
                </ResponsiveContainer>
              )
            }
          </div>
        </div>

        {/* ── Fila 3: Referidos por mes + Comisiones por mes ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px', marginBottom: '16px' }}>

          {/* Referidos por mes */}
          <div style={CARD}>
            <p style={CARD_TITLE}>Total referidos por mes (últimos 12 meses)</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={tendencia} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2e3040" vertical={false} />
                <XAxis dataKey="label" tick={TICK_STYLE} tickLine={false} axisLine={false} />
                <YAxis tick={TICK_STYLE} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="referidos" name="Referidos" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Comisiones por mes */}
          <div style={CARD}>
            <p style={CARD_TITLE}>Total pagado en comisiones por mes ({new Date().getFullYear()})</p>
            {comisionesMes.reduce((s, c) => s + c.total, 0) === 0
              ? <EmptyChart mensaje="No hay comisiones registradas aún" />
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={comisionesMes} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2e3040" vertical={false} />
                    <XAxis dataKey="label" tick={TICK_STYLE} tickLine={false} axisLine={false} />
                    <YAxis tick={TICK_STYLE} tickLine={false} axisLine={false} allowDecimals={false}
                      tickFormatter={v => `$${v.toLocaleString()}`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="total" name="Comisión total" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )
            }
          </div>
        </div>

        {/* ── Fila 4: Top aliados (ancho completo) ── */}
        <div style={CARD}>
          <p style={CARD_TITLE}>Top 10 aliados por cantidad de referidos</p>
          {topAliados.length === 0
            ? <EmptyChart mensaje="No hay referidos registrados aún" />
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #2e3040' }}>
                      <th style={{ textAlign: 'left', padding: '10px 14px', color: '#6b7280', fontWeight: 500, fontSize: '12px' }}>#</th>
                      <th style={{ textAlign: 'left', padding: '10px 14px', color: '#6b7280', fontWeight: 500, fontSize: '12px' }}>Aliado</th>
                      <th style={{ textAlign: 'left', padding: '10px 14px', color: '#6b7280', fontWeight: 500, fontSize: '12px' }}>Código</th>
                      <th style={{ textAlign: 'right', padding: '10px 14px', color: '#6b7280', fontWeight: 500, fontSize: '12px' }}>Referidos</th>
                      <th style={{ textAlign: 'left', padding: '10px 14px', color: '#6b7280', fontWeight: 500, fontSize: '12px', minWidth: '140px' }}>Progreso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topAliados.map((aliado, i) => {
                      const max = topAliados[0].total
                      const pct = max > 0 ? (aliado.total / max) * 100 : 0
                      const medalColor = i === 0 ? '#f59e0b' : i === 1 ? '#9ca3af' : i === 2 ? '#cd7c2f' : '#4b5163'
                      return (
                        <tr key={aliado.codigo_aliado} style={{ borderBottom: '1px solid #1f2130' }}>
                          <td data-label="#" style={{ padding: '12px 14px' }}>
                            <span style={{ fontWeight: 700, color: medalColor, fontSize: '15px' }}>
                              {i < 3 ? ['🥇', '🥈', '🥉'][i] : `${aliado.posicion}`}
                            </span>
                          </td>
                          <td data-label="Aliado" style={{ padding: '12px 14px', color: '#f3f4f6', fontWeight: 500 }}>{aliado.nombre}</td>
                          <td data-label="Código" style={{ padding: '12px 14px' }}>
                            <span style={{ background: '#1a1c25', border: '1px solid #2e3040', borderRadius: '4px', padding: '2px 8px', fontSize: '12px', color: '#9ca3af', fontFamily: 'monospace' }}>
                              {aliado.codigo_aliado}
                            </span>
                          </td>
                          <td data-label="Referidos" style={{ padding: '12px 14px', textAlign: 'right', color: '#a5b4fc', fontWeight: 700 }}>{aliado.total}</td>
                          <td data-label="Progreso" style={{ padding: '12px 14px' }}>
                            <div style={{ background: '#1f2130', borderRadius: '4px', height: '6px', width: '100%', overflow: 'hidden' }}>
                              <div style={{ background: 'linear-gradient(90deg, #6366f1, #7c3aed)', height: '100%', width: `${pct}%`, borderRadius: '4px', transition: 'width 0.4s ease' }} />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )
          }
        </div>

      </div>
    </>
  )
}

function EmptyChart({ mensaje = 'Sin datos disponibles' }: { mensaje?: string }) {
  return (
    <div style={{ height: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4b5163', fontSize: '13px' }}>
      {mensaje}
    </div>
  )
}
