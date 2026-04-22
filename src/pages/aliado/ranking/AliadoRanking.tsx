import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getAliadoPerfil,
  getRankingMensual,
  getRankingGrupos,
  type RankingRow,
  type RankingGrupoRow,
} from '../../../services/aliado.service'

const MESES_LARGO = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

type Tab = 'personas' | 'grupos'

// ── Podio personas ──────────────────────────────────────────────────────────
function Podio({ top3 }: { top3: RankingRow[] }) {
  if (top3.length === 0) return null

  const ordered = []
  if (top3[1]) ordered.push(top3[1])
  if (top3[0]) ordered.push(top3[0])
  if (top3[2]) ordered.push(top3[2])

  const heightMap: Record<number, string> = { 1: '170px', 2: '120px', 3: '90px' }
  const colorMap: Record<number, string> = { 1: '#f59e0b', 2: '#e2e8f0', 3: '#d97706' }

  return (
    <div className="podio-flex" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', height: '340px', paddingBottom: '10px', perspective: '1000px' }}>
      <style>{`
        @keyframes crownFloat {
          0% { transform: translateY(0px) scale(1); filter: drop-shadow(0px 4px 12px rgba(245,158,11,0.4)); }
          50% { transform: translateY(-10px) scale(1.05); filter: drop-shadow(0px 16px 28px rgba(245,158,11,0.9)); }
          100% { transform: translateY(0px) scale(1); filter: drop-shadow(0px 4px 12px rgba(245,158,11,0.4)); }
        }
        @keyframes pillarRise {
          from { transform: translateY(40px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .podium-pillar { animation: pillarRise 0.8s cubic-bezier(0.16, 1, 0.3, 1) backwards; }
        .podium-pillar-delay-1 { animation-delay: 0.2s; }
        .podium-pillar-delay-2 { animation-delay: 0.1s; }
        .podium-pillar-delay-3 { animation-delay: 0.3s; }
        .rank-row-hover:hover {
          transform: translateX(8px) scale(1.01);
          background: rgba(255,255,255,0.04) !important;
          border-color: rgba(255,255,255,0.1) !important;
          box-shadow: 0 8px 24px rgba(0,0,0,0.3);
        }
      `}</style>

      {ordered.map(r => {
        const isFirst = r.puesto === 1
        const col = colorMap[r.puesto]
        return (
          <div key={r.aliado_id} className={`podium-pillar podium-pillar-delay-${r.puesto}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', zIndex: isFirst ? 10 : 1 }}>
            {isFirst && (
              <div style={{ animation: 'crownFloat 3s ease-in-out infinite', marginBottom: '-12px' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 4L3.89 16H20.1L22 4L16 9L12 2L8 9L2 4Z"/>
                  <line x1="4.5" y1="20" x2="19.5" y2="20"/>
                </svg>
              </div>
            )}
            <div style={{ textAlign: 'center', maxWidth: '120px' }}>
              <div style={{ width: isFirst ? '64px' : '52px', height: isFirst ? '64px' : '52px', borderRadius: '50%', background: `linear-gradient(135deg, ${col}30 0%, transparent 100%)`, border: `2px solid ${col}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: col, fontSize: isFirst ? '26px' : '20px', fontWeight: '800', boxShadow: `0 0 24px ${col}50, inset 0 0 12px ${col}40`, backdropFilter: 'blur(8px)', fontFamily: '"Clash Display", sans-serif' }}>
                {r.puesto}
              </div>
              <p style={{ margin: 0, color: '#ffffff', fontSize: '14px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '0.2px' }}>
                {r.nombre}. {r.apellido ? `${r.apellido[0]}.` : ''}
              </p>
            </div>
            <div style={{ width: '100px', height: heightMap[r.puesto], background: `linear-gradient(to top, rgba(0,0,0,0.6) 0%, ${col}20 80%, ${col}40 100%)`, borderTop: `4px solid ${col}`, borderLeft: `1px solid ${col}30`, borderRight: `1px solid ${col}30`, borderTopLeftRadius: '16px', borderTopRightRadius: '16px', boxShadow: `0 -20px 50px -10px ${col}40, inset 0 2px 20px ${col}30`, display: 'flex', justifyContent: 'center', paddingTop: '16px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 40%)' }} />
              <span style={{ color: col, fontWeight: 700, fontSize: isFirst ? '16px' : '14px', position: 'relative', zIndex: 2, letterSpacing: '0.5px' }}>
                ${r.ganancia_mes.toLocaleString('es-CO')}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Podio grupos ────────────────────────────────────────────────────────────
function PodioGrupos({ top3 }: { top3: RankingGrupoRow[] }) {
  if (top3.length === 0) return null

  const ordered = []
  if (top3[1]) ordered.push(top3[1])
  if (top3[0]) ordered.push(top3[0])
  if (top3[2]) ordered.push(top3[2])

  const heightMap: Record<number, string> = { 1: '170px', 2: '120px', 3: '90px' }
  const colorMap: Record<number, string> = { 1: '#f59e0b', 2: '#e2e8f0', 3: '#d97706' }

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', height: '340px', paddingBottom: '10px', perspective: '1000px' }}>
      {ordered.map(r => {
        const isFirst = r.puesto === 1
        const col = colorMap[r.puesto]
        return (
          <div key={r.grupo_id} className={`podium-pillar podium-pillar-delay-${r.puesto}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', zIndex: isFirst ? 10 : 1 }}>
            {isFirst && (
              <div style={{ animation: 'crownFloat 3s ease-in-out infinite', marginBottom: '-12px' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 4L3.89 16H20.1L22 4L16 9L12 2L8 9L2 4Z"/>
                  <line x1="4.5" y1="20" x2="19.5" y2="20"/>
                </svg>
              </div>
            )}
            <div style={{ textAlign: 'center', maxWidth: '120px' }}>
              <div style={{ width: isFirst ? '64px' : '52px', height: isFirst ? '64px' : '52px', borderRadius: '50%', background: `linear-gradient(135deg, ${col}30 0%, transparent 100%)`, border: `2px solid ${col}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: col, fontSize: isFirst ? '26px' : '20px', fontWeight: '800', boxShadow: `0 0 24px ${col}50, inset 0 0 12px ${col}40`, backdropFilter: 'blur(8px)', fontFamily: '"Clash Display", sans-serif' }}>
                {r.puesto}
              </div>
              <p style={{ margin: 0, color: '#ffffff', fontSize: '14px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '0.2px' }}>
                {r.grupo_nombre}
              </p>
            </div>
            <div style={{ width: '100px', height: heightMap[r.puesto], background: `linear-gradient(to top, rgba(0,0,0,0.6) 0%, ${col}20 80%, ${col}40 100%)`, borderTop: `4px solid ${col}`, borderLeft: `1px solid ${col}30`, borderRight: `1px solid ${col}30`, borderTopLeftRadius: '16px', borderTopRightRadius: '16px', boxShadow: `0 -20px 50px -10px ${col}40, inset 0 2px 20px ${col}30`, display: 'flex', justifyContent: 'center', paddingTop: '16px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 40%)' }} />
              <span style={{ color: col, fontWeight: 700, fontSize: isFirst ? '16px' : '14px', position: 'relative', zIndex: 2, letterSpacing: '0.5px' }}>
                {r.total_referidos} refs.
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Fila persona ────────────────────────────────────────────────────────────
function RankRow({ row, esYo, displayPuesto }: { row: RankingRow; esYo: boolean; displayPuesto?: number }) {
  const p = displayPuesto ?? row.puesto
  return (
    <div className="rank-row-hover" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 20px', borderRadius: '14px', background: esYo ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.01)', border: esYo ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.03)', transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)', cursor: 'default', position: 'relative', overflow: 'hidden' }}>
      {esYo && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '4px', background: '#818cf8', boxShadow: '0 0 16px #818cf8' }} />}
      <span style={{ width: '32px', textAlign: 'center', color: esYo ? '#818cf8' : '#6b7280', fontWeight: 700, fontSize: '15px', flexShrink: 0, fontFamily: '"Clash Display", sans-serif' }}>#{p}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ color: esYo ? '#ffffff' : '#d1d5db', fontWeight: esYo ? 600 : 500, margin: 0, fontSize: '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '0.2px' }}>
          {row.nombre}. {row.apellido ? `${row.apellido[0]}.` : ''}
          {esYo && <span style={{ marginLeft: '12px', fontSize: '10px', color: '#fff', background: 'linear-gradient(135deg, #6366f1, #818cf8)', padding: '3px 10px', borderRadius: '20px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', boxShadow: '0 0 10px rgba(99,102,241,0.5)' }}>Tú</span>}
        </p>
      </div>
      <p style={{ color: esYo ? '#a5b4fc' : '#9ca3af', fontWeight: esYo ? 700 : 500, fontSize: '15px', margin: 0, flexShrink: 0, fontFamily: '"Clash Display", sans-serif', letterSpacing: '0.5px' }}>
        ${row.ganancia_mes.toLocaleString('es-CO')}
      </p>
    </div>
  )
}

// ── Fila grupo ──────────────────────────────────────────────────────────────
function RankGrupoRow({ row, esMiGrupo }: { row: RankingGrupoRow; esMiGrupo: boolean }) {
  return (
    <div className="rank-row-hover" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 20px', borderRadius: '14px', background: esMiGrupo ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.01)', border: esMiGrupo ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.03)', transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)', cursor: 'default', position: 'relative', overflow: 'hidden' }}>
      {esMiGrupo && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '4px', background: '#818cf8', boxShadow: '0 0 16px #818cf8' }} />}
      <span style={{ width: '32px', textAlign: 'center', color: esMiGrupo ? '#818cf8' : '#6b7280', fontWeight: 700, fontSize: '15px', flexShrink: 0, fontFamily: '"Clash Display", sans-serif' }}>#{row.puesto}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ color: esMiGrupo ? '#ffffff' : '#d1d5db', fontWeight: esMiGrupo ? 600 : 500, margin: 0, fontSize: '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '0.2px' }}>
          {row.grupo_nombre}
          {esMiGrupo && <span style={{ marginLeft: '12px', fontSize: '10px', color: '#fff', background: 'linear-gradient(135deg, #6366f1, #818cf8)', padding: '3px 10px', borderRadius: '20px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', boxShadow: '0 0 10px rgba(99,102,241,0.5)' }}>Tu grupo</span>}
        </p>
      </div>
      <p style={{ color: esMiGrupo ? '#a5b4fc' : '#9ca3af', fontWeight: esMiGrupo ? 700 : 500, fontSize: '15px', margin: 0, flexShrink: 0, fontFamily: '"Clash Display", sans-serif', letterSpacing: '0.5px' }}>
        {row.total_referidos} refs.
      </p>
    </div>
  )
}

// ── Página principal ────────────────────────────────────────────────────────
export default function AliadoRanking() {
  const { user } = useAuth()
  const [aliadoId, setAliadoId] = useState<number | null>(null)
  const [grupoId, setGrupoId] = useState<number | null>(null)
  const [tab, setTab] = useState<Tab>('personas')

  // Personas
  const [top10, setTop10] = useState<RankingRow[]>([])
  const [miPuesto, setMiPuesto] = useState<RankingRow | null>(null)
  const [yoEnTop10, setYoEnTop10] = useState(false)

  // Grupos
  const [rankingGrupos, setRankingGrupos] = useState<RankingGrupoRow[]>([])

  const [loading, setLoading] = useState(true)

  const now = new Date()
  const mes = now.getMonth() + 1
  const anio = now.getFullYear()

  useEffect(() => {
    if (!user?.id) return
    async function cargar() {
      const { data: perfil } = await getAliadoPerfil(user!.id)
      if (!perfil) { setLoading(false); return }
      setAliadoId(perfil.id)
      setGrupoId(perfil.grupo_id ?? null)

      const [ranking, grupos] = await Promise.all([
        getRankingMensual(mes, anio),
        getRankingGrupos(),
      ])

      const top = ranking.slice(0, 10)
      setTop10(top)
      const miRow = ranking.find(r => r.aliado_id === perfil.id) ?? null
      setMiPuesto(miRow)
      setYoEnTop10(top.some(r => r.aliado_id === perfil.id))

      setRankingGrupos(grupos)
      setLoading(false)
    }
    cargar()
  }, [user])

  if (loading) {
    return (
      <>
        <div className="admin-topbar"><div><h1>Ranking</h1></div></div>
        <div className="admin-content"><p style={{ color: '#6b7280' }}>Cargando...</p></div>
      </>
    )
  }

  const podium = top10.filter(r => r.puesto <= 3)
  const resto = top10.filter(r => r.puesto > 3)
  const podiumGrupos = rankingGrupos.filter(r => r.puesto <= 3)
  const restoGrupos = rankingGrupos.filter(r => r.puesto > 3)

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Ranking de aliados</h1>
          <p>{tab === 'personas' ? `${MESES_LARGO[mes - 1]} ${anio}` : 'Concurso · 20 Abr – 30 Jun 2026'}</p>
        </div>
      </div>

      <div className="admin-content" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '4px', alignSelf: 'flex-start' }}>
          {(['personas', 'grupos'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '8px 20px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                background: tab === t ? 'linear-gradient(135deg, #6366f1, #7c3aed)' : 'transparent',
                color: tab === t ? '#fff' : '#6b7280',
                boxShadow: tab === t ? '0 4px 12px rgba(99,102,241,0.35)' : 'none',
                textTransform: 'capitalize',
              }}
            >
              {t === 'personas' ? 'Personas' : 'Grupos'}
            </button>
          ))}
        </div>

        {/* ── Tab Personas ── */}
        {tab === 'personas' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '32px', alignItems: 'start' }}>
            {podium.length > 0 && (
              <div className="podio-container" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
                <h2 style={{ color: '#fff', fontSize: '20px', fontWeight: 600, margin: '0 0 48px', textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: '"Clash Display", sans-serif' }}>Podio Mensual</h2>
                <Podio top3={podium} />
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {resto.length > 0 && (
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '12px', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
                  {resto.map(r => (
                    <RankRow key={r.aliado_id} row={r} esYo={r.aliado_id === aliadoId} />
                  ))}
                </div>
              )}
              {!yoEnTop10 && miPuesto && (
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '12px', boxShadow: '0 0 24px rgba(99,102,241,0.15)' }}>
                  <p style={{ color: '#8b8d98', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 8px 16px', fontWeight: 600 }}>Tu posición actual</p>
                  <RankRow row={miPuesto} esYo displayPuesto={11} />
                </div>
              )}
              {top10.length === 0 && (
                <div style={{ textAlign: 'center', padding: '48px 0', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', background: 'rgba(255,255,255,0.02)' }}>
                  <p style={{ color: '#4b5163', fontSize: '14px' }}>Aún no hay comisiones registradas este mes.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Tab Grupos ── */}
        {tab === 'grupos' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '32px', alignItems: 'start' }}>
            {podiumGrupos.length > 0 && (
              <div className="podio-container" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
                <h2 style={{ color: '#fff', fontSize: '20px', fontWeight: 600, margin: '0 0 48px', textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: '"Clash Display", sans-serif' }}>Podio Grupos</h2>
                <PodioGrupos top3={podiumGrupos} />
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {restoGrupos.length > 0 && (
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '12px', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
                  {restoGrupos.map(r => (
                    <RankGrupoRow key={r.grupo_id} row={r} esMiGrupo={r.grupo_id === grupoId} />
                  ))}
                </div>
              )}
              {rankingGrupos.length === 0 && (
                <div style={{ textAlign: 'center', padding: '48px 0', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', background: 'rgba(255,255,255,0.02)' }}>
                  <p style={{ color: '#4b5163', fontSize: '14px' }}>Aún no hay grupos registrados.</p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </>
  )
}
