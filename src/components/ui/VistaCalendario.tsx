import React from 'react';
import type { VisitaCalendario } from '../../services/calendario.service';
import styles from './VistaCalendario.module.css';

interface Props {
  visitas: VisitaCalendario[];
  /** Optional title, e.g., "Calendario Administrador" */
  title?: string;
}

/**
 * VistaCalendario – visualiza una lista de visitas en un grid premium.
 * Diseño: fondo con sutil gradiente, tarjetas con glass‑morphism,
 * micro‑animaciones al hover (scale + sombra) y tipografía Inter.
 */
export const VistaCalendario: React.FC<Props> = ({ visitas, title }) => {
  return (
    <section className={styles.container}>
      {title && <h1 className={styles.title}>{title}</h1>}
      <div className={styles.grid}>
        {visitas.map((v) => (
          <article key={v.id} className={styles.card}>
            <p className={styles.date}>{new Date(v.fecha_visita).toLocaleDateString('es-CO')}</p>
            <h2 className={styles.name}>{v.nombre} {v.apellido ?? ''}</h2>
            {v.interes && <p className={styles.interest}>Interés: {v.interes}</p>}
            {v.prioridad && <p className={styles.priority}>Prioridad: {v.prioridad}</p>}
            {v.comercial_nombre && (
              <p className={styles.comercial}>Comercial: {v.comercial_nombre}</p>
            )}
          </article>
        ))}
        {visitas.length === 0 && (
          <p className={styles.empty}>No hay visitas programadas para este período.</p>
        )}
      </div>
    </section>
  );
};
