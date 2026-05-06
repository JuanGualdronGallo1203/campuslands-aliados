import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getComercialPerfil,
  listarLeadsComercial,
  actualizarLead,
  toggleSeguimientoLead,
  toggleContactadoLead,
  actualizarComentarioComercial,
  agregarObservacion,
  registrarTrazabilidad,
  type LeadComercial,
  type LeadFormData,
  type Observacion,
  type Trazabilidad,
} from '../../../services/comercial.service'

export function useLeads() {
  const { user } = useAuth()
  const [comercialId, setComercialId] = useState<number | null>(null)
  const [leads, setLeads] = useState<LeadComercial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user?.id) return
    getComercialPerfil(user.id).then(({ data }) => {
      if (!data?.id) return
      setComercialId(data.id)
      listarLeadsComercial(data.id).then(({ data: l, error: e }) => {
        if (e) setError(e)
        else setLeads(l ?? [])
        setLoading(false)
      })
    })
  }, [user])

  async function guardarEdicion(referidoId: number, editForm: Partial<LeadFormData>) {
    const leadActual = leads.find(l => l.referido_id === referidoId)
    const { error: err } = await actualizarLead(referidoId, editForm)
    if (err) return err
    if (comercialId && editForm.trazabilidad && editForm.trazabilidad !== leadActual?.trazabilidad) {
      await registrarTrazabilidad(referidoId, comercialId, editForm.trazabilidad)
    }
    setLeads(prev => prev.map(l => {
      if (l.referido_id !== referidoId) return l
      const updated: LeadComercial = {
        ...l,
        ...editForm,
        nombre: editForm.nombre ?? l.nombre,
        // Convertir null → undefined para compatibilidad con LeadComercial
        fecha_pospuesto: editForm.fecha_pospuesto === null ? undefined : editForm.fecha_pospuesto ?? l.fecha_pospuesto,
        fecha_visita: editForm.fecha_visita === null ? undefined : editForm.fecha_visita ?? l.fecha_visita,
      }
      return updated
    }))
    return null
  }

  async function confirmarSeguimiento(lead: LeadComercial) {
    const nuevo = !lead.seguimiento
    await toggleSeguimientoLead(lead.referido_id, nuevo)
    setLeads(prev => prev.map(l =>
      l.referido_id === lead.referido_id ? { ...l, seguimiento: nuevo } : l
    ))
  }

  async function toggleContactado(lead: LeadComercial) {
    const nuevo = !lead.contactado
    const nuevaTrazabilidad: Trazabilidad | undefined = nuevo && !lead.trazabilidad ? 'En proceso' : undefined
    await toggleContactadoLead(lead.referido_id, nuevo, nuevaTrazabilidad)
    if (nuevaTrazabilidad && comercialId) {
      await registrarTrazabilidad(lead.referido_id, comercialId, nuevaTrazabilidad)
    }
    setLeads(prev => prev.map(l =>
      l.lead_id === lead.lead_id ? { ...l, contactado: nuevo, ...(nuevaTrazabilidad ? { trazabilidad: nuevaTrazabilidad } : {}) } : l
    ))
  }

  async function guardarComentario(lead: LeadComercial, comentario: string) {
    await actualizarComentarioComercial(lead.referido_id, comentario)
    setLeads(prev => prev.map(l =>
      l.lead_id === lead.lead_id ? { ...l, comentarios: comentario } : l
    ))
  }

  async function guardarObservacion(lead: LeadComercial, texto: string): Promise<Observacion | null> {
    if (!comercialId) return null
    const { data } = await agregarObservacion(lead.referido_id, comercialId, texto)
    return data
  }

  return {
    comercialId, leads, loading, error,
    guardarEdicion, confirmarSeguimiento, toggleContactado, guardarComentario, guardarObservacion,
  }
}
