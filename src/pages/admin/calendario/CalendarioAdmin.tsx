import { useEffect, useState } from 'react';
import { listarVisitasAdmin, type VisitaCalendario } from '../../../services/calendario.service';
import { VistaCalendario } from '../../../components/ui/VistaCalendario';

export default function CalendarioAdmin() {
  const [visitas, setVisitas] = useState<VisitaCalendario[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVisitas = async () => {
      const hoy = new Date();
      const mes = hoy.getMonth() + 1;
      const anio = hoy.getFullYear();
      const { data } = await listarVisitasAdmin(mes, anio);
      if (data) setVisitas(data);
      setLoading(false);
    };
    fetchVisitas();
  }, []);

  if (loading) return <div style={{ padding: '2rem' }}>Cargando calendario...</div>;

  return (
    <div className="admin-content-area">
      <VistaCalendario visitas={visitas} title="Calendario de Visitas (Todos)" />
    </div>
  );
}
