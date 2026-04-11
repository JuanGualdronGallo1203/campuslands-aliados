import { useEffect, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { crearReferido, type ReferidoFormData } from '../../../services/referidos.service'
import { listarComerciales } from '../../../services/comerciales.service'
import type { Comercial } from '../../../types'

const CAMPOS_SISTEMA = [
  { key: 'nombre',          label: 'Nombre',          required: true  },
  { key: 'codigo_aliado',   label: 'Código aliado',   required: true  },
  { key: 'apellido',        label: 'Apellido',         required: false },
  { key: 'segundo_nombre',  label: 'Segundo nombre',  required: false },
  { key: 'segund_apellido', label: 'Segundo apellido',required: false },
  { key: 'telefono',        label: 'Teléfono',        required: false },
  { key: 'edad',            label: 'Edad',            required: false },
  { key: 'interes',         label: 'Interés',         required: false },
  { key: 'trazabilidad',    label: 'Trazabilidad',    required: false },
  { key: 'jornada_interes', label: 'Jornada interés', required: false },
  { key: 'prioridad',       label: 'Prioridad',       required: false },
  { key: 'comentarios',     label: 'Comentarios',     required: false },
  { key: 'comercial',       label: 'Comercial',       required: false },
]

type Mapeo = Record<string, string>

interface ResultadoFila {
  fila: number
  nombre: string
  codigoAliado: string
  ok: boolean
  error?: string
}

interface Props {
  onClose: () => void
  onImportado: () => void
}

const s: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
  },
  modal: {
    background: '#111218', border: '1px solid #2e3040', borderRadius: '16px',
    padding: '28px', width: '100%', maxWidth: '640px',
    maxHeight: '88vh', overflowY: 'auto',
  },
  title:    { margin: 0, fontSize: '18px', color: '#f3f4f6', fontWeight: 700 },
  subtitle: { margin: '4px 0 0', fontSize: '13px', color: '#6b7280' },
  label: {
    display: 'block', fontSize: '12px', color: '#6b7280',
    textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px',
  },
  select: {
    width: '100%', background: '#0d0e14', border: '1px solid #2e3040',
    borderRadius: '8px', padding: '8px 10px', fontSize: '13px',
    color: '#f3f4f6', outline: 'none',
  },
  btnPrimary: {
    padding: '10px 20px', background: 'linear-gradient(135deg,#6366f1,#7c3aed)',
    border: 'none', borderRadius: '8px', color: '#fff',
    fontSize: '14px', fontWeight: 600, cursor: 'pointer',
  },
  btnSecondary: {
    padding: '10px 20px', background: 'none', border: '1px solid #2e3040',
    borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer',
  },
  tag: {
    display: 'inline-block', padding: '2px 8px', borderRadius: '999px',
    fontSize: '11px', fontWeight: 600,
  },
}

