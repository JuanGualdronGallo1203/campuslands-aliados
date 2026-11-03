import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useLeads } from './useLeads'
import LeadsTabla from './LeadsTabla'
import FiltrosLeads from './FiltrosLeads'
import { type Trazabilidad, type Interes, type Prioridad } from '../../../services/comercial.service'
import { exportarLeadsComercialExcel } from '../../../utils/excel.utils'

export default function ComercialLeads() {
  const { leads, loading, error, guardarEdicion, confirmarSeguimiento, toggleContactado, guardarObservacion } = useLeads()
  const location = useLocation()

  const [search, setSearch] = useState('')
  const [filtroTrazabilidad, setFiltroTrazabilidad] = useState<Trazabilidad | null>(null)
  const [filtroInteres, setFiltroInteres] = useState<Interes | null>(null)
  const [filtroPrioridad, setFiltroPrioridad] = useState<Prioridad | null>(null)
  const [showExportModal, setShowExportModal] = useState(false)

  // Cerrar modal con tecla Escape
  useEffect(() => {
    if (!showExportModal) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowExportModal(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showExportModal])

  // Determinar el modo basado en la ruta
  const modo = location.pathname.includes('no-contactados') 
    ? 'no-contactados' 
    : location.pathname.includes('contactados') 
      ? 'contactados' 
      : 'todos'

  // Leads filtrados con los criterios de búsqueda/filtros
  const baseFiltrados = leads.filter(l => {
    const q = search.toLowerCase()
    const matchSearch = !q || [l.nombre, l.apellido, l.segundo_nombre, l.segund_apellido, l.telefono, l.codigo_aliado].some(v => v?.toLowerCase().includes(q))
    const matchTraz = !filtroTrazabilidad || l.trazabilidad === filtroTrazabilidad
    const matchInteres = !filtroInteres || l.interes === filtroInteres
    const matchPrioridad = !filtroPrioridad || l.prioridad === filtroPrioridad
    return matchSearch && matchTraz && matchInteres && matchPrioridad
  })

  // Leads visibles en la pestaña actual
  const filtrados = baseFiltrados.filter(l => {
    if (modo === 'contactados' && !l.contactado) return false
    if (modo === 'no-contactados' && l.contactado) return false
    return true
  })

  // Separar los leads resultantes para seguir respetando el orden cuando es modo 'todos'
  const noContactados = filtrados.filter(l => !l.contactado)
  const contactados   = filtrados.filter(l => l.contactado)

  let titulo = 'Leads'
  if (modo === 'contactados') titulo = 'Leads Contactados'
  if (modo === 'no-contactados') titulo = 'Leads No Contactados'

  // Conteo para las opciones de exportación
  const countTodos = baseFiltrados.length
  const countContactados = baseFiltrados.filter(l => l.contactado).length
  const countNoContactados = baseFiltrados.filter(l => !l.contactado).length

  function handleExport(tipo: 'todos' | 'contactados' | 'no-contactados') {
    let dataToExport: typeof leads = []
    let filename = 'leads-campers'

    if (tipo === 'todos') {
      dataToExport = baseFiltrados
      filename = 'leads-campers-todos'
    } else if (tipo === 'contactados') {
      dataToExport = baseFiltrados.filter(l => l.contactado)
      filename = 'leads-campers-contactados'
    } else if (tipo === 'no-contactados') {
      dataToExport = baseFiltrados.filter(l => !l.contactado)
      filename = 'leads-campers-no-contactados'
    }

    if (dataToExport.length === 0) {
      alert('No hay leads para exportar en esta opción con los filtros actuales.')
      return
    }

    exportarLeadsComercialExcel(dataToExport, filename)
    setShowExportModal(false)
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>{titulo}</h1>
          <p>{filtrados.length} lead{filtrados.length !== 1 ? 's' : ''} en total</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setShowExportModal(true)}
            disabled={loading || leads.length === 0}
            style={{
              padding: '10px',
              background: '#1a1c25',
              border: '1px solid #2e3040',
              borderRadius: '8px',
              color: loading || leads.length === 0 ? '#6b7280' : '#10b981',
              cursor: loading || leads.length === 0 ? 'not-allowed' : 'pointer',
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

      {/* Modal para selección de tipo de exportación a Excel */}
      {showExportModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
            padding: '20px'
          }}
          onClick={() => setShowExportModal(false)}
        >
          <div
            style={{
              background: '#111218',
              border: '1px solid #2e3040',
              borderRadius: '16px',
              padding: '24px 28px',
              width: '100%',
              maxWidth: '460px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h3 style={{ color: '#f3f4f6', fontSize: '18px', fontWeight: 600, margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="8" y1="13" x2="16" y2="13"></line>
                    <line x1="8" y1="17" x2="16" y2="17"></line>
                    <polyline points="10 9 9 9 8 9"></polyline>
                  </svg>
                  Exportar a Excel
                </h3>
                <p style={{ color: '#9ca3af', fontSize: '13px', margin: 0 }}>
                  Selecciona qué grupo de leads/campers deseas descargar:
                </p>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6b7280',
                  fontSize: '22px',
                  cursor: 'pointer',
                  lineHeight: 1,
                  padding: '4px'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', margin: '20px 0' }}>
              {/* Opción 1: Todos los leads */}
              <button
                type="button"
                onClick={() => handleExport('todos')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  background: '#1a1c25',
                  border: '1px solid #2e3040',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'border-color 0.15s, background 0.15s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#6366f1'
                  e.currentTarget.style.background = '#222533'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#2e3040'
                  e.currentTarget.style.background = '#1a1c25'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '8px',
                    background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </div>
                  <div>
                    <div style={{ color: '#f3f4f6', fontWeight: 600, fontSize: '14px' }}>Todos los leads</div>
                    <div style={{ color: '#9ca3af', fontSize: '12px' }}>Exportar todos los registros</div>
                  </div>
                </div>
                <span style={{
                  padding: '3px 10px', borderRadius: '12px',
                  background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8',
                  fontSize: '12px', fontWeight: 600
                }}>
                  {countTodos}
                </span>
              </button>

              {/* Opción 2: Solo los contactados */}
              <button
                type="button"
                onClick={() => handleExport('contactados')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  background: '#1a1c25',
                  border: '1px solid #2e3040',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'border-color 0.15s, background 0.15s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#10b981'
                  e.currentTarget.style.background = '#222533'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#2e3040'
                  e.currentTarget.style.background = '#1a1c25'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '8px',
                    background: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                      <polyline points="22 4 12 14.01 9 11.01"></polyline>
                    </svg>
                  </div>
                  <div>
                    <div style={{ color: '#f3f4f6', fontWeight: 600, fontSize: '14px' }}>Solo los contactados</div>
                    <div style={{ color: '#9ca3af', fontSize: '12px' }}>Leads que ya han sido contactados</div>
                  </div>
                </div>
                <span style={{
                  padding: '3px 10px', borderRadius: '12px',
                  background: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7',
                  fontSize: '12px', fontWeight: 600
                }}>
                  {countContactados}
                </span>
              </button>

              {/* Opción 3: Solo los no contactados */}
              <button
                type="button"
                onClick={() => handleExport('no-contactados')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px',
                  background: '#1a1c25',
                  border: '1px solid #2e3040',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'border-color 0.15s, background 0.15s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#f59e0b'
                  e.currentTarget.style.background = '#222533'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#2e3040'
                  e.currentTarget.style.background = '#1a1c25'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '8px',
                    background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                  </div>
                  <div>
                    <div style={{ color: '#f3f4f6', fontWeight: 600, fontSize: '14px' }}>Solo los no contactados</div>
                    <div style={{ color: '#9ca3af', fontSize: '12px' }}>Leads pendientes por contactar</div>
                  </div>
                </div>
                <span style={{
                  padding: '3px 10px', borderRadius: '12px',
                  background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24',
                  fontSize: '12px', fontWeight: 600
                }}>
                  {countNoContactados}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowExportModal(false)}
              style={{
                width: '100%',
                padding: '10px',
                background: 'none',
                border: '1px solid #2e3040',
                borderRadius: '8px',
                color: '#9ca3af',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </>
  )
}
