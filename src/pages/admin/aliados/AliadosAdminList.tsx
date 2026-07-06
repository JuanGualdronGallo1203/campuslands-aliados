import { useEffect, useMemo, useRef, useState } from 'react'
import {
  listarAliadosAdmin,
  listarGremios,
  toggleEstadoAliado,
  updateAliadoDatos,
  eliminarAliado,
  crearAliado,
  verificarTelefonoAliado,
  cambiarPasswordAliado,
  type AliadoAdmin,
  type Gremio,
  type NuevoAliadoData,
} from '../../../services/aliado.service'
import { exportToExcel } from '../../../utils/excel.utils'
import ImportarAliadosModal from './ImportarAliadosModal'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'


const GENEROS = ['Masculino', 'Femenino']

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#0d0e14', border: '1px solid #2e3040',
  borderRadius: '8px', padding: '9px 12px', fontSize: '14px',
  color: '#f3f4f6', outline: 'none', boxSizing: 'border-box',
  colorScheme: 'dark',
}

const inputErrorStyle = {
  ...inputStyle, border: '1px solid rgba(239,68,68,0.6)',
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '12px', color: '#6b7280',
  textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px',
}

const fieldErrStyle: React.CSSProperties = {
  margin: '4px 0 0', fontSize: '12px', color: '#f87171',
}

type FormData = {
  nombre: string; segundo_nombre: string; apellido: string; segundo_apellido: string
  documento: string; fecha_nacimiento: string
  telefono: string; ciudad: string; genero: string; dirrecion: string; barrio: string
  gremio_id: string; subgremio_id: string
}

function toForm(a: AliadoAdmin): FormData {
  return {
    nombre: a.nombre ?? '',
    segundo_nombre: a.segundo_nombre ?? '',
    apellido: a.apellido ?? '',
    segundo_apellido: a.segundo_apellido ?? '',
    documento: a.documento ? String(a.documento) : '',
    fecha_nacimiento: a.fecha_nacimiento ?? '',
    telefono: a.telefono ?? '',
    ciudad: a.ciudad ?? '',
    genero: a.genero ?? '',
    dirrecion: a.dirrecion ?? '',
    barrio: a.barrio ?? '',
    gremio_id: a.gremio_id ? String(a.gremio_id) : '',
    subgremio_id: a.subgremio_id ? String(a.subgremio_id) : '',
  }
}

