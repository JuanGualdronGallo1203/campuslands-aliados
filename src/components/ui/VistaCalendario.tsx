import React, { useState } from 'react';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, format, isSameMonth, isSameDay, addMonths, subMonths, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import type { VisitaCalendario } from '../../services/calendario.service';
import styles from './VistaCalendario.module.css';

interface Props {
  visitas: VisitaCalendario[];
  title?: string;
  isAdmin?: boolean;
  comerciales?: { id: number; nombre: string; apellido?: string }[];
  onReasignarComercial?: (leadId: number, comercialId: number) => void;
  renderHeaderActions?: () => React.ReactNode;
  
  // New props for month navigation
  currentDate: Date;
  onMonthChange: (date: Date) => void;
}

export const VistaCalendario: React.FC<Props> = ({ 
  visitas, 
  title, 
  isAdmin, 
  comerciales, 
  onReasignarComercial,
  renderHeaderActions,
  currentDate,
  onMonthChange
}) => {
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  // Generar la cuadrícula del mes
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Empezar en lunes
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const handlePrevMonth = () => {
    onMonthChange(subMonths(currentDate, 1));
    setSelectedDay(null);
  };
  
  const handleNextMonth = () => {
    onMonthChange(addMonths(currentDate, 1));
    setSelectedDay(null);
  };

  const handleDayClick = (day: Date) => {
    if (isSameDay(day, selectedDay || new Date(0))) {
      setSelectedDay(null); // Deselect
    } else {
      setSelectedDay(day);
    }
  };

  // Filtrar visitas por día si hay uno seleccionado
  const displayVisitas = selectedDay 
    ? visitas.filter(v => isSameDay(new Date(v.fecha_visita), selectedDay))
    : visitas;

  const getVisitasForDay = (day: Date) => {
    return visitas.filter(v => isSameDay(new Date(v.fecha_visita), day));
  };

  return (
    <section className={styles.container}>
      <div className={styles.header}>
        {title && <h1 className={styles.title}>{title}</h1>}
        {renderHeaderActions && <div className={styles.actions}>{renderHeaderActions()}</div>}
      </div>
      
      <div className={styles.splitView}>
        {/* Panel Izquierdo: Calendario */}
        <div className={styles.calendarPane}>
          <div className={styles.calendarNav}>
            <button className={styles.navButton} onClick={handlePrevMonth}>&larr; Anterior</button>
            <span className={styles.currentMonth}>
              {format(currentDate, 'MMMM yyyy', { locale: es })}
            </span>
            <button className={styles.navButton} onClick={handleNextMonth}>Siguiente &rarr;</button>
          </div>
          
          <div className={styles.weekDays}>
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => (
              <div key={d} className={styles.weekDay}>{d}</div>
            ))}
          </div>
          
          <div className={styles.daysGrid}>
            {calendarDays.map(day => {
              const dayVisitas = getVisitasForDay(day);
              return (
                <div 
                  key={day.toISOString()} 
                  className={`${styles.dayCell} ${!isSameMonth(day, monthStart) ? styles.otherMonth : ''} ${selectedDay && isSameDay(day, selectedDay) ? styles.selected : ''} ${isToday(day) ? styles.today : ''}`}
                  onClick={() => handleDayClick(day)}
                >
                  <span className={styles.dayNumber}>{format(day, 'd')}</span>
                  <div className={styles.indicators}>
                    {dayVisitas.slice(0, 3).map((_, i) => (
                      <div key={i} className={styles.indicatorDot}></div>
                    ))}
                    {dayVisitas.length > 3 && <span style={{fontSize: '8px', color: '#c4b5fd'}}>+{dayVisitas.length - 3}</span>}
                  </div>
                  
                  {/* Tooltip de Previsualización */}
                  {dayVisitas.length > 0 && (
                    <div className={styles.tooltip}>
                      <div className={styles.tooltipTitle}>
                        {format(day, "EEEE d 'de' MMMM", { locale: es })}
                      </div>
                      {dayVisitas.slice(0, 3).map(v => (
                        <div key={v.id} className={styles.tooltipItem}>
                          <div className={styles.indicatorDot} style={{ width: 4, height: 4 }}></div>
                          {v.nombre} {v.apellido ? v.apellido[0] + '.' : ''}
                        </div>
                      ))}
                      {dayVisitas.length > 3 && (
                        <div className={styles.tooltipItem} style={{ color: '#9ca3af', fontStyle: 'italic' }}>
                          ...y {dayVisitas.length - 3} visita(s) más
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel Derecho: Agendas */}
        <div className={styles.agendaPane}>
          <div className={styles.agendaHeader}>
            <h3 className={styles.agendaTitle}>
              {selectedDay 
                ? `Agendas para el ${format(selectedDay, "d 'de' MMMM", { locale: es })}`
                : 'Todas las Agendas del Mes'}
            </h3>
            {selectedDay && (
              <button className={styles.clearFilter} onClick={() => setSelectedDay(null)}>
                Ver todas
              </button>
            )}
          </div>
          
          <div className={styles.agendaScroll}>
            {displayVisitas.map((v) => (
              <article key={v.id} className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.dateContainer}>
                    <span className={styles.dateIcon}>📅</span>
                    <p className={styles.date}>
                      {format(new Date(v.fecha_visita), "EEE dd MMM '·' HH:mm", { locale: es })}
                    </p>
                  </div>
                  <span className={`${styles.badge} ${v.contactado ? styles.contactado : styles.noContactado}`}>
                    {v.contactado ? 'Contactado' : 'No Contactado'}
                  </span>
                </div>
                
                <h2 className={styles.name}>{v.nombre} {v.apellido ?? ''}</h2>
                
                <div className={styles.infoBox}>
                  {v.interes && (
                    <div className={styles.infoRow}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
                      </svg>
                      <span>Interés: {v.interes}</span>
                    </div>
                  )}
                  {v.prioridad && (
                    <div className={styles.infoRow}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                      </svg>
                      <span>Prioridad: {v.prioridad}</span>
                    </div>
                  )}
                  {!isAdmin && v.comercial_nombre && (
                    <div className={styles.infoRow}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
                      </svg>
                      <span>Comercial: {v.comercial_nombre}</span>
                    </div>
                  )}
                </div>
                
                {isAdmin && v.lead_id && comerciales && (
                  <div className={styles.reassignBox}>
                    <label className={styles.label}>Asignar comercial</label>
                    <select 
                      className={styles.select}
                      value={v.comercial_id ?? ''}
                      onChange={(e) => onReasignarComercial?.(v.lead_id!, Number(e.target.value))}
                    >
                      <option value="">Sin asignar</option>
                      {comerciales.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.nombre} {c.apellido ?? ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </article>
            ))}
            {displayVisitas.length === 0 && (
              <p className={styles.empty}>
                {selectedDay 
                  ? 'No hay agendas para este día.' 
                  : 'No hay agendas programadas en este mes.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
