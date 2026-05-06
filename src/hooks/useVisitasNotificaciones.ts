import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { crearNotificacion } from '../services/notificacion.service';
import { marcarNotificacionEnviada } from '../services/calendario.service';

/**
 * Hook que revisa cada 5 minutos (por defecto) si existen visitas próximas
 * (en los próximos 30 minutos) sin haber sido notificadas y genera una
 * notificación en la tabla `notificacion`.
 *
 * Se monta en `ComercialLayout` pasando el id del comercial.
 */
export function useVisitasNotificaciones(comercialId: number | null) {
  useEffect(() => {
    if (!comercialId) return;
    
    const checkVisitas = async () => {
      const ahora = new Date();
      const limite = new Date(ahora.getTime() + 30 * 60 * 1000); // 30 min
      
      const { data, error } = await supabase
        .from('referido')
        .select('id, nombre, apellido, fecha_visita, leads!inner(comercial_id)')
        .eq('notificacion_visita_enviada', false)
        .gte('fecha_visita', ahora.toISOString())
        .lte('fecha_visita', limite.toISOString())
        .eq('leads.comercial_id', comercialId);

      if (error) {
        console.error('Error al revisar visitas:', error);
        return;
      }
      
      if (!data) return;

      for (const r of data as any[]) {
        const nombre = `${r.nombre} ${r.apellido ?? ''}`.trim();
        const hora = new Date(r.fecha_visita).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
        await crearNotificacion({
          comercial_id: comercialId,
          mensaje: `⏰ Visita próxima con ${nombre} a las ${hora}`
        });
        await marcarNotificacionEnviada(r.id);
      }
    };

    // Ejecutar inmediatamente y luego cada 5 minutos
    checkVisitas();
    const intervalo = setInterval(checkVisitas, 5 * 60 * 1000);
    return () => clearInterval(intervalo);
  }, [comercialId]);
}
