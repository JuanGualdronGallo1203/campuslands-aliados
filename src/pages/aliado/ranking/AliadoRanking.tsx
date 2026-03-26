import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { getAliadoPerfil, getRankingMensual, type RankingRow } from '../../../services/aliado.service'

const MESES_LARGO = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const MEDALLA: Record<number, { color: string; label: string }> = {
  1: { color: '#f59e0b', label: '🥇' },
  2: { color: '#9ca3af', label: '🥈' },
  3: { color: '#b45309', label: '🥉' },
}

function PodiumCard({ row }: { row: RankingRow }) {
  const medalla = MEDALLA[row.puesto]
  return (
    <div style={{
      background: '#1a1c25',
      borderRadius: '12px',
      padding: '20px',
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
      border: `1px solid ${medalla.color}40`,
    }}>
      <div style={{
        width: '40px',
        height: '40px',
        borderRadius: '50%',
        background: `${medalla.color}20`,
        border: `2px solid ${medalla.color}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '18px',
        flexShrink: 0,
      }}>
        {medalla.label}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ color: '#fff', fontWeight: 600, margin: 0, fontSize: '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {row.nombre} {row.apellido ?? ''}
        </p>
        <p style={{ color: '#6b7280', fontSize: '12px', margin: '2px 0 0' }}>Puesto #{row.puesto}</p>
      </div>
      <p style={{ color: medalla.color, fontWeight: 700, fontSize: '16px', margin: 0, flexShrink: 0 }}>
        ${row.ganancia_mes.toLocaleString('es-CO')}
      </p>
    </div>
  )
}

function RankRow({ row, esYo }: { row: RankingRow; esYo: boolean }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
      padding: '12px 16px',
      borderRadius: '10px',
      background: esYo ? 'rgba(99,102,241,0.12)' : 'transparent',
      border: esYo ? '1px solid rgba(99,102,241,0.35)' : '1px solid transparent',
      transition: 'background 0.2s',
    }}>
      <span style={{
        width: '28px',
        textAlign: 'center',
        color: esYo ? '#818cf8' : '#4b5163',
        fontWeight: 700,
        fontSize: '14px',
        flexShrink: 0,
      }}>
        #{row.puesto}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{
          color: esYo ? '#e0e7ff' : '#d1d5db',
          fontWeight: esYo ? 600 : 400,
          margin: 0,
          fontSize: '14px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {row.nombre} {row.apellido ?? ''}
          {esYo && <span style={{ marginLeft: '8px', fontSize: '11px', color: '#818cf8', background: 'rgba(99,102,241,0.2)', padding: '1px 7px', borderRadius: '20px' }}>Tú</span>}
        </p>
      </div>
      <p style={{
        color: esYo ? '#818cf8' : '#6b7280',
        fontWeight: esYo ? 700 : 400,
        fontSize: '14px',
        margin: 0,
        flexShrink: 0,
      }}>
        ${row.ganancia_mes.toLocaleString('es-CO')}
      </p>
    </div>
  )
}

export default function AliadoRanking() {
  const { user } = useAuth()
  const [aliadoId, setAliadoId] = useState<number | null>(null)
  const [top10, setTop10] = useState<RankingRow[]>([])
  const [miPuesto, setMiPuesto] = useState<RankingRow | null>(null)
  const [yoEnTop10, setYoEnTop10] = useState(false)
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

      const ranking = await getRankingMensual(mes, anio)
      const top = ranking.slice(0, 10)
      setTop10(top)

      const miRow = ranking.find(r => r.aliado_id === perfil.id) ?? null
      setMiPuesto(miRow)
      setYoEnTop10(top.some(r => r.aliado_id === perfil.id))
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

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Ranking de aliados</h1>
          <p>{MESES_LARGO[mes - 1]} {anio}</p>
        </div>
      </div>

      <div className="admin-content" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '640px' }}>

        {/* Podio top 3 */}
        {podium.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <p style={{ color: '#6b7280', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', margin: 0 }}>Podio</p>
            {podium.map(r => <PodiumCard key={r.aliado_id} row={r} />)}
          </div>
        )}

        {/* Posiciones 4-10 */}
        {resto.length > 0 && (
          <div style={{ background: '#1a1c25', borderRadius: '12px', padding: '8px' }}>
            {resto.map((r, i) => (
              <RankRow key={r.aliado_id} row={r} esYo={r.aliado_id === aliadoId} />
            ))}
          </div>
        )}

        {/* Mi puesto si estoy fuera del top 10 */}
        {!yoEnTop10 && miPuesto && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ flex: 1, height: '1px', background: '#2e3040' }} />
              <span style={{ color: '#4b5163', fontSize: '12px' }}>···</span>
              <div style={{ flex: 1, height: '1px', background: '#2e3040' }} />
            </div>
            <div style={{ background: '#1a1c25', borderRadius: '12px', padding: '8px' }}>
              <RankRow row={miPuesto} esYo />
            </div>
          </>
        )}

        {top10.length === 0 && (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <p style={{ color: '#4b5163', fontSize: '14px' }}>Aún no hay comisiones registradas este mes.</p>
          </div>
        )}
      </div>
    </>
  )
}
