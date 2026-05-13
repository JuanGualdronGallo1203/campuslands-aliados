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
    <>
      {/* ── Topbar estándar (igual que demás páginas del rol comercial) ── */}
      <div className="admin-topbar">
        <div>
          <h1>Mis Visitas Programadas</h1>
          <p>Todas las agendas del mes · {currentDate.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      <div className="admin-content" style={{ overflow: 'hidden' }}>
        <VistaCalendario
          visitas={visitas}
          currentDate={currentDate}
          onMonthChange={handleMonthChange}
        />
      </div>
    </>
  );
}
