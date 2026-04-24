import { useState } from 'react'
import { useLeads } from '../leads/useLeads'
import LeadsTabla from '../leads/LeadsTabla'
import FiltrosLeads from '../leads/FiltrosLeads'
import { type Trazabilidad, type Interes, type Prioridad } from '../../../services/comercial.service'

export default function ComercialSeguimiento() {
  const { leads, loading, error, guardarEdicion, confirmarSeguimiento, toggleContactado, guardarObservacion } = useLeads()

  const [search, setSearch] = useState('')
  const [filtroTrazabilidad, setFiltroTrazabilidad] = useState<Trazabilidad | null>(null)
  const [filtroInteres, setFiltroInteres] = useState<Interes | null>(null)
  const [filtroPrioridad, setFiltroPrioridad] = useState<Prioridad | null>(null)

  const filtrados = leads.filter(l => {
    if (!l.seguimiento) return false
    const q = search.toLowerCase()
    const matchSearch = !q || [l.nombre, l.apellido, l.segundo_nombre, l.segund_apellido, l.telefono, l.codigo_aliado].some(v => v?.toLowerCase().includes(q))
    const matchTraz = !filtroTrazabilidad || l.trazabilidad === filtroTrazabilidad
    const matchInteres = !filtroInteres || l.interes === filtroInteres
    return matchSearch && matchTraz && matchInteres
  })

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Seguimiento</h1>
          <p>{filtrados.length} lead{filtrados.length !== 1 ? 's' : ''} en seguimiento</p>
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

        {loading ? <p style={{ color: '#6b7280' }}>Cargando...</p> : (
          <LeadsTabla
            leads={filtrados}
            onSeguimiento={confirmarSeguimiento}
            onContactado={toggleContactado}
            onEditar={guardarEdicion}
            onObservacion={guardarObservacion}
          />
        )}
      </div>
    </>
  )
}
