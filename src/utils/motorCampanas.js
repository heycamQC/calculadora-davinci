// Motor puro: no lee Google Sheets, no modifica las tarifas originales.
const normalizar = v => String(v ?? '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const formatoClave = v => normalizar(v).replace(/\s*\/\s*/g, ' / ');
const modalidadClave = v => normalizar(v).replace(/[-_\s]/g, '');
const dinero = n => Number.isFinite(n) && n >= 0 && Number.isSafeInteger(Math.round(n * 100));
const texto = v => String(v ?? '').trim();
const redondear = n => Math.round(n * 100) / 100;

export function fechaBolivia(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ahora);
  const obtener = tipo => partes.find(p => p.type === tipo).value;
  return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;
}

export function porcentajeEtiqueta(etiqueta) {
  const m = /^[-−]?\s*(\d+(?:[.,]\d{1,2})?)\s*%$/.exec(texto(etiqueta));
  return m ? Number(m[1].replace(',', '.')) : null;
}
// El texto comercial se presenta literalmente; un porcentaje sigue validándose.
export function tituloBeneficio(etiqueta, descuentoMatricula = false) {
  const valor = texto(etiqueta);
  if (!valor) return '';
  return porcentajeEtiqueta(valor) === null ? valor : `${valor.replace(/^[-−]\s*/, '')} de descuento${descuentoMatricula ? ' en el curso' : ''}`;
}
function coincide(c, contexto) {
  return [['idiomaId', 'idiomaId'], ['modalidadId', 'modalidadId'], ['formato', 'formato'], ['planId', 'planId']]
    .every(([campo, clave]) => c[campo] === 'todos' || c[campo] === contexto[clave]);
}
const especificidad = c => ['idiomaId','modalidadId','formato','planId'].filter(k => c[k] !== 'todos').length;

function aplicar(c, plan, idioma) {
  const regular = plan.cuotaMontoRegular;
  const habitual = plan.enPromocion ? plan.cuotaMontoPromo : regular;
  const precio = c.precioPromocional ?? habitual;
  const matricula = c.matriculaPromocional ?? idioma.matricula;
  if (!dinero(regular) || regular <= 0 || !dinero(habitual) || habitual > regular ||
      !dinero(idioma.matricula) || !dinero(precio) || precio > regular ||
      !dinero(matricula) || matricula > idioma.matricula) throw new Error('Importes fuera de los límites de la tarifa regular');
  const descuento = (1 - precio / regular) * 100;
  const etiquetaExplicita = texto(c.etiquetaPromo);
  let etiqueta = etiquetaExplicita || (c.precioPromocional == null || precio === habitual ? texto(plan.etiquetaPromo) : '');
  if (etiquetaExplicita) {
    const porcentaje = porcentajeEtiqueta(etiquetaExplicita);
    // Tolerancia para redondeos comerciales existentes (ej. 29,74% anunciado como 30%).
    if (porcentaje !== null) {
      if (porcentaje > 100 || Math.abs(porcentaje - descuento) > 0.5 || (precio === regular && porcentaje > 0)) throw new Error('Etiqueta incompatible con el precio del curso');
    } else if (/%|por\s+ciento/i.test(etiquetaExplicita) || /^[-+−]?\s*\d+(?:[.,]\d+)?$/.test(etiquetaExplicita)) {
      throw new Error('Etiqueta porcentual inválida');
    }
  }
  if (precio < regular && !etiqueta) etiqueta = `-${redondear(descuento)}%`;
  if (precio === regular && (!etiquetaExplicita || porcentajeEtiqueta(etiquetaExplicita) !== null)) etiqueta = '';
  const motivo = texto(c.motivoDescuento) || (c.precioPromocional != null && precio !== habitual ? `Promoción especial de ${c.nombre}` : texto(plan.motivoDescuento)) || `Promoción especial de ${c.nombre}`;
  return {
    plan: { ...plan, enPromocion: precio < regular, cuotaMontoPromo: precio < regular ? precio : 0,
      etiquetaPromo: etiqueta, motivoDescuento: motivo },
    idioma: { ...idioma, matricula },
    campana: { id: c.id, nombre: c.nombre, desde: c.desde, hasta: c.hasta, motivo,
      precioCurso: precio, precioCursoHabitual: habitual, matriculaHabitual: idioma.matricula,
      matriculaEfectiva: matricula, descuentoMatricula: matricula < idioma.matricula }
  };
}

// plan debe ser el objeto original incluido en modalidad.planes.
// La integración posterior conservará esa referencia para planDisponible().
export function resolverCampana({ campanas = [], plan, idioma, modalidad, modalidadId, formato, ahora = new Date(), advertir = console.warn } = {}) {
  const base = { plan, idioma, campana: null };
  const claveFormato = formatoClave(formato);
  if (!plan || !idioma || !modalidad || !modalidad.planes?.includes(plan) ||
      !claveFormato || !texto(plan.formatosAplica).split(',').some(f => formatoClave(f) === claveFormato)) return base;
  const contexto = { idiomaId: normalizar(idioma.id), modalidadId: modalidadClave(modalidadId ?? modalidad.key ?? modalidad.nombre), formato: claveFormato, planId: normalizar(plan.id) };
  const hoy = fechaBolivia(ahora);
  const candidatas = [];
  for (const c of campanas) {
    // campanasService entrega únicamente filas activadas y normalizadas.
    if (!c || hoy < c.desde || hoy > c.hasta || !coincide(c, contexto)) continue;
    try { candidatas.push({ c, resultado: aplicar(c, plan, idioma), especificidad: especificidad(c) }); }
    catch (error) { advertir(`[Campañas] ${c.id} omitida: ${error.message}`); }
  }
  candidatas.sort((a,b) => b.c.prioridad - a.c.prioridad || b.especificidad - a.especificidad || a.c.id.localeCompare(b.c.id));
  if (!candidatas.length) return base;
  const primera = candidatas[0];
  const empatadas = candidatas.filter(x => x.c.prioridad === primera.c.prioridad && x.especificidad === primera.especificidad);
  const firma = x => JSON.stringify([x.resultado.plan.cuotaMontoPromo, x.resultado.plan.enPromocion, x.resultado.plan.etiquetaPromo, x.resultado.campana.motivo, x.resultado.idioma.matricula, x.c.nombre, x.c.hasta]);
  if (empatadas.some(x => firma(x) !== firma(primera))) {
    advertir('[Campañas] Empate contradictorio; se conserva la tarifa habitual.', empatadas.map(x => x.c.id));
    return base;
  }
  return primera.resultado;
}