export default function ImportarReferidosModal({ onClose, onImportado }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)

  const [columnas, setColumnas]         = useState<string[]>([])
  const [filas, setFilas]               = useState<Record<string, string>[]>([])
  const [archivoNombre, setArchivoNombre] = useState('')
  const [mapeo, setMapeo]               = useState<Mapeo>({})
  const [comerciales, setComerciales]   = useState<Comercial[]>([])
  const [importando, setImportando]     = useState(false)
  const [progreso, setProgreso]         = useState(0)
  const [resultados, setResultados]     = useState<ResultadoFila[] | null>(null)

  const paso = resultados ? 3 : columnas.length > 0 ? 2 : 1

  useEffect(() => {
    listarComerciales().then(({ data }) => { if (data) setComerciales(data) })
  }, [])

  // ── Paso 1: leer archivo ─────────────────────────────────────────
  function handleArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setArchivoNombre(file.name)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target!.result as ArrayBuffer)
      const wb = XLSX.read(data, { type: 'array' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const json: Record<string, string>[] = XLSX.utils.sheet_to_json(ws, { defval: '' })
      if (json.length === 0) return
      setColumnas(Object.keys(json[0]))
      setFilas(json)
      setMapeo({})
    }
    reader.readAsArrayBuffer(file)
  }

  // ── Paso 2: mapeo ────────────────────────────────────────────────
  function handleMapeo(campo: string, columna: string) {
    setMapeo(prev => ({ ...prev, [campo]: columna }))
  }

  const camposMapeados    = CAMPOS_SISTEMA.filter(c => mapeo[c.key])
  const faltanRequeridos  = CAMPOS_SISTEMA.filter(c => c.required && !mapeo[c.key])

  const preview = filas.slice(0, 3).map(fila => {
    const row: Record<string, string> = {}
    camposMapeados.forEach(c => { row[c.label] = fila[mapeo[c.key]] ?? '' })
    return row
  })

  // ── Paso 3: importar ─────────────────────────────────────────────
  async function handleImportar() {
    if (faltanRequeridos.length > 0) return
    setImportando(true)
    setProgreso(0)

    const res: ResultadoFila[] = []

    for (let i = 0; i < filas.length; i++) {
      const fila = filas[i]
      const nombre       = String(fila[mapeo['nombre']]        ?? '').trim()
      const codigoAliado = String(fila[mapeo['codigo_aliado']] ?? '').trim()

      if (!nombre || !codigoAliado) {
        res.push({ fila: i + 2, nombre: nombre || '—', codigoAliado, ok: false, error: 'Nombre o código aliado vacío' })
        setProgreso(Math.round(((i + 1) / filas.length) * 100))
        break
      }

      const datos: ReferidoFormData = {
        nombre,
        apellido:        mapeo['apellido']        ? String(fila[mapeo['apellido']] ?? '').trim()        || '' : '',
        segundo_nombre:  mapeo['segundo_nombre']  ? String(fila[mapeo['segundo_nombre']] ?? '').trim()  || undefined : undefined,
        segund_apellido: mapeo['segund_apellido'] ? String(fila[mapeo['segund_apellido']] ?? '').trim() || undefined : undefined,
        telefono:        mapeo['telefono']        ? String(fila[mapeo['telefono']] ?? '').trim()        || '' : '',
        edad:            mapeo['edad']            ? Number(fila[mapeo['edad']]) || undefined             : undefined,
        interes:         mapeo['interes']         ? String(fila[mapeo['interes']] ?? '').trim()         || undefined : undefined,
        trazabilidad:    mapeo['trazabilidad']    ? String(fila[mapeo['trazabilidad']] ?? '').trim()    || undefined : undefined,
        jornada_interes: mapeo['jornada_interes'] ? String(fila[mapeo['jornada_interes']] ?? '').trim() || undefined : undefined,
        prioridad:       mapeo['prioridad']       ? String(fila[mapeo['prioridad']] ?? '').trim()       || undefined : undefined,
        comentarios:     mapeo['comentarios']     ? String(fila[mapeo['comentarios']] ?? '').trim()     || undefined : undefined,
      }

      // Resolver comercial por nombre
      let comercialId: number | undefined
      if (mapeo['comercial']) {
        const nombreComercial = String(fila[mapeo['comercial']] ?? '').trim().toLowerCase()
        const match = comerciales.find(c =>
          `${c.nombre} ${c.apellido ?? ''}`.trim().toLowerCase() === nombreComercial ||
          c.nombre.toLowerCase() === nombreComercial
        )
        if (match) comercialId = match.id
      }

      const { error } = await crearReferido(datos, codigoAliado, comercialId)
      res.push({ fila: i + 2, nombre, codigoAliado, ok: !error, error: error ?? undefined })
      setProgreso(Math.round(((i + 1) / filas.length) * 100))
      if (error) break
    }

    setResultados(res)
    setImportando(false)
    if (res.some(r => r.ok)) onImportado()
  }

  const exitosos = resultados?.filter(r => r.ok).length  ?? 0
  const fallidos = resultados?.filter(r => !r.ok).length ?? 0

  return (
    <div style={s.overlay}>
      <div style={s.modal}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
          <div>
            <h2 style={s.title}>Importar referidos</h2>
            <p style={s.subtitle}>
              {paso === 1 && 'Paso 1 de 3 — Sube tu archivo Excel o CSV'}
              {paso === 2 && `Paso 2 de 3 — Mapea las columnas · ${filas.length} filas detectadas`}
              {paso === 3 && 'Paso 3 de 3 — Resultado de la importación'}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '20px', lineHeight: 1 }}>✕</button>
        </div>

        {/* ── PASO 1: subir archivo ── */}
        {paso === 1 && (
          <div>
            <div
              onClick={() => fileRef.current?.click()}
              style={{ border: '2px dashed #2e3040', borderRadius: '12px', padding: '40px', textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = '#6366f1')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = '#2e3040')}
            >
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="1.5" style={{ marginBottom: '12px' }}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              <p style={{ margin: 0, color: '#f3f4f6', fontWeight: 600 }}>
                {archivoNombre || 'Haz clic para seleccionar archivo'}
              </p>
              <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6b7280' }}>
                Formatos soportados: .xlsx, .xls, .csv
              </p>
            </div>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleArchivo} />
            <p style={{ marginTop: '16px', fontSize: '13px', color: '#6b7280' }}>
              La primera fila del archivo debe contener los nombres de las columnas.
            </p>
          </div>
        )}

        {/* ── PASO 2: mapear columnas ── */}
        {paso === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', color: '#a5b4fc' }}>
              Columnas detectadas en <strong>{archivoNombre}</strong>: {columnas.join(', ')}
            </div>

            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#9ca3af' }}>
              Selecciona qué columna corresponde a cada campo. Los marcados con * son obligatorios.
            </p>

            {CAMPOS_SISTEMA.map(campo => (
              <div key={campo.key} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', alignItems: 'center' }}>
                <label style={{ fontSize: '13px', color: campo.required ? '#f3f4f6' : '#9ca3af', fontWeight: campo.required ? 600 : 400 }}>
                  {campo.label}{campo.required && <span style={{ color: '#f87171' }}> *</span>}
                  {campo.key === 'comercial' && (
                    <span style={{ display: 'block', fontSize: '11px', color: '#6b7280', fontWeight: 400 }}>
                      nombre completo del comercial
                    </span>
                  )}
                </label>
                <select
                  value={mapeo[campo.key] ?? ''}
                  onChange={e => handleMapeo(campo.key, e.target.value)}
                  style={s.select}
                >
                  <option value="">— No importar —</option>
                  {columnas.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                </select>
              </div>
            ))}

            {/* Vista previa */}
            {camposMapeados.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <p style={{ ...s.label as React.CSSProperties, marginBottom: '8px' }}>Vista previa (primeras 3 filas)</p>
                <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #2e3040' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ background: '#0d0e14' }}>
                        {camposMapeados.map(c => (
                          <th key={c.key} style={{ padding: '8px 12px', color: '#6b7280', textAlign: 'left', whiteSpace: 'nowrap' }}>{c.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((row, i) => (
                        <tr key={i} style={{ borderTop: '1px solid #2e3040' }}>
                          {camposMapeados.map(c => (
                            <td key={c.key} style={{ padding: '8px 12px', color: '#f3f4f6', whiteSpace: 'nowrap' }}>{row[c.label] || '—'}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {faltanRequeridos.length > 0 && (
              <p style={{ fontSize: '13px', color: '#f87171', margin: 0 }}>
                Faltan campos obligatorios: {faltanRequeridos.map(c => c.label).join(', ')}
              </p>
            )}

            {importando && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af', marginBottom: '6px' }}>
                  <span>Importando...</span><span>{progreso}%</span>
                </div>
                <div style={{ background: '#1a1c25', borderRadius: '999px', height: '6px' }}>
                  <div style={{ background: 'linear-gradient(135deg,#6366f1,#7c3aed)', borderRadius: '999px', height: '6px', width: `${progreso}%`, transition: 'width 0.3s' }} />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button style={s.btnSecondary} onClick={() => { setColumnas([]); setFilas([]); setArchivoNombre('') }}>
                Volver
              </button>
              <button
                style={{ ...s.btnPrimary, flex: 1, opacity: (faltanRequeridos.length > 0 || importando) ? 0.5 : 1, cursor: (faltanRequeridos.length > 0 || importando) ? 'not-allowed' : 'pointer' }}
                disabled={faltanRequeridos.length > 0 || importando}
                onClick={handleImportar}
              >
                {importando ? `Importando... ${progreso}%` : `Importar ${filas.length} referido${filas.length !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        )}

        {/* ── PASO 3: resultados ── */}
        {paso === 3 && resultados && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '12px' }}>
              <div style={{ flex: 1, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: '28px', fontWeight: 700, color: '#6ee7b7' }}>{exitosos}</p>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#9ca3af' }}>Importados</p>
              </div>
              <div style={{ flex: 1, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: '28px', fontWeight: 700, color: '#fca5a5' }}>{fallidos}</p>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#9ca3af' }}>Fallidos</p>
              </div>
              <div style={{ flex: 1, background: 'rgba(107,114,128,0.1)', border: '1px solid rgba(107,114,128,0.3)', borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: '28px', fontWeight: 700, color: '#d1d5db' }}>{filas.length - exitosos - fallidos}</p>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#9ca3af' }}>Sin procesar</p>
              </div>
            </div>

            {fallidos > 0 && (
              <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', color: '#fcd34d' }}>
                La importación se detuvo en la fila {resultados.find(r => !r.ok)?.fila}. Corrige el error y vuelve a importar desde esa fila.
              </div>
            )}

            <div style={{ border: '1px solid #2e3040', borderRadius: '8px', overflow: 'hidden', maxHeight: '260px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: '#0d0e14', position: 'sticky', top: 0 }}>
                    <th style={{ padding: '8px 12px', color: '#6b7280', textAlign: 'left' }}>Fila</th>
                    <th style={{ padding: '8px 12px', color: '#6b7280', textAlign: 'left' }}>Nombre</th>
                    <th style={{ padding: '8px 12px', color: '#6b7280', textAlign: 'left' }}>Cód. Aliado</th>
                    <th style={{ padding: '8px 12px', color: '#6b7280', textAlign: 'left' }}>Estado</th>
                    <th style={{ padding: '8px 12px', color: '#6b7280', textAlign: 'left' }}>Error</th>
                  </tr>
                </thead>
                <tbody>
                  {resultados.map((r, i) => (
                    <tr key={i} style={{ borderTop: '1px solid #2e3040' }}>
                      <td style={{ padding: '8px 12px', color: '#9ca3af' }}>{r.fila}</td>
                      <td style={{ padding: '8px 12px', color: '#f3f4f6' }}>{r.nombre}</td>
                      <td style={{ padding: '8px 12px', color: '#f3f4f6' }}>{r.codigoAliado}</td>
                      <td style={{ padding: '8px 12px' }}>
                        {r.ok
                          ? <span style={{ ...s.tag, background: 'rgba(16,185,129,0.15)', color: '#6ee7b7' }}>OK</span>
                          : <span style={{ ...s.tag, background: 'rgba(239,68,68,0.15)', color: '#fca5a5' }}>Error</span>
                        }
                      </td>
                      <td style={{ padding: '8px 12px', color: '#f87171', fontSize: '11px' }}>{r.error ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button style={{ ...s.btnPrimary, width: '100%' }} onClick={onClose}>
              Cerrar
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
