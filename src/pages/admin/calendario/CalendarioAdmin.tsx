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
      await fetchVisitas(currentDate); // Refrescar datos
    }
  };

  const visitasFiltradas = filtroComercial === 'todos' 
    ? visitas 
    : visitas.filter(v => v.comercial_id === filtroComercial);

  if (loading && visitas.length === 0) return <div style={{ padding: '2rem', color: '#9ca3af' }}>Cargando calendario...</div>;

  return (
    <div className="admin-content">
      <VistaCalendario 
        visitas={visitasFiltradas} 
        title="Calendario de Visitas"
        isAdmin={true}
        comerciales={comerciales}
        onReasignarComercial={handleReasignar}
        currentDate={currentDate}
        onMonthChange={handleMonthChange}
        renderHeaderActions={() => (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f3f4f6' }}>Filtrar por Comercial:</label>
            <select 
              style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #2e3040', background: '#1a1c25', color: '#f3f4f6' }}
              value={filtroComercial}
              onChange={(e) => setFiltroComercial(e.target.value === 'todos' ? 'todos' : Number(e.target.value))}
            >
              <option value="todos">Todos los comerciales</option>
              {comerciales.map(c => (
                <option key={c.id} value={c.id}>
                  {c.nombre} {c.apellido ?? ''}
                </option>
              ))}
            </select>
          </div>
        )}
      />
    </div>
  );
}
