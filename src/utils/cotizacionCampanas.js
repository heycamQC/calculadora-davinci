import { resolverCampana } from './motorCampanas.js';
const texto = valor => String(valor ?? '').trim();
const normalizar = valor => texto(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Solo se admiten planes publicados para la modalidad y el formato elegidos.
export function planDisponible(plan, modalidad, formato) {
  return Boolean(plan && modalidad && texto(formato) &&
    ['mensual', 'anticipado', 'beca_mision'].includes(plan.id) &&
    modalidad.planes.includes(plan) &&
    texto(plan.formatosAplica).split(',').some(f => normalizar(f) === normalizar(formato)));
}

// Cálculo puro: los importes provienen exclusivamente de Google Sheets.
export function crearCotizacion(plan, idioma, modalidad, formato, opciones = {}) {
  if (!idioma || !planDisponible(plan, modalidad, formato)) return null;
  const efectiva = resolverCampana({ ...opciones, plan, idioma, modalidad, formato });
  const campana = efectiva.campana;
  plan = efectiva.plan;
  idioma = efectiva.idioma;
  const esMision = plan.id === 'beca_mision';
  const meses = esMision ? plan.duracionPlanMeses : Number.parseInt(modalidad.duracion, 10);
  const nivelMeta = esMision ? plan.nivelMeta : '';
  if (esMision && !['A2', 'B1', 'B2'].includes(nivelMeta)) return null;
  const esPromo = plan.enPromocion === true;
  const esAnticipado = plan.id === 'anticipado';
  const esPagoCompleto = esAnticipado || esMision;
  const derechosAcademicos = idioma.matricula;
  const precioRegular = plan.cuotaMontoRegular;
  const precioFinal = esPromo ? plan.cuotaMontoPromo : precioRegular;
  const totalCuotas = plan.cuotasCantidad;
  if (!Number.isInteger(meses) || meses < 1 ||
      ![derechosAcademicos, precioRegular, precioFinal].every(Number.isFinite) ||
      derechosAcademicos < 0 || precioRegular <= 0 || (precioFinal < 0 || (precioFinal === 0 && !campana)) ||
      precioFinal > precioRegular || totalCuotas !== (esPagoCompleto ? 1 : meses)) return null;
  const periodo = { 3: 'trimestre', 4: 'cuatrimestre', 6: 'semestre' }[meses] || 'nivel';
  // Conservar los nombres comerciales acordados en el rediseño.
  const nombrePlan = esMision ? 'Plan al contado' : esAnticipado
    ? ({ 3: 'Pago trimestral', 4: 'Pago cuatrimestral', 6: 'Pago semestral' }[meses] || `Pago anticipado de ${meses} meses`)
    : 'Plan mensual';
  const pagoInicial = Math.round((derechosAcademicos + precioFinal) * 100) / 100;
  if (!Number.isFinite(pagoInicial)) return null;
  return { campana, esPromo, esAnticipado, esPagoCompleto, esMision, nivelMeta, meses, periodo, nombrePlan,
    derechosAcademicos, precioRegular, precioFinal, totalCuotas,
    cuotasRestantes: totalCuotas - 1, pagoInicial,
    etiquetaPromo: plan.etiquetaPromo || '', motivoDescuento: plan.motivoDescuento || '' };
}

