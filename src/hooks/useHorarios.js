import { useState, useEffect } from 'react';
import Papa from 'papaparse';

const csvUrlBase = import.meta.env.VITE_CSV_URL;

let csvUrlValida = false;
if (csvUrlBase) {
  try {
    new URL(csvUrlBase);
    csvUrlValida = true;
  } catch {
    csvUrlValida = false;
  }
}

export const useHorarios = () => {
  const [horarios, setHorarios] = useState([]);
  const [cargando, setCargando] = useState(Boolean(csvUrlBase) && csvUrlValida);
  const [error, setError] = useState(!csvUrlBase
    ? 'Falta configurar VITE_CSV_URL.'
    : csvUrlValida
      ? null
      : 'URL de horarios inválida.');
  useEffect(() => {
    if (!csvUrlValida) return;
    let vigente = true;
    const url = new URL(csvUrlBase);
    url.searchParams.set('t', String(Date.now()));
    Papa.parse(url.toString(), {
      download: true, header: true, skipEmptyLines: 'greedy',
      transformHeader: h => h.replace(/^\uFEFF/, '').trim(),
      complete: resultado => {
        if (!vigente) return;
        const campos = resultado.meta.fields || [];
        if (!campos.includes('Idioma') || !campos.includes('Modalidad') || !['Días y Horas', 'Horario', 'horario', 'Texto'].some(h => campos.includes(h))) {
          console.warn('Horarios: encabezados recibidos:', campos);
          setError('Las columnas del CSV de horarios no coinciden con las esperadas.');
        } else {
          setHorarios(resultado.data.filter(fila => fila.Idioma));
          setError(null);
        }
        setCargando(false);
      },
      error: err => {
        if (!vigente) return;
        console.warn('Error al consultar horarios:', err);
        setError('No se pudieron cargar los horarios.');
        setCargando(false);
      }
    });
    return () => { vigente = false; };
  }, []);
  return { horarios, cargando, error };
};
