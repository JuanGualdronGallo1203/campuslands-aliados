import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import {
  getComercialPerfil,
  listarLeadsComercial,
  actualizarLead,
  toggleSeguimientoLead,
  toggleContactadoLead,
  actualizarComentarioComercial,
  type LeadComercial,
  type LeadFormData,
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
    const { error: err } = await actualizarLead(referidoId, editForm)
    if (err) return err
    setLeads(prev => prev.map(l =>
      l.referido_id === referidoId
        ? { ...l, ...editForm, nombre: editForm.nombre ?? l.nombre }
        : l
    ))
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
    await toggleContactadoLead(lead.referido_id, nuevo)
    setLeads(prev => prev.map(l =>
      l.lead_id === lead.lead_id ? { ...l, contactado: nuevo } : l
    ))
  }

  async function guardarComentario(lead: LeadComercial, comentario: string) {
    await actualizarComentarioComercial(lead.referido_id, comentario)
    setLeads(prev => prev.map(l =>
      l.lead_id === lead.lead_id ? { ...l, comentarios: comentario } : l
    ))
  }

  return {
    comercialId, leads, loading, error,
    guardarEdicion, confirmarSeguimiento, toggleContactado, guardarComentario,
  }
}
