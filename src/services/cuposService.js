import Papa from 'papaparse';
export async function fetchCupos(signal) {
  const base = import.meta.env.VITE_CUPOS_CSV_URL;
  if (!base) throw new Error('Falta VITE_CUPOS_CSV_URL.');
  const url = new URL(base);
  url.searchParams.set('t', String(Date.now()));
  const respuesta = await fetch(url, { cache: 'no-store', signal });
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al consultar cupos.`);
  const resultado = Papa.parse(await respuesta.text(), { header: true, skipEmptyLines: 'greedy', transformHeader: h => h.replace(/^\uFEFF/, '').trim() });
  const campos = ['ID','Idioma','Modalidad','Grupo','Días y Horas','Estado','Capacidad Máxima','Cupos Ocupados','Formato','Gestión'];
  if (campos.some(c => !resultado.meta.fields?.includes(c)) || resultado.errors.length) throw new Error('CSV de cupos inválido.');
  return resultado.data.filter(f => f.ID && f.Idioma);
}
export function crearUrlWidget(idioma, modalidad, formato) {
  try {
    const url = new URL(import.meta.env.VITE_CUPOS_WIDGET_URL);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    for (const [k,v] of Object.entries({ idioma, plan: modalidad, formato, gestion: '2027' })) url.searchParams.set(k,v);
    return url.href;
  } catch { return ''; }
}
