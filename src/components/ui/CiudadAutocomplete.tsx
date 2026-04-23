import { useEffect, useRef, useState } from 'react'
import { CIUDADES_COLOMBIA } from '../../constants/ciudadesColombia'

interface Props {
  value: string
  onChange: (ciudad: string) => void
  inputStyle: React.CSSProperties
}

export default function CiudadAutocomplete({ value, onChange, inputStyle }: Props) {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const filtradas = query.trim().length > 0
    ? CIUDADES_COLOMBIA.filter(c =>
        c.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : []

  useEffect(() => {
    setQuery(value)
  }, [value])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        if (!CIUDADES_COLOMBIA.includes(query)) {
          setQuery(value)
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [query, value])

  function handleSelect(ciudad: string) {
    setQuery(ciudad)
    onChange(ciudad)
    setOpen(false)
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value)
    setOpen(true)
    if (e.target.value === '') onChange('')
  }

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <input
        type="text"
        value={query}
        onChange={handleInputChange}
        onFocus={() => query.trim().length > 0 && setOpen(true)}
        placeholder="Buscar ciudad..."
        style={inputStyle}
        autoComplete="off"
      />
      {open && filtradas.length > 0 && (
        <ul style={{
          position: 'absolute',
          top: 'calc(100% + 4px)',
          left: 0,
          right: 0,
          background: '#1a1c27',
          border: '1px solid #2e3040',
          borderRadius: '8px',
          margin: 0,
          padding: '4px 0',
          listStyle: 'none',
          zIndex: 100,
          maxHeight: '220px',
          overflowY: 'auto',
        }}>
          {filtradas.map(ciudad => (
            <li
              key={ciudad}
              onMouseDown={() => handleSelect(ciudad)}
              style={{
                padding: '8px 12px',
                fontSize: '14px',
                color: ciudad === value ? '#a5b4fc' : '#f3f4f6',
                cursor: 'pointer',
                background: 'transparent',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#2e3040')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              {ciudad}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