export default function AliadosAdminList() {
  const [aliados, setAliados] = useState<AliadoAdmin[]>([])
  const [gremios, setGremios] = useState<Gremio[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [search, setSearch] = useState('')
  const [searchDebounced, setSearchDebounced] = useState('')
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [sinGremio, setSinGremio] = useState(false)
  const [conGremio, setConGremio] = useState(false)
  const [estadoFiltro, setEstadoFiltro] = useState<'todos' | 'activo' | 'inactivo'>('todos')
  const [gremioFiltro, setGremioFiltro] = useState<string>('')
  const [selected, setSelected] = useState<AliadoAdmin | null>(null)
  const [editando, setEditando] = useState(false)
  const [form, setForm] = useState<FormData | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const modalRef = useRef<HTMLDivElement>(null)

  // Modal de creación
  const [showCrear, setShowCrear] = useState(false)
  const [creando, setCreando] = useState(false)
  const [crearError, setCrearError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Modal de cambio de contraseña
  const [aliadoPassword, setAliadoPassword] = useState<AliadoAdmin | null>(null)
  const [nuevaPassword, setNuevaPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordOk, setPasswordOk] = useState(false)

  // Modal de importación
  const [showImportar, setShowImportar] = useState(false)
  const [nuevoForm, setNuevoForm] = useState<NuevoAliadoData>({
    nombre: '', segundo_nombre: '', apellido: '', segundo_apellido: '',
    documento: undefined, telefono: '', password: '',
    correo: '', fecha_nacimiento: '', ciudad: '', barrio: '', dirrecion: '',
    genero: undefined, gremio_id: undefined, subgremio_id: undefined,
  })
  const crearModalRef = useRef<HTMLDivElement>(null)

  useEffect(() => { cargar() }, [])

  async function cargar() {
    setLoading(true)
    const [aliadosRes, gremiosRes] = await Promise.all([listarAliadosAdmin(), listarGremios()])
    if (aliadosRes.error) setError(aliadosRes.error)
    else setAliados(aliadosRes.data ?? [])
    setGremios(gremiosRes.data ?? [])
    setLoading(false)
  }

  function handleOpen(a: AliadoAdmin) {
    setSelected(a)
    setEditando(false)
    setSaveError(null)
  }

  function handleClose() {
    setSelected(null)
    setEditando(false)
    setForm(null)
    setSaveError(null)
  }

  function handleStartEdit() {
    if (!selected) return
    setForm(toForm(selected))
    setEditando(true)
    setSaveError(null)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target
    setForm(prev => {
      if (!prev) return prev
      if (name === 'gremio_id') return { ...prev, gremio_id: value, subgremio_id: '' }
      return { ...prev, [name]: value }
    })
  }

  async function handleSave() {
    if (!selected || !form) return
    setSaving(true)
    setSaveError(null)
    const gremioSeleccionado = gremios.find(g => g.id === Number(form.gremio_id))
    const subgremioSeleccionado = gremioSeleccionado?.subgremios.find(s => s.id === Number(form.subgremio_id))
    const payload = {
      nombre: form.nombre,
      segundo_nombre: form.segundo_nombre || undefined,
      apellido: form.apellido || undefined,
      segundo_apellido: form.segundo_apellido || undefined,
      documento: form.documento ? Number(form.documento) : undefined,
      fecha_nacimiento: form.fecha_nacimiento || null,
      telefono: form.telefono || undefined,
      ciudad: form.ciudad || undefined,
      genero: (form.genero || undefined) as any,
      dirrecion: form.dirrecion || undefined,
      barrio: form.barrio || undefined,
      gremio_id: form.gremio_id ? Number(form.gremio_id) : null,
      subgremio_id: form.subgremio_id ? Number(form.subgremio_id) : null,
    }
    const { error } = await updateAliadoDatos(selected.id, payload as any)
    setSaving(false)
    if (error) { setSaveError(error); return }

    const updated: AliadoAdmin = {
      ...selected, ...payload,
      nombre_gremio: gremioSeleccionado?.nombre_gremio,
      nombre_subgremio: subgremioSeleccionado?.nombre_subgremio,
      fecha_nacimiento: payload.fecha_nacimiento ?? undefined,
      gremio_id: payload.gremio_id ?? undefined,
      subgremio_id: payload.subgremio_id ?? undefined,
    }
    setAliados(prev => prev.map(a => a.id === selected.id ? updated : a))
    setSelected(updated)
    setEditando(false)
  }

  function abrirCambiarPassword(aliado: AliadoAdmin) {
    setAliadoPassword(aliado)
    setNuevaPassword('')
    setPasswordError(null)
    setPasswordOk(false)
  }

  async function handleCambiarPassword() {
    if (!aliadoPassword) return
    if (nuevaPassword.length < 8) { setPasswordError('Mínimo 8 caracteres.'); return }
    setPasswordSaving(true)
    setPasswordError(null)
    setPasswordOk(false)
    const { error } = await cambiarPasswordAliado(aliadoPassword.id, nuevaPassword)
    setPasswordSaving(false)
    if (error) { setPasswordError(error); return }
    setPasswordOk(true)
    setNuevaPassword('')
  }

  async function handleEliminar(aliado: AliadoAdmin) {
    if (!window.confirm(`¿Eliminar a ${aliado.nombre} ${aliado.apellido ?? ''}? Se borrarán todos sus referidos. Esta acción no se puede deshacer.`)) return
    const { error } = await eliminarAliado(aliado.id)
    if (error) { setError(error); return }
    setAliados(prev => prev.filter(a => a.id !== aliado.id))
    if (selected?.id === aliado.id) handleClose()
  }

  async function handleToggleEstado(aliado: AliadoAdmin) {
    const nuevoEstado = !aliado.estado_aliado
    const { error } = await toggleEstadoAliado(aliado.id, nuevoEstado)
    if (error) { setError(error); return }
    setAliados(prev => prev.map(a => a.id === aliado.id ? { ...a, estado_aliado: nuevoEstado } : a))
    if (selected?.id === aliado.id) setSelected(prev => prev ? { ...prev, estado_aliado: nuevoEstado } : prev)
  }

  function handleNuevoChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target
    if (fieldErrors[name]) setFieldErrors(prev => { const n = { ...prev }; delete n[name]; return n })
    setNuevoForm(prev => {
      if (name === 'gremio_id') return { ...prev, gremio_id: value ? Number(value) : undefined, subgremio_id: undefined }
      if (name === 'subgremio_id') return { ...prev, subgremio_id: value ? Number(value) : undefined }
      if (name === 'documento') return { ...prev, documento: value ? Number(value) : undefined }
      return { ...prev, [name]: value }
    })
  }

  async function handleCrear() {
    const errs: Record<string, string> = {}
    const telefonoRegex = /^[0-9]{7,15}$/

    if (!nuevoForm.nombre.trim()) errs.nombre = 'El nombre es obligatorio.'
    if (!nuevoForm.telefono.trim()) {
      errs.telefono = 'El teléfono es obligatorio.'
    } else if (!telefonoRegex.test(nuevoForm.telefono.trim())) {
      errs.telefono = 'Ingresa un número de teléfono válido (solo dígitos).'
    }
    if (!nuevoForm.password.trim()) {
      errs.password = 'La contraseña es obligatoria.'
    } else if (nuevoForm.password.length < 8) {
      errs.password = 'Mínimo 8 caracteres.'
    }
    if (nuevoForm.documento !== undefined && nuevoForm.documento !== null) {
      if (isNaN(Number(nuevoForm.documento)) || Number(nuevoForm.documento) <= 0) {
        errs.documento = 'Ingresa un número de documento válido.'
      }
    }

    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return }

    // Verificar teléfono duplicado antes de llamar la Edge Function
    setCreando(true)
    setCrearError(null)
    setFieldErrors({})
    const telefonoExiste = await verificarTelefonoAliado(nuevoForm.telefono.trim())
    if (telefonoExiste) {
      setFieldErrors({ telefono: 'Este teléfono ya está registrado.' })
      setCreando(false)
      return
    }

    const { data, error } = await crearAliado(nuevoForm)
    setCreando(false)
    if (error) {
      if (error.toLowerCase().includes('already registered') || error.toLowerCase().includes('already been registered')) {
        setFieldErrors({ telefono: 'Este teléfono ya está registrado.' })
      } else if (error.toLowerCase().includes('password')) {
        setFieldErrors({ password: error })
      } else {
        setCrearError(error)
      }
      return
    }
    if (data) setAliados(prev => [data, ...prev])
    setShowCrear(false)
    setFieldErrors({})
    setNuevoForm({
      nombre: '', segundo_nombre: '', apellido: '', segundo_apellido: '',
      documento: undefined, telefono: '', password: '',
      correo: '', fecha_nacimiento: '', ciudad: '', barrio: '', dirrecion: '',
      genero: undefined, gremio_id: undefined, subgremio_id: undefined,
    })
    setCrearError(null)
  }

  // Cerrar modal al click fuera (solo en modo vista)
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!editando && modalRef.current && !modalRef.current.contains(e.target as Node)) {
        handleClose()
      }
    }
    if (selected) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [selected, editando])

  // Bloquear scroll si hay alguna ventana emergente abierta
  useEffect(() => {
    if (showCrear || selected || showImportar || !!aliadoPassword) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showCrear, selected, showImportar, aliadoPassword])

  const PAGE_SIZE = 6

  const filtrados = useMemo(() => aliados.filter(a => {
    const q = searchDebounced.toLowerCase()
    const matchSearch =
      a.nombre?.toLowerCase().includes(q) ||
      a.apellido?.toLowerCase().includes(q) ||
      a.correo?.toLowerCase().includes(q) ||
      a.codigo_aliado?.toLowerCase().includes(q) ||
      a.ciudad?.toLowerCase().includes(q) ||
      a.telefono?.toLowerCase().includes(q)
    const matchSinGremio = !sinGremio || !a.gremio_id
    const matchConGremio = !conGremio || !!a.gremio_id
    const matchGremio = !gremioFiltro || String(a.gremio_id) === gremioFiltro
    const matchEstado =
      estadoFiltro === 'todos' ||
      (estadoFiltro === 'activo' && a.estado_aliado) ||
      (estadoFiltro === 'inactivo' && !a.estado_aliado)
    return matchSearch && matchSinGremio && matchConGremio && matchGremio && matchEstado
  }), [aliados, searchDebounced, sinGremio, conGremio, gremioFiltro, estadoFiltro])

  const totalPages = Math.ceil(filtrados.length / PAGE_SIZE)
  const paginados = filtrados.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  function handleExportExcel() {
    const dataToExport = filtrados.map(a => ({
      'Nombre': a.nombre,
      'Segundo Nombre': a.segundo_nombre || '',
      'Apellido': a.apellido || '',
      'Segundo Apellido': a.segundo_apellido || '',
      'Correo': a.correo || '',
      'Teléfono': a.telefono || '',
      'Código': a.codigo_aliado || '',
      'Ciudad': a.ciudad || '',
      'Estado': a.estado_aliado ? 'Activo' : 'Inactivo',
      'Clasificación': a.nombre_gremio || '',
      'Subclasificación': a.nombre_subgremio || '',
    }));
    exportToExcel(dataToExport, 'aliados');
  }

  const thStyle = {
    padding: '14px 16px', textAlign: 'left' as const, fontSize: '12px',
    fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' as const, letterSpacing: '0.5px',
  }
  const tdStyle = { padding: '14px 16px', fontSize: '14px' }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Aliados</h1>
          <p>
            {filtrados.length !== aliados.length
              ? `${filtrados.length} de ${aliados.length} aliado${aliados.length !== 1 ? 's' : ''}`
              : `${aliados.length} aliado${aliados.length !== 1 ? 's' : ''} registrados`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={handleExportExcel}
            style={{
              padding: '10px', background: '#1a1c25',
              border: '1px solid #2e3040', borderRadius: '8px', color: '#10b981',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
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
          <button
            onClick={() => setShowImportar(true)}
            style={{
              padding: '10px 18px', background: '#1a1c25',
              border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af',
              fontSize: '14px', fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            Importar
          </button>
          <button
            onClick={() => { setShowCrear(true); setCrearError(null) }}
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
              border: 'none', borderRadius: '8px', color: '#fff',
              fontSize: '14px', fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Nuevo Aliado
          </button>
        </div>
      </div>

      <div className="admin-content">
        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
          {/* Fila superior: Búsqueda */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                placeholder="Buscar por nombre, correo, código, ciudad o teléfono..."
                value={search}
                onChange={e => {
                  setSearch(e.target.value)
                  setCurrentPage(0)
                  if (searchTimer.current) clearTimeout(searchTimer.current)
                  searchTimer.current = setTimeout(() => setSearchDebounced(e.target.value), 200)
                }}
                style={{
                  width: '100%', background: '#111218',
                  border: '1px solid #2e3040', borderRadius: '8px',
                  padding: '10px 14px 10px 38px', fontSize: '14px', color: '#f3f4f6',
                  outline: 'none', boxSizing: 'border-box' as const,
                  transition: 'border-color 0.2s',
                }}
              />
              <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
          </div>

          {/* Fila inferior: Filtros */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            {/* Grupo Estado */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#111218', padding: '4px', borderRadius: '10px', border: '1px solid #1e2030' }}>
              {(['todos', 'activo', 'inactivo'] as const).map(op => (
                <button
                  key={op}
                  onClick={() => setEstadoFiltro(op)}
                  style={{
                    padding: '8px 14px', borderRadius: '6px', fontSize: '13px', fontWeight: 600,
                    cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s',
                    background: estadoFiltro === op ? '#1a1c25' : 'transparent',
                    border: 'none',
                    color: estadoFiltro === op
                      ? op === 'activo' ? '#6ee7b7' : op === 'inactivo' ? '#fca5a5' : '#a5b4fc'
                      : '#6b7280',
                    boxShadow: estadoFiltro === op ? '0 1px 3px rgba(0,0,0,0.2)' : 'none',
                  }}
                >
                  {op === 'todos' ? 'Todos los Estados' : op === 'activo' ? 'Activos' : 'Inactivos'}
                </button>
              ))}
            </div>

            {/* Divisor */}
            <div style={{ width: '1px', height: '24px', background: '#1e2030' }}></div>

            {/* Grupo Clasificación */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <select
                value={gremioFiltro}
                onChange={e => {
                  setGremioFiltro(e.target.value)
                  if (e.target.value) { setSinGremio(false); setConGremio(false) }
                }}
                style={{
                  background: gremioFiltro ? 'rgba(99,102,241,0.1)' : '#111218',
                  border: gremioFiltro ? '1px solid rgba(99,102,241,0.5)' : '1px solid #2e3040',
                  borderRadius: '8px', padding: '9px 32px 9px 12px', fontSize: '13px',
                  color: gremioFiltro ? '#a5b4fc' : '#9ca3af',
                  outline: 'none', cursor: 'pointer', appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
                }}
              >
                <option value="">Todas las clasificaciones</option>
                {gremios.map(g => (
                  <option key={g.id} value={String(g.id)}>{g.nombre_gremio}</option>
                ))}
              </select>

              <button
                onClick={() => { setConGremio(v => !v); setSinGremio(false); setGremioFiltro('') }}
                style={{
                  padding: '9px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600,
                  cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s',
                  background: conGremio ? 'rgba(16,185,129,0.1)' : '#1a1c25',
                  border: conGremio ? '1px solid rgba(16,185,129,0.5)' : '1px solid #2e3040',
                  color: conGremio ? '#6ee7b7' : '#9ca3af',
                }}
              >
                {conGremio ? 'Con clasificación ✕' : 'Solo con clasificación'}
              </button>
              
              <button
                onClick={() => { setSinGremio(v => !v); setConGremio(false); setGremioFiltro('') }}
                style={{
                  padding: '9px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600,
                  cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s',
                  background: sinGremio ? 'rgba(251,191,36,0.1)' : '#1a1c25',
                  border: sinGremio ? '1px solid rgba(251,191,36,0.5)' : '1px solid #2e3040',
                  color: sinGremio ? '#fbbf24' : '#9ca3af',
                }}
              >
                {sinGremio ? 'Sin clasificación ✕' : 'Solo sin clasificación'}
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <p style={{ color: '#6b7280' }}>Cargando...</p>
        ) : filtrados.length === 0 ? (
          <p style={{ color: '#6b7280' }}>No se encontraron aliados.</p>
        ) : (
          <div style={{ background: '#1a1c25', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e2030' }}>
                  {['Nombre', 'Correo', 'Teléfono', 'Código', 'Ciudad', 'Estado', 'Acciones'].map(h => (
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginados.map(a => (
                  <tr key={a.id} style={{ borderBottom: '1px solid #1e2030' }}>
                    <td data-label="Nombre" style={{ ...tdStyle, color: '#f3f4f6', fontWeight: 500 }}>{a.nombre} {a.apellido ?? ''}</td>
                    <td data-label="Correo" style={{ ...tdStyle, color: '#9ca3af' }}>{a.correo ?? '—'}</td>
                    <td data-label="Teléfono" style={{ ...tdStyle, color: '#9ca3af' }}>{a.telefono ?? '—'}</td>
                    <td data-label="Código" style={{ ...tdStyle, color: '#818cf8', fontFamily: 'monospace', fontSize: '13px' }}>{a.codigo_aliado ?? '—'}</td>
                    <td data-label="Ciudad" style={{ ...tdStyle, color: '#9ca3af' }}>{a.ciudad ?? '—'}</td>
                    <td data-label="Estado" style={tdStyle}>
                      <button
                        onClick={() => handleToggleEstado(a)}
                        style={{
                          padding: '4px 12px', borderRadius: '20px', border: 'none',
                          fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                          background: a.estado_aliado ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                          color: a.estado_aliado ? '#6ee7b7' : '#fca5a5',
                        }}
                      >
                        {a.estado_aliado ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td data-label="Acciones" style={{ ...tdStyle, display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleOpen(a)}
                        style={{ padding: '6px 14px', background: '#232530', border: '1px solid #2e3040', borderRadius: '6px', color: '#9ca3af', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Ver detalle
                      </button>
                      <button
                        onClick={() => abrirCambiarPassword(a)}
                        style={{ padding: '6px 14px', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '6px', color: '#818cf8', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Contraseña
                      </button>
                      <button
                        onClick={() => handleEliminar(a)}
                        style={{ padding: '6px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: '#fca5a5', fontSize: '13px', cursor: 'pointer' }}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* ── Paginación ── */}
            {totalPages > 1 && (() => {
              const maxVisible = 5
              const half = Math.floor(maxVisible / 2)
              let start = Math.max(0, currentPage - half)
              let end = Math.min(totalPages, start + maxVisible)
              if (end - start < maxVisible) start = Math.max(0, end - maxVisible)
              const pageNums = Array.from({ length: end - start }, (_, i) => start + i)
              return (
                <div style={{ padding: '12px 16px', borderTop: '1px solid #1e2030', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '13px', color: '#4b5163' }}>
                    {filtrados.length} aliado{filtrados.length !== 1 ? 's' : ''} en total
                  </span>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button onClick={() => setCurrentPage(p => Math.max(0, p - 1))} disabled={currentPage === 0}
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: currentPage === 0 ? 'not-allowed' : 'pointer', background: currentPage === 0 ? 'transparent' : 'rgba(99,102,241,0.12)', border: currentPage === 0 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: currentPage === 0 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                      ← Anterior
                    </button>
                    {pageNums.map(n => (
                      <button key={n} onClick={() => setCurrentPage(n)}
                        style={{ padding: '6px 10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: n === currentPage ? 'default' : 'pointer', minWidth: '36px', background: n === currentPage ? 'linear-gradient(135deg, #6366f1, #7c3aed)' : 'rgba(99,102,241,0.08)', border: n === currentPage ? 'none' : '1px solid rgba(99,102,241,0.3)', color: n === currentPage ? '#fff' : '#818cf8', transition: 'all 0.2s' }}>
                        {n + 1}
                      </button>
                    ))}
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))} disabled={currentPage >= totalPages - 1}
                      style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: currentPage >= totalPages - 1 ? 'not-allowed' : 'pointer', background: currentPage >= totalPages - 1 ? 'transparent' : 'rgba(99,102,241,0.12)', border: currentPage >= totalPages - 1 ? '1px solid rgba(99,102,241,0.2)' : '1px solid rgba(99,102,241,0.5)', color: currentPage >= totalPages - 1 ? '#4b5163' : '#818cf8', transition: 'all 0.2s' }}>
                      Siguiente →
                    </button>
                  </div>
                </div>
              )
            })()}
          </div>
        )}
      </div>

      {/* ── Modal Crear Aliado ── */}
      {showCrear && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div
            ref={crearModalRef}
            style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto' }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', color: '#f3f4f6', fontWeight: 700 }}>Nuevo Aliado</h2>
              <button
                onClick={() => { setShowCrear(false); setCrearError(null); setFieldErrors({}) }}
                style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}
              >
                ×
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={labelStyle}>Nombre *</label>
                  <input type="text" name="nombre" value={nuevoForm.nombre} onChange={handleNuevoChange} placeholder="Ej: María" style={fieldErrors.nombre ? inputErrorStyle : inputStyle} />
                  {fieldErrors.nombre && <p style={fieldErrStyle}>{fieldErrors.nombre}</p>}
                </div>
                <div>
                  <label style={labelStyle}>Segundo nombre</label>
                  <input type="text" name="segundo_nombre" value={nuevoForm.segundo_nombre ?? ''} onChange={handleNuevoChange} placeholder="Ej: Camila" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Apellido</label>
                  <input type="text" name="apellido" value={nuevoForm.apellido ?? ''} onChange={handleNuevoChange} placeholder="Ej: García" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Segundo apellido</label>
                  <input type="text" name="segundo_apellido" value={nuevoForm.segundo_apellido ?? ''} onChange={handleNuevoChange} placeholder="Ej: López" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Documento</label>
                  <input type="number" name="documento" value={nuevoForm.documento ?? ''} onChange={handleNuevoChange} placeholder="Ej: 1234567890" style={fieldErrors.documento ? inputErrorStyle : inputStyle} />
                  {fieldErrors.documento && <p style={fieldErrStyle}>{fieldErrors.documento}</p>}
                </div>
                <div>
                  <label style={labelStyle}>Fecha nacimiento</label>
                  <DatePicker
                    selected={nuevoForm.fecha_nacimiento ? new Date(nuevoForm.fecha_nacimiento + 'T00:00:00') : null}
                    onChange={(date: Date | null) => handleNuevoChange({ target: { name: 'fecha_nacimiento', value: date ? date.toISOString().split('T')[0] : '' } } as any)}
                    dateFormat="yyyy-MM-dd"
                    customInput={<input style={inputStyle} />}
                    placeholderText="MM/DD/YYYY"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                    maxDate={new Date(new Date().setFullYear(new Date().getFullYear() - 15))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Teléfono *</label>
                  <input type="tel" name="telefono" value={nuevoForm.telefono} onChange={handleNuevoChange} placeholder="Ej: 3001234567" style={fieldErrors.telefono ? inputErrorStyle : inputStyle} />
                  {fieldErrors.telefono && <p style={fieldErrStyle}>{fieldErrors.telefono}</p>}
                </div>
                <div>
                  <label style={labelStyle}>Contraseña *</label>
                  <input type="password" name="password" value={nuevoForm.password} onChange={handleNuevoChange} placeholder="Contraseña inicial" style={fieldErrors.password ? inputErrorStyle : inputStyle} />
                  {fieldErrors.password && <p style={fieldErrStyle}>{fieldErrors.password}</p>}
                </div>
                <div>
                  <label style={labelStyle}>Correo</label>
                  <input type="email" name="correo" value={nuevoForm.correo ?? ''} onChange={handleNuevoChange} placeholder="correo@ejemplo.com (opcional)" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Género</label>
                  <select name="genero" value={nuevoForm.genero ?? ''} onChange={handleNuevoChange} style={inputStyle}>
                    <option value="">Seleccionar...</option>
                    {GENEROS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Ciudad</label>
                  <input type="text" name="ciudad" value={nuevoForm.ciudad ?? ''} onChange={handleNuevoChange} placeholder="Ej: Bucaramanga" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Barrio</label>
                  <input type="text" name="barrio" value={nuevoForm.barrio ?? ''} onChange={handleNuevoChange} placeholder="Ej: El Prado" style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Dirección</label>
                <input type="text" name="dirrecion" value={nuevoForm.dirrecion ?? ''} onChange={handleNuevoChange} placeholder="Ej: Calle 45 # 12-34" style={inputStyle} />
              </div>

              <div>
                <label style={labelStyle}>Clasificación</label>
                <select name="gremio_id" value={nuevoForm.gremio_id ?? ''} onChange={handleNuevoChange} style={inputStyle}>
                  <option value="">Sin clasificación</option>
                  {gremios.map(g => (
                    <option key={g.id} value={g.id}>{g.nombre_gremio}</option>
                  ))}
                </select>
              </div>

              {nuevoForm.gremio_id && (() => {
                const subgremios = gremios.find(g => Number(g.id) === Number(nuevoForm.gremio_id))?.subgremios ?? []
                return (
                  <div>
                    <label style={labelStyle}>Subclasificación</label>
                    <select name="subgremio_id" value={nuevoForm.subgremio_id ?? ''} onChange={handleNuevoChange} style={inputStyle} disabled={subgremios.length === 0}>
                      <option value="">{subgremios.length === 0 ? 'Esta clasificación no tiene subclasificaciones' : 'Sin subclasificación'}</option>
                      {subgremios.map(s => (
                        <option key={s.id} value={s.id}>{s.nombre_subgremio}</option>
                      ))}
                    </select>
                  </div>
                )
              })()}

              {crearError && (
                <p style={{ color: '#f87171', fontSize: '13px', margin: 0, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', padding: '10px 12px' }}>
                  {crearError}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              <button
                onClick={() => { setShowCrear(false); setCrearError(null); setFieldErrors({}) }}
                style={{ flex: 1, padding: '10px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleCrear}
                disabled={creando}
                style={{
                  flex: 1, padding: '10px',
                  background: creando ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  border: 'none', borderRadius: '8px', color: '#fff',
                  fontSize: '14px', fontWeight: 600, cursor: creando ? 'not-allowed' : 'pointer',
                }}
              >
                {creando ? 'Creando...' : 'Crear Aliado'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal ── */}
      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div
            ref={modalRef}
            style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '560px', maxHeight: '88vh', overflowY: 'auto' }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', color: '#f3f4f6', fontWeight: 700 }}>
                  {selected.nombre} {selected.apellido ?? ''}
                </h2>
                <span style={{ fontSize: '12px', color: '#818cf8', fontFamily: 'monospace' }}>
                  {selected.codigo_aliado ?? 'Sin código'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {!editando && (
                  <button
                    onClick={handleStartEdit}
                    style={{
                      padding: '6px 14px', background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                      border: 'none', borderRadius: '7px', color: '#fff', fontSize: '13px',
                      fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    Editar
                  </button>
                )}
                <button
                  onClick={handleClose}
                  style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}
                >
                  ×
                </button>
              </div>
            </div>

            {/* Badge estado */}
            <div style={{ marginBottom: '20px' }}>
              <button
                onClick={() => handleToggleEstado(selected)}
                style={{
                  padding: '4px 12px', borderRadius: '20px', border: 'none',
                  fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                  background: selected.estado_aliado ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                  color: selected.estado_aliado ? '#6ee7b7' : '#fca5a5',
                }}
              >
                {selected.estado_aliado ? 'Activo' : 'Inactivo'}
              </button>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid #1e2030', marginBottom: '20px' }} />

            {/* ── Vista lectura ── */}
            {!editando && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {[
                  { label: 'Segundo nombre',   value: selected.segundo_nombre },
                  { label: 'Segundo apellido', value: selected.segundo_apellido },
                  { label: 'Documento',        value: selected.documento },
                  { label: 'Correo',           value: selected.correo },
                  { label: 'Teléfono',         value: selected.telefono },
                  { label: 'Fecha nacimiento', value: selected.fecha_nacimiento },
                  { label: 'Género',           value: selected.genero },
                  { label: 'Ciudad',           value: selected.ciudad },
                  { label: 'Barrio',           value: selected.barrio },
                  { label: 'Dirección',        value: selected.dirrecion },
                  { label: 'Fecha registro',   value: selected.fecha_creacion },
                  { label: 'Clasificación',    value: selected.nombre_gremio },
                  { label: 'Subclasificación', value: selected.nombre_subgremio },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <span style={{ fontSize: '11px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
                    <p style={{ margin: '4px 0 0', fontSize: '14px', color: value ? '#e5e7eb' : '#4b5563', fontWeight: 500 }}>
                      {value ? String(value) : '—'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* ── Formulario edición ── */}
            {editando && form && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={labelStyle}>Nombre *</label>
                    <input type="text" name="nombre" value={form.nombre} onChange={handleChange} required style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Segundo nombre</label>
                    <input type="text" name="segundo_nombre" value={form.segundo_nombre} onChange={handleChange} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Apellido</label>
                    <input type="text" name="apellido" value={form.apellido} onChange={handleChange} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Segundo apellido</label>
                    <input type="text" name="segundo_apellido" value={form.segundo_apellido} onChange={handleChange} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Documento</label>
                    <input type="number" name="documento" value={form.documento} onChange={handleChange} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha nacimiento</label>
                    <DatePicker
                      selected={form.fecha_nacimiento ? new Date(form.fecha_nacimiento + 'T00:00:00') : null}
                      onChange={(date: Date | null) => handleChange({ target: { name: 'fecha_nacimiento', value: date ? date.toISOString().split('T')[0] : '' } } as any)}
                      dateFormat="yyyy-MM-dd"
                      customInput={<input style={inputStyle} />}
                      placeholderText="MM/DD/YYYY"
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      maxDate={new Date(new Date().setFullYear(new Date().getFullYear() - 15))}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Teléfono</label>
                    <input type="text" name="telefono" value={form.telefono} onChange={handleChange} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Género</label>
                    <select name="genero" value={form.genero} onChange={handleChange} style={inputStyle}>
                      <option value="">Seleccionar...</option>
                      {GENEROS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Ciudad</label>
                    <input type="text" name="ciudad" value={form.ciudad} onChange={handleChange} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Barrio</label>
                    <input type="text" name="barrio" value={form.barrio} onChange={handleChange} style={inputStyle} />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Dirección</label>
                  <input type="text" name="dirrecion" value={form.dirrecion} onChange={handleChange} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Clasificación</label>
                  <select name="gremio_id" value={form.gremio_id} onChange={handleChange} style={inputStyle}>
                    <option value="">Sin clasificación</option>
                    {gremios.map(g => (
                      <option key={g.id} value={g.id}>{g.nombre_gremio}</option>
                    ))}
                  </select>
                </div>
                {(() => {
                  const subgremios = gremios.find(g => g.id === Number(form.gremio_id))?.subgremios ?? []
                  if (subgremios.length === 0) return null
                  return (
                    <div>
                      <label style={labelStyle}>Subclasificación</label>
                      <select name="subgremio_id" value={form.subgremio_id} onChange={handleChange} style={inputStyle}>
                        <option value="">Sin subclasificación</option>
                        {subgremios.map(s => (
                          <option key={s.id} value={s.id}>{s.nombre_subgremio}</option>
                        ))}
                      </select>
                    </div>
                  )
                })()}

                {saveError && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{saveError}</p>}
              </div>
            )}

            {/* Footer botones */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              {editando ? (
                <>
                  <button
                    onClick={() => { setEditando(false); setSaveError(null) }}
                    style={{ flex: 1, padding: '10px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{
                      flex: 1, padding: '10px',
                      background: saving ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                      border: 'none', borderRadius: '8px', color: '#fff',
                      fontSize: '14px', fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {saving ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </>
              ) : (
                <button
                  onClick={handleClose}
                  style={{ flex: 1, padding: '10px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
                >
                  Cerrar
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Cambiar Contraseña ── */}
      {aliadoPassword && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '20px' }}>
          <div style={{ background: '#111218', border: '1px solid #2e3040', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '16px', color: '#f3f4f6', fontWeight: 600 }}>Cambiar contraseña</h3>
                <span style={{ fontSize: '13px', color: '#6b7280' }}>{aliadoPassword.nombre} {aliadoPassword.apellido ?? ''}</span>
              </div>
              <button onClick={() => setAliadoPassword(null)} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '22px', cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Nueva contraseña</label>
                <input
                  type="password"
                  value={nuevaPassword}
                  onChange={e => { setNuevaPassword(e.target.value); setPasswordError(null); setPasswordOk(false) }}
                  placeholder="Mínimo 8 caracteres"
                  style={passwordError ? inputErrorStyle : inputStyle}
                  autoFocus
                />
                {passwordError && <p style={fieldErrStyle}>{passwordError}</p>}
              </div>

              {passwordOk && (
                <p style={{ margin: 0, fontSize: '13px', color: '#6ee7b7', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '6px', padding: '10px 12px' }}>
                  Contraseña actualizada correctamente.
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              <button
                onClick={() => setAliadoPassword(null)}
                style={{ flex: 1, padding: '10px', background: 'none', border: '1px solid #2e3040', borderRadius: '8px', color: '#9ca3af', fontSize: '14px', cursor: 'pointer' }}
              >
                Cerrar
              </button>
              <button
                onClick={handleCambiarPassword}
                disabled={passwordSaving || !nuevaPassword}
                style={{
                  flex: 1, padding: '10px',
                  background: passwordSaving || !nuevaPassword ? '#374151' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  border: 'none', borderRadius: '8px', color: '#fff',
                  fontSize: '14px', fontWeight: 600, cursor: passwordSaving || !nuevaPassword ? 'not-allowed' : 'pointer',
                }}
              >
                {passwordSaving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showImportar && (
        <ImportarAliadosModal
          onClose={() => setShowImportar(false)}
          onImportado={async () => {
            const { data } = await listarAliadosAdmin()
            if (data) setAliados(data)
          }}
        />
      )}
    </>
  )
}
