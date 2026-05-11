import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { getComercialDatos } from '../../../services/comercial.service';
import { listarVisitasComercial, type VisitaCalendario } from '../../../services/calendario.service';
import { VistaCalendario } from '../../../components/ui/VistaCalendario';

export default function CalendarioComercial() {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [visitas, setVisitas] = useState<VisitaCalendario[]>([]);
  const [loading, setLoading] = useState(true);
  const [comercialId, setComercialId] = useState<number | null>(null);

  const fetchVisitas = useCallback(async (cId: number, date: Date) => {
    setLoading(true);
    const mes = date.getMonth() + 1;
    const anio = date.getFullYear();
    const { data } = await listarVisitasComercial(cId, mes, anio);
    if (data) setVisitas(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const fetchComercial = async () => {
      const { data: comercial } = await getComercialDatos(user.id);
      if (comercial) {
        setComercialId(comercial.id);
        fetchVisitas(comercial.id, currentDate);
      } else {
        setLoading(false);
      }
    };
    fetchComercial();
  }, [user, currentDate, fetchVisitas]);

  const handleMonthChange = (newDate: Date) => {
    setCurrentDate(newDate);
    if (comercialId) {
      fetchVisitas(comercialId, newDate);
    }
  };

  if (loading && visitas.length === 0) return <div style={{ padding: '2rem', color: '#9ca3af' }}>Cargando tu calendario...</div>;

  return (
    <div className="admin-content">
      <VistaCalendario 
        visitas={visitas} 
        title="Mis Visitas Programadas" 
        currentDate={currentDate}
        onMonthChange={handleMonthChange}
      />
    </div>
  );
}
