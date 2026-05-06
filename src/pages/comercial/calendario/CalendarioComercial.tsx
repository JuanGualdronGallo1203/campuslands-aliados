import { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { getComercialDatos } from '../../../services/comercial.service';
import { listarVisitasComercial, type VisitaCalendario } from '../../../services/calendario.service';
import { VistaCalendario } from '../../../components/ui/VistaCalendario';

export default function CalendarioComercial() {
  const { user } = useAuth();
  const [visitas, setVisitas] = useState<VisitaCalendario[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const fetchVisitas = async () => {
      const { data: comercial } = await getComercialDatos(user.id);
      if (comercial) {
        const hoy = new Date();
        const mes = hoy.getMonth() + 1;
        const anio = hoy.getFullYear();
        const { data } = await listarVisitasComercial(comercial.id, mes, anio);
        if (data) setVisitas(data);
      }
      setLoading(false);
    };
    fetchVisitas();
  }, [user]);

  if (loading) return <div style={{ padding: '2rem' }}>Cargando tu calendario...</div>;

  return (
    <div className="admin-content-area">
      <VistaCalendario visitas={visitas} title="Mis Visitas Programadas" />
    </div>
  );
}
