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
      const capacidad = leerCapacidad(f);
      return { horario, grupo, libres: capacidad?.disponibles ?? null,
        maximo: capacidad?.maximo ?? null,
        valor: grupo ? `Grupo ${grupo} · ${horario}` : horario };
    }).filter(h => h.horario);
}
export function horarioDisponible(lista, valor) {
  const coincidencias = lista.filter(h => h.valor === valor);
  return coincidencias.length === 1 && coincidencias[0].libres > 0;
}

// Indicador comercial: cantidades exactas solo cuando corresponde.
export function indicadorCupos({ libres, maximo }) {
  if (!Number.isSafeInteger(libres) || !Number.isSafeInteger(maximo)
      || maximo <= 0 || libres < 0 || libres > maximo)
    return { texto: 'Disponibilidad por confirmar', estado: 'desconocido' };
  if (libres === 0) return { texto: 'Grupo completo', estado: 'completo' };
  if (libres === 1) return { texto: '¡Último cupo!', estado: 'ultimos' };
  if (libres === 2) return { texto: '¡Últimos 2 cupos!', estado: 'ultimos' };
  const ocupacion = (maximo - libres) / maximo;
  return { texto: ocupacion >= 0.65 ? `Quedan ${libres} cupos` : 'Cupos disponibles', estado: 'disponible' };
}
