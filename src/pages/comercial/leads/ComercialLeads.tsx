import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useLeads } from './useLeads'
import LeadsTabla from './LeadsTabla'
import FiltrosLeads from './FiltrosLeads'
import { type Trazabilidad, type Interes, type Prioridad } from '../../../services/comercial.service'

export default function ComercialLeads() {
  const { leads, loading, error, guardarEdicion, confirmarSeguimiento, toggleContactado, guardarObservacion } = useLeads()
  const location = useLocation()

  const [search, setSearch] = useState('')
  const [filtroTrazabilidad, setFiltroTrazabilidad] = useState<Trazabilidad | null>(null)
  const [filtroInteres, setFiltroInteres] = useState<Interes | null>(null)
  const [filtroPrioridad, setFiltroPrioridad] = useState<Prioridad | null>(null)

  // Determinar el modo basado en la ruta
  const modo = location.pathname.includes('no-contactados') 
    ? 'no-contactados' 
    : location.pathname.includes('contactados') 
      ? 'contactados' 
      : 'todos'

  const filtrados = leads.filter(l => {
    const q = search.toLowerCase()
    const matchSearch = !q || [l.nombre, l.apellido, l.segundo_nombre, l.segund_apellido, l.telefono, l.codigo_aliado].some(v => v?.toLowerCase().includes(q))
    const matchTraz = !filtroTrazabilidad || l.trazabilidad === filtroTrazabilidad
    const matchInteres = !filtroInteres || l.interes === filtroInteres
    const matchPrioridad = !filtroPrioridad || l.prioridad === filtroPrioridad
    
    // Aplicar filtro principal basado en la pestaña/modo
    if (modo === 'contactados' && !l.contactado) return false
    if (modo === 'no-contactados' && l.contactado) return false

    return matchSearch && matchTraz && matchInteres && matchPrioridad
  })

  // Separar los leads resultantes para seguir respetando el orden cuando es modo 'todos'
  const noContactados = filtrados.filter(l => !l.contactado)
  const contactados   = filtrados.filter(l => l.contactado)

  let titulo = 'Leads'
  if (modo === 'contactados') titulo = 'Leads Contactados'
  if (modo === 'no-contactados') titulo = 'Leads No Contactados'

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>{titulo}</h1>
          <p>{filtrados.length} lead{filtrados.length !== 1 ? 's' : ''} en total</p>
        </div>
      </div>

      <div className="admin-content">
        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <FiltrosLeads
          search={search} onSearch={setSearch}
          filtroTrazabilidad={filtroTrazabilidad} onTrazabilidad={setFiltroTrazabilidad}
          filtroInteres={filtroInteres} onInteres={setFiltroInteres}
          filtroPrioridad={filtroPrioridad} onPrioridad={setFiltroPrioridad}
        />

        {loading ? <p style={{ color: '#6b7280' }}>Cargando leads...</p> : (
          <>
            {/* Si NO estamos en modo solo contactados, mostrar los no contactados primero */}
            {modo !== 'contactados' && (
              <LeadsTabla
                leads={noContactados}
                onSeguimiento={confirmarSeguimiento}
                onContactado={toggleContactado}
                onEditar={guardarEdicion}
                onObservacion={guardarObservacion}
              />
            )}

            {/* Separador solo cuando es modo 'todos' y ambos tienen datos */}
            {modo === 'todos' && noContactados.length > 0 && contactados.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '28px 0 16px' }}>
                <hr style={{ flex: 1, border: 'none', borderTop: '1px solid #1e2030' }} />
                <span style={{ fontSize: '12px', color: '#4b5163', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>
                  Contactados · {contactados.length}
                </span>
                <hr style={{ flex: 1, border: 'none', borderTop: '1px solid #1e2030' }} />
              </div>
            )}

            {/* Si NO estamos en modo solo no contactados, mostrar los contactados abajo */}
            {modo !== 'no-contactados' && contactados.length > 0 && (
              <LeadsTabla
                leads={contactados}
                onSeguimiento={confirmarSeguimiento}
                onContactado={toggleContactado}
                onEditar={guardarEdicion}
                onObservacion={guardarObservacion}
              />
            )}

            {filtrados.length === 0 && !loading && (
              <p style={{ color: '#6b7280', marginTop: '16px' }}>No hay leads para mostrar en esta vista.</p>
            )}
           </>
        )}
      </div>
    </>
  )
}
