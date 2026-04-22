import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getAliadoPerfil,
  getGrupoConcurso,
  getGrupoNombre,
  type GrupoMiembro,
} from '../../../services/aliado.service'

const FECHA_INICIO = '20 Abr'
const FECHA_FIN = '30 Jun 2026'

function MiembroRow({
  miembro,
  puesto,
  esYo,
}: {
  miembro: GrupoMiembro
  puesto: number
  esYo: boolean
}) {
  const colorPuesto: Record<number, string> = { 1: '#f59e0b', 2: '#e2e8f0', 3: '#d97706' }
  const color = colorPuesto[puesto] ?? '#6b7280'

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        padding: '14px 20px',
        borderRadius: '14px',
        background: esYo ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.01)',
        border: esYo ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.03)',
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {esYo && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '4px',
            background: '#818cf8',
            boxShadow: '0 0 16px #818cf8',
          }}
        />
      )}

      {/* Puesto */}
      <span
        style={{
          width: '32px',
          textAlign: 'center',
          color: puesto <= 3 ? color : esYo ? '#818cf8' : '#6b7280',
          fontWeight: 700,
          fontSize: '15px',
          flexShrink: 0,
          fontFamily: '"Clash Display", sans-serif',
        }}
      >
        #{puesto}
      </span>

      {/* Nombre + líder badge */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            color: esYo ? '#ffffff' : '#d1d5db',
            fontWeight: esYo ? 600 : 500,
            margin: 0,
            fontSize: '15px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            letterSpacing: '0.2px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {miembro.nombre}
          {miembro.apellido ? `. ${miembro.apellido[0]}.` : ''}
          {miembro.lider_grupo && (
            <span
              style={{
                fontSize: '10px',
                color: '#fbbf24',
                background: 'rgba(251,191,36,0.15)',
                border: '1px solid rgba(251,191,36,0.4)',
                padding: '2px 8px',
                borderRadius: '20px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                flexShrink: 0,
              }}
            >
              Líder
            </span>
          )}
          {esYo && (
            <span
              style={{
                fontSize: '10px',
                color: '#fff',
                background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                padding: '3px 10px',
                borderRadius: '20px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                boxShadow: '0 0 10px rgba(99,102,241,0.5)',
                flexShrink: 0,
              }}
            >
              Tú
            </span>
          )}
        </p>
      </div>

      {/* Referidos */}
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <span
          style={{
            color: puesto <= 3 ? color : esYo ? '#a5b4fc' : '#9ca3af',
            fontWeight: esYo ? 700 : 500,
            fontSize: '18px',
            fontFamily: '"Clash Display", sans-serif',
          }}
        >
          {miembro.referidos_concurso}
        </span>
        <p style={{ color: '#6b7280', fontSize: '11px', margin: '2px 0 0', letterSpacing: '0.5px' }}>
          referidos
        </p>
      </div>
    </div>
  )
}

export default function AliadoGrupo() {
  const { user } = useAuth()
  const [aliadoId, setAliadoId] = useState<number | null>(null)
  const [grupoNombre, setGrupoNombre] = useState<string | null>(null)
  const [miembros, setMiembros] = useState<GrupoMiembro[]>([])
  const [loading, setLoading] = useState(true)
  const [sinGrupo, setSinGrupo] = useState(false)

  useEffect(() => {
    if (!user?.id) return
    async function cargar() {
      const { data: perfil } = await getAliadoPerfil(user!.id)
      if (!perfil || !perfil.grupo_id) {
        setSinGrupo(true)
        setLoading(false)
        return
      }
      setAliadoId(perfil.id)

      const [nombre, { data: lista }] = await Promise.all([
        getGrupoNombre(perfil.grupo_id),
        getGrupoConcurso(perfil.id),
      ])
      setGrupoNombre(nombre)
      setMiembros(lista ?? [])
      setLoading(false)
    }
    cargar()
  }, [user])

  if (loading) {
    return (
      <>
        <div className="admin-topbar">
          <div><h1>Mi Grupo</h1></div>
        </div>
        <div className="admin-content">
          <p style={{ color: '#6b7280' }}>Cargando...</p>
        </div>
      </>
    )
  }

  if (sinGrupo) {
    return (
      <>
        <div className="admin-topbar">
          <div><h1>Mi Grupo</h1></div>
        </div>
        <div className="admin-content">
          <div
            style={{
              textAlign: 'center',
              padding: '64px 24px',
              border: '1px solid rgba(255,255,255,0.05)',
              borderRadius: '20px',
              background: 'rgba(255,255,255,0.02)',
              maxWidth: '480px',
              margin: '0 auto',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                background: 'rgba(99,102,241,0.12)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87"/>
                <path d="M16 3.13a4 4 0 010 7.75"/>
              </svg>
            </div>
            <h2 style={{ color: '#f3f4f6', fontSize: '18px', fontWeight: 700, margin: '0 0 10px' }}>
              Aún no tienes grupo
            </h2>
            <p style={{ color: '#6b7280', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
              El administrador te asignará un grupo para participar en el concurso.
            </p>
          </div>
        </div>
      </>
    )
  }

  const totalReferidos = miembros.reduce((s, m) => s + m.referidos_concurso, 0)

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>{grupoNombre ?? 'Mi Grupo'}</h1>
          <p>Concurso · {FECHA_INICIO} – {FECHA_FIN}</p>
        </div>
      </div>

      <div
        className="admin-content"
        style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '720px' }}
      >
        {/* Stat total del grupo */}
        <div
          style={{
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              flex: 1,
              minWidth: '160px',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '20px 24px',
            }}
          >
            <p style={{ color: '#6b7280', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 8px', fontWeight: 600 }}>
              Referidos del grupo
            </p>
            <span style={{ color: '#f3f4f6', fontSize: '32px', fontWeight: 700, fontFamily: '"Clash Display", sans-serif' }}>
              {totalReferidos}
            </span>
          </div>
          <div
            style={{
              flex: 1,
              minWidth: '160px',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px',
              padding: '20px 24px',
            }}
          >
            <p style={{ color: '#6b7280', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 8px', fontWeight: 600 }}>
              Integrantes
            </p>
            <span style={{ color: '#f3f4f6', fontSize: '32px', fontWeight: 700, fontFamily: '"Clash Display", sans-serif' }}>
              {miembros.length}
            </span>
          </div>
        </div>

        {/* Lista de miembros */}
        <div
          style={{
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.05)',
            borderRadius: '20px',
            padding: '12px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          }}
        >
          <p
            style={{
              color: '#8b8d98',
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              margin: '4px 0 12px 16px',
              fontWeight: 600,
            }}
          >
            Clasificación del concurso
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {miembros.map((m, i) => (
              <MiembroRow
                key={m.aliado_id}
                miembro={m}
                puesto={i + 1}
                esYo={m.aliado_id === aliadoId}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
