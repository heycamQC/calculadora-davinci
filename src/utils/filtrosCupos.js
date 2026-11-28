// Criterios compartidos con el widget de cupos 2027.
export const normalizar = valor => String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const clave = valor => normalizar(valor).replace(/[\s_\-/]+/g, '');
export function leerCapacidad(fila) {
  const entero = valor => /^\d+$/.test(String(valor ?? '').trim())
    ? Number(valor) : NaN;
  const maximo = entero(fila['Capacidad Máxima']);
  const ocupados = entero(fila['Cupos Ocupados']);
  if (!Number.isSafeInteger(maximo) || !Number.isSafeInteger(ocupados)
      || maximo <= 0 || ocupados > maximo) return null;
  return { maximo, ocupados, disponibles: maximo - ocupados };
}

export function listarHorarios(filas, idioma, modalidad, formato, gestion = '2027') {
  if (!idioma || !modalidad || !formato) return [];
  return filas.filter(f => normalizar(f.Idioma) === normalizar(idioma)
    && normalizar(f.Estado) === 'activo' && clave(f.Modalidad) === clave(modalidad)
    && clave(f.Formato) === clave(formato) && normalizar(f['Gestión']) === gestion)
    .map(f => {
      const horario = String(f['Días y Horas'] ?? '').trim();
      const grupo = String(f.Grupo ?? '').trim();
      return { horario, grupo, libres: leerCapacidad(f)?.disponibles ?? null,
        valor: grupo ? `Grupo ${grupo} · ${horario}` : horario };
    }).filter(h => h.horario);
}
export function horarioDisponible(lista, valor) {
  const coincidencias = lista.filter(h => h.valor === valor);
  return coincidencias.length === 1 && coincidencias[0].libres > 0;
}
