import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  listarNotificaciones,
  marcarTodasLeidas,
  marcarUnaLeida,
  type Notificacion,
} from '../../services/notificacion.service'

interface Props {
  tipo: 'comercial' | 'aliado' | 'administrador'
  entityId: number
}

function formatFecha(iso: string) {
  const d = new Date(iso)
  const ahora = new Date()
  const diff = Math.floor((ahora.getTime() - d.getTime()) / 1000)
  if (diff < 60) return 'Hace un momento'
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} h`
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })
}

export default function CampanillaNotificaciones({ tipo, entityId }: Props) {
  const [notifs, setNotifs] = useState<Notificacion[]>([])
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Inicializar audio
  useEffect(() => {
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3')
    audioRef.current.volume = 0.5
  }, [])

  const noLeidas = notifs.filter(n => !n.leida).length

  function cargar() {
    listarNotificaciones(tipo, entityId).then(({ data }) => {
      if (data) setNotifs(data)
    })
  }

  function playSound() {
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => {
        // Los navegadores a veces bloquean el audio sin interacción previa
        console.warn('El audio de notificación fue bloqueado por el navegador.')
      })
    }
  }

  useEffect(() => {
    cargar()

    let col = ''
    if (tipo === 'comercial') col = 'comercial_id'
    else if (tipo === 'aliado') col = 'aliado_id'
    else col = 'administrador_id'

    const channel = supabase
      .channel(`notif-${tipo}-${entityId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificacion',
          filter: `${col}=eq.${entityId}`,
        },
        (payload) => {
          const nueva = payload.new as Notificacion
          setNotifs(prev => [nueva, ...prev])
          playSound()
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          // Recargar al suscribirse para asegurar que no perdimos nada durante la conexión
          cargar()
        }
      })

    return () => { supabase.removeChannel(channel) }
  }, [tipo, entityId])

  // Cerrar al click fuera
  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  async function handleMarcarLeidas() {
    await marcarTodasLeidas(tipo, entityId)
    setNotifs(prev => prev.map(n => ({ ...n, leida: true })))
  }

  async function handleMarcarUna(id: number) {
    await marcarUnaLeida(id)
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n))
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* ── Botón campanita ── */}
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          position: 'relative',
          background: open ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.04)',
          border: `1px solid ${open ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.07)'}`,
          borderRadius: '10px',
          width: '38px',
          height: '38px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: open ? '#818cf8' : '#9ca3af',
          transition: 'all 0.2s',
          flexShrink: 0,
        }}
        aria-label="Notificaciones"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        {noLeidas > 0 && (
          <span style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            background: '#ef4444',
            color: '#fff',
            fontSize: '10px',
            fontWeight: 700,
            borderRadius: '999px',
            minWidth: '17px',
            height: '17px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 4px',
            lineHeight: 1,
            border: '2px solid #070709',
          }}>
            {noLeidas > 99 ? '99+' : noLeidas}
          </span>
        )}
      </button>

      {/* ── Dropdown notificaciones ── */}
      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 10px)',
          right: 0,
          width: '320px',
          background: '#13141c',
          border: '1px solid #2e3040',
          borderRadius: '12px',
          boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
          zIndex: 9999,
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{ padding: '14px 16px', borderBottom: '1px solid #1e2030', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', fontWeight: 600, color: '#f3f4f6' }}>
              Notificaciones
              {noLeidas > 0 && (
                <span style={{ marginLeft: '8px', background: 'rgba(99,102,241,0.2)', color: '#818cf8', fontSize: '11px', fontWeight: 700, borderRadius: '999px', padding: '2px 7px' }}>
                  {noLeidas} nuevas
                </span>
              )}
            </span>
            {noLeidas > 0 && (
              <button
                onClick={handleMarcarLeidas}
                style={{ background: 'none', border: 'none', fontSize: '12px', color: '#6366f1', cursor: 'pointer', fontWeight: 500 }}
              >
                Marcar leídas
              </button>
            )}
          </div>

          {/* Lista */}
          <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
            {notifs.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: '#4b5163', fontSize: '13px' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity: 0.4, marginBottom: '8px', display: 'block', margin: '0 auto 8px' }}>
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                Sin notificaciones
              </div>
            ) : (
              notifs.map(n => (
                <div
                  key={n.id}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #1a1c25',
                    background: n.leida ? 'transparent' : 'rgba(99,102,241,0.04)',
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-start',
                  }}
                >
                  {/* Dot indicador */}
                  <span style={{
                    marginTop: '5px',
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    background: n.leida ? '#2e3040' : '#6366f1',
                    flexShrink: 0,
                  }} />
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '13px', color: n.leida ? '#6b7280' : '#e5e7eb', lineHeight: 1.5 }}>
                      {n.mensaje}
                    </p>
                    <span style={{ fontSize: '11px', color: '#4b5163', marginTop: '4px', display: 'block' }}>
                      {formatFecha(n.fecha_creacion)}
                    </span>
                  </div>
                  {!n.leida && (
                    <button
                      onClick={() => handleMarcarUna(n.id)}
                      title="Marcar como leída"
                      style={{ background: 'none', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '6px', color: '#6366f1', cursor: 'pointer', padding: '2px 7px', fontSize: '11px', fontWeight: 600, flexShrink: 0, alignSelf: 'flex-start', marginTop: '2px' }}
                    >
                      ✓
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
