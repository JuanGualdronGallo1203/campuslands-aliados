import { useState } from 'react'
import { useLeads } from '../leads/useLeads'
import LeadsTabla from '../leads/LeadsTabla'
import FiltrosLeads from '../leads/FiltrosLeads'
import { type Trazabilidad, type Interes, type Prioridad } from '../../../services/comercial.service'
import { exportarLeadsComercialExcel } from '../../../utils/excel.utils'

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
    const matchPrioridad = !filtroPrioridad || l.prioridad === filtroPrioridad
    return matchSearch && matchTraz && matchInteres && matchPrioridad
  })

  function handleExportExcel() {
    if (filtrados.length === 0) {
      alert('No hay leads en seguimiento para exportar con los filtros actuales.')
      return
    }
    exportarLeadsComercialExcel(filtrados, 'leads-campers-seguimiento')
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Seguimiento</h1>
          <p>{filtrados.length} lead{filtrados.length !== 1 ? 's' : ''} en seguimiento</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={handleExportExcel}
            disabled={loading || filtrados.length === 0}
            style={{
              padding: '10px',
              background: '#1a1c25',
              border: '1px solid #2e3040',
              borderRadius: '8px',
              color: loading || filtrados.length === 0 ? '#6b7280' : '#10b981',
              cursor: loading || filtrados.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s'
            }}
            title="Exportar a Excel"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="8" y1="13" x2="16" y2="13"></line>
              <line x1="8" y1="17" x2="16" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          </button>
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
