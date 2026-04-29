import { type Trazabilidad, type Interes, type Prioridad } from '../../../services/comercial.service'
import { TRAZABILIDAD_COLOR, INTERES_COLOR, PRIORIDAD_COLOR } from './LeadsTabla'

const TRAZABILIDAD: Trazabilidad[] = ['En proceso', 'Agendado', 'Sandbox', 'Activo', 'Expulsado', 'Retirado', 'Egresado']
const INTERESES: Interes[] = ['Interesado', 'No interesado', 'Indeciso', 'Propuesto']
const PRIORIDADES: Prioridad[] = ['Baja', 'Media', 'Alta', 'VIP']

interface Props {
  search: string
  onSearch: (v: string) => void
  filtroTrazabilidad: Trazabilidad | null
  onTrazabilidad: (v: Trazabilidad | null) => void
  filtroInteres: Interes | null
  onInteres: (v: Interes | null) => void
  filtroPrioridad: Prioridad | null
  onPrioridad: (v: Prioridad | null) => void
}

export default function FiltrosLeads({ search, onSearch, filtroTrazabilidad, onTrazabilidad, filtroInteres, onInteres, filtroPrioridad, onPrioridad }: Props) {
  const selectStyle: React.CSSProperties = {
    background: '#1a1c25',
    border: '1px solid #2e3040',
    borderRadius: '10px',
    padding: '10px 36px 10px 14px',
    fontSize: '13px',
    color: '#e5e7eb',
    outline: 'none',
    cursor: 'pointer',
    appearance: 'none',
    width: '100%',
    minWidth: '160px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 12px center',
    backgroundSize: '16px',
    transition: 'all 0.2s ease',
  }

  const labelStyle: React.CSSProperties = {
    fontSize: '11px', 
    fontWeight: 600, 
    color: '#9ca3af', 
    textTransform: 'uppercase', 
    letterSpacing: '0.5px',
    marginBottom: '8px',
    display: 'block'
  }

  const getSelectStyle = (val: string | null, mapping: Record<string, {bg: string, color: string}>) => {
    if (!val) return selectStyle;
    const colors = mapping[val];
    return {
      ...selectStyle,
      backgroundColor: colors.bg,
      color: colors.color,
      fontWeight: 600,
      border: `1px solid ${colors.color}80`, // 50% opacity border for clear definition
      boxShadow: `0 4px 12px ${colors.color}15`, // Subtle outer glow to make it stand out
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23${colors.color.substring(1)}' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
    };
  }

  return (
    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '24px', borderRadius: '16px', marginBottom: '32px', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Search */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <label style={labelStyle}>Buscar Lead</label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Buscar por nombre, apellido, teléfono..."
              value={search}
              onChange={e => onSearch(e.target.value)}
              style={{
                width: '100%', background: 'rgba(0,0,0,0.2)',
                border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px',
                padding: '14px 16px 14px 44px', fontSize: '14px', color: '#f3f4f6',
                outline: 'none', boxSizing: 'border-box' as const,
                transition: 'border-color 0.2s',
              }}
              onFocus={e => e.target.style.borderColor = 'rgba(255,255,255,0.15)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.05)'}
            />
            <svg style={{ position: 'absolute', left: '16px', top: '14px', color: '#6b7280' }} xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </div>
        </div>

        {/* Filters Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
          
          <div>
            <label style={labelStyle}>Trazabilidad</label>
            <select
              value={filtroTrazabilidad ?? ''}
              onChange={e => onTrazabilidad(e.target.value ? e.target.value as Trazabilidad : null)}
              style={getSelectStyle(filtroTrazabilidad, TRAZABILIDAD_COLOR)}
            >
              <option value="" style={{ background: '#0b0c10', color: '#e5e7eb' }}>Todas</option>
              {TRAZABILIDAD.map(t => <option key={t} value={t} style={{ background: '#0b0c10', color: '#e5e7eb' }}>{t}</option>)}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Nivel de Interés</label>
            <select
              value={filtroInteres ?? ''}
              onChange={e => onInteres(e.target.value ? e.target.value as Interes : null)}
              style={getSelectStyle(filtroInteres, INTERES_COLOR)}
            >
              <option value="" style={{ background: '#0b0c10', color: '#e5e7eb' }}>Todos</option>
              {INTERESES.map(i => <option key={i} value={i} style={{ background: '#0b0c10', color: '#e5e7eb' }}>{i}</option>)}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Prioridad</label>
            <select
              value={filtroPrioridad ?? ''}
              onChange={e => onPrioridad(e.target.value ? e.target.value as Prioridad : null)}
              style={getSelectStyle(filtroPrioridad, PRIORIDAD_COLOR)}
            >
              <option value="" style={{ background: '#0b0c10', color: '#e5e7eb' }}>Todas</option>
              {PRIORIDADES.map(p => <option key={p} value={p} style={{ background: '#0b0c10', color: '#e5e7eb' }}>{p}</option>)}
            </select>
          </div>
          
        </div>
      </div>
    </div>
  )
}
