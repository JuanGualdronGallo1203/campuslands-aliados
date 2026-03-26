import { type Trazabilidad, type Interes, type Prioridad } from '../../../services/comercial.service'
import { TRAZABILIDAD_COLOR, INTERES_COLOR, PRIORIDAD_COLOR } from './LeadsTabla'

const TRAZABILIDAD: Trazabilidad[] = ['En proceso', 'Agendado', 'Sandbox', 'Activo']
const INTERESES: Interes[] = ['Interesado', 'No interesado', 'Indeciso']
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
  return (
    <>
      <input
        type="text"
        placeholder="Buscar por nombre, apellido, teléfono o código aliado..."
        value={search}
        onChange={e => onSearch(e.target.value)}
        style={{
          width: '100%', maxWidth: '420px', background: '#111218',
          border: '1px solid #2e3040', borderRadius: '8px',
          padding: '10px 14px', fontSize: '14px', color: '#f3f4f6',
          outline: 'none', marginBottom: '16px', boxSizing: 'border-box' as const,
        }}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
        <span style={{ fontSize: '12px', color: '#6b7280', alignSelf: 'center', marginRight: '4px' }}>Trazabilidad:</span>
        {TRAZABILIDAD.map(t => {
          const active = filtroTrazabilidad === t
          const col = TRAZABILIDAD_COLOR[t]
          return (
            <button key={t} onClick={() => onTrazabilidad(active ? null : t)}
              style={{ padding: '5px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', border: active ? 'none' : '1px solid #2e3040', background: active ? col.bg : 'transparent', color: active ? col.color : '#6b7280' }}>
              {t}
            </button>
          )
        })}
        <div style={{ width: '1px', background: '#2e3040', margin: '0 6px' }} />
        <span style={{ fontSize: '12px', color: '#6b7280', alignSelf: 'center', marginRight: '4px' }}>Interés:</span>
        {INTERESES.map(i => {
          const active = filtroInteres === i
          const col = INTERES_COLOR[i]
          return (
            <button key={i} onClick={() => onInteres(active ? null : i)}
              style={{ padding: '5px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', border: active ? 'none' : '1px solid #2e3040', background: active ? col.bg : 'transparent', color: active ? col.color : '#6b7280' }}>
              {i}
            </button>
          )
        })}
        <div style={{ width: '1px', background: '#2e3040', margin: '0 6px' }} />
        <span style={{ fontSize: '12px', color: '#6b7280', alignSelf: 'center', marginRight: '4px' }}>Prioridad:</span>
        {PRIORIDADES.map(p => {
          const active = filtroPrioridad === p
          const col = PRIORIDAD_COLOR[p]
          return (
            <button key={p} onClick={() => onPrioridad(active ? null : p)}
              style={{ padding: '5px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', border: active ? 'none' : '1px solid #2e3040', background: active ? col.bg : 'transparent', color: active ? col.color : '#6b7280' }}>
              {p}
            </button>
          )
        })}
      </div>
    </>
  )
}
