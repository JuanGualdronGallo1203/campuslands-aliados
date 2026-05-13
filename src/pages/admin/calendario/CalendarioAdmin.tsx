import { useEffect, useState } from 'react';
import { listarVisitasAdmin, type VisitaCalendario } from '../../../services/calendario.service';
import { listarComerciales } from '../../../services/comerciales.service';
import { actualizarComercialLead } from '../../../services/leads.service';
import { VistaCalendario } from '../../../components/ui/VistaCalendario';
import type { Comercial } from '../../../types';

export default function CalendarioAdmin() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [visitas, setVisitas] = useState<VisitaCalendario[]>([]);
  const [comerciales, setComerciales] = useState<Comercial[]>([]);
  const [filtroComercial, setFiltroComercial] = useState<number | 'todos'>('todos');
  const [loading, setLoading] = useState(true);

  const fetchVisitas = async (date: Date) => {
    setLoading(true);
    const mes = date.getMonth() + 1;
    const anio = date.getFullYear();
    const { data } = await listarVisitasAdmin(mes, anio);
    if (data) setVisitas(data);
    setLoading(false);
  };

  useEffect(() => {
    const init = async () => {
      const { data: coms } = await listarComerciales();
      if (coms) setComerciales(coms);
      await fetchVisitas(currentDate);
    };
    init();
  }, []);

  const handleMonthChange = (newDate: Date) => {
    setCurrentDate(newDate);
    fetchVisitas(newDate);
  };

  const handleReasignar = async (leadId: number, comercialId: number) => {
    const { error } = await actualizarComercialLead(leadId, comercialId);
    if (error) {
      alert(`Error al reasignar: ${error}`);
    } else {
      await fetchVisitas(currentDate);
    }
  };

  const visitasFiltradas = filtroComercial === 'todos'
    ? visitas
    : visitas.filter(v => v.comercial_id === filtroComercial);

  if (loading && visitas.length === 0) return <div style={{ padding: '2rem', color: '#9ca3af' }}>Cargando calendario...</div>;

  return (
    <>
      {/* ── Topbar estándar (igual que Aliados, Leads, Referidos) ── */}
      <div className="admin-topbar">
        <div>
          <h1>Calendario de Visitas</h1>
          <p>Todas las agendas del mes · {currentDate.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}</p>
        </div>
        {/* Filtrar por comercial — derecha del topbar, label arriba + select abajo */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexShrink: 0 }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: '#818cf8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            Filtrar por comercial
          </label>
          <select
            value={filtroComercial}
            onChange={(e) => setFiltroComercial(e.target.value === 'todos' ? 'todos' : Number(e.target.value))}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
              color: '#fff',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              outline: 'none',
              minWidth: '190px',
              boxShadow: '0 2px 12px rgba(99,102,241,0.35)',
            }}
          >
            <option value="todos" style={{ background: '#1a1c25', color: '#f3f4f6' }}>Todos los comerciales</option>
            {comerciales.map(c => (
              <option key={c.id} value={c.id} style={{ background: '#1a1c25', color: '#f3f4f6' }}>
                {c.nombre} {c.apellido ?? ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="admin-content" style={{ overflow: 'hidden' }}>
        <VistaCalendario
          visitas={visitasFiltradas}
          isAdmin={true}
          comerciales={comerciales}
          onReasignarComercial={handleReasignar}
          currentDate={currentDate}
          onMonthChange={handleMonthChange}
        />
      </div>
    </>
  );
}
