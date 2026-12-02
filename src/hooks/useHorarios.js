import { useEffect, useState } from 'react';
import { fetchCupos } from '../services/cuposService';
const inicial = { horarios: [], cargando: true, error: null };
export function useHorarios(activo) {
  const [estado, setEstado] = useState(inicial);
  const [activoAnterior, setActivoAnterior] = useState(activo);
  // Reiniciar en el mismo render de la transición, antes de mostrar datos viejos.
  if (activo !== activoAnterior) {
    setActivoAnterior(activo);
    setEstado(inicial);
  }
  useEffect(() => {
    if (!activo) return;
    const controller = new AbortController();
    fetchCupos(controller.signal).then(horarios => {
      if (!controller.signal.aborted) setEstado({ horarios, cargando: false, error: null });
    }).catch(error => {
      if (!controller.signal.aborted) setEstado({ horarios: [], cargando: false, error: error.message });
    });
    return () => controller.abort();
  }, [activo]);
  return activo && activo === activoAnterior ? estado : inicial;
}
