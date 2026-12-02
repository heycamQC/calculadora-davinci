// Gestión de selecciones, cotización y contacto comercial.
import { useState, useEffect, useRef } from 'react';
import { useHorarios } from './useHorarios';
import { listarHorarios, horarioDisponible } from '../utils/filtrosCupos';
import { fetchPricingData } from '../services/sheetsService';

const PASO_FINAL = 4;
const INICIAL = { idioma: '', modalidad: null, formato: null, plan: null, horario: '' };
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
export function crearCotizacion(plan, idioma, modalidad, formato) {
  if (!idioma || !planDisponible(plan, modalidad, formato)) return null;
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
      derechosAcademicos < 0 || precioRegular <= 0 || precioFinal <= 0 ||
      precioFinal > precioRegular || totalCuotas !== (esPagoCompleto ? 1 : meses)) return null;
  const periodo = { 3: 'trimestre', 4: 'cuatrimestre', 6: 'semestre' }[meses] || 'nivel';
  // Conservar los nombres comerciales acordados en el rediseño.
  const nombrePlan = esMision ? 'Plan al contado' : esAnticipado
    ? ({ 3: 'Pago trimestral', 4: 'Pago cuatrimestral', 6: 'Pago semestral' }[meses] || `Pago anticipado de ${meses} meses`)
    : 'Plan mensual';
  const pagoInicial = Math.round((derechosAcademicos + precioFinal) * 100) / 100;
  if (!Number.isFinite(pagoInicial)) return null;
  return { esPromo, esAnticipado, esPagoCompleto, esMision, nivelMeta, meses, periodo, nombrePlan,
    derechosAcademicos, precioRegular, precioFinal, totalCuotas,
    cuotasRestantes: totalCuotas - 1, pagoInicial,
    etiquetaPromo: plan.etiquetaPromo || '', motivoDescuento: plan.motivoDescuento || '' };
}

// El mensaje no incluye inversión total ni ahorro acumulado.
export function crearMensajeWhatsApp(c, idioma, modalidad, formato, horario) {
  if (!texto(horario)) return '';
  return crearMensajeContacto(c, idioma, modalidad, formato, horario, '');
}

export function motivoConsulta(cupos, lista) {
  if (cupos.cargando) return 'Quisiera consultar los horarios y su disponibilidad.';
  if (cupos.error) return 'No pude consultar la disponibilidad. ¿Podrían ayudarme?';
  if (!lista.length) return 'No veo horarios publicados para esta opción. ¿Hay próximos grupos?';
  if (lista.every(h => h.libres === 0)) return 'Los grupos publicados están completos. Quisiera consultar nuevas aperturas u otros horarios.';
  if (!lista.some(h => horarioDisponible(lista, h.valor))) return 'La disponibilidad está por confirmar. Quisiera consultar horarios y cupos.';
  return 'Quisiera consultar otros horarios o alternativas de inscripción.';
}

export function crearMensajeAsesor(c, idioma, modalidad, formato, motivo) {
  return crearMensajeContacto(c, idioma, modalidad, formato, '', texto(motivo) || 'Quisiera consultar otras opciones de inscripción.');
}

function crearMensajeContacto(c, idioma, modalidad, formato, horario, motivo) {
  if (!c || !idioma || !modalidad || !texto(formato)) return '';
  const beneficio = [c.etiquetaPromo, c.motivoDescuento].filter(Boolean).join(' - ');
  return [
    motivo ? '¡Hola! Estoy interesado en estudiar en Da Vinci Educativo:' : '¡Hola! Quiero cotizar mi inscripción en Da Vinci Educativo:', '',
    `*IDIOMA:* ${idioma.nombre}`,
    `*MODALIDAD:* ${modalidad.nombre}`,
    `*FORMATO:* ${formato}`,
    `*PLAN:* ${c.nombrePlan}`,
    ...(c.esMision ? [`*BECA MISIÓN:* ${c.nivelMeta} · Ruta completa`] : []),
    `*DURACIÓN:* ${c.esMision ? `${c.meses} meses (ruta completa)` : modalidad.duracion}`,
    `*HORARIO:* ${motivo ? 'Por confirmar con un asesor' : horario}`, '', '*DETALLE DE PAGO:*',
    ...(c.esPromo && beneficio ? [`*BENEFICIO:* ${beneficio}`] : []),
    `- Derechos académicos (pago único): Bs. ${c.derechosAcademicos}`,
    `- ${c.esMision ? 'Pago de la ruta completa' : c.esPagoCompleto ? 'Pago del nivel completo' : 'Primera mensualidad'}: Bs. ${c.precioFinal}`,
    ...(c.cuotasRestantes > 0 ? [`- Siguientes ${c.cuotasRestantes} mensualidades: Bs. ${c.precioFinal} / mes`] : []),
    '', `*${c.esMision ? "PAGO ÚNICO AL INSCRIBIRTE" : "TOTAL PARA COMENZAR"}:* Bs. ${c.pagoInicial}`,
    ...(c.esPagoCompleto ? [`Incluye los ${c.meses} meses de formación.`] : []),
    ...(motivo ? ['', motivo] : [])
  ].join('\n');
}

export function usePricingCalculator() {
  const [pricingData, setPricingData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState({ ...INICIAL });
  const timer = useRef(null);

  // Evitar aplicar respuestas de una carga anterior al desmontar el componente.
  useEffect(() => {
    let vigente = true;
    async function cargar() {
      try {
        const data = await fetchPricingData();
        if (vigente) setPricingData(data);
      } catch (err) {
        if (vigente) {
          console.error('Error al cargar tarifas:', err);
          setError('No pudimos cargar los precios. Por favor, verifica tu conexión o intenta más tarde.');
        }
      } finally {
        if (vigente) setIsLoading(false);
      }
    }
    cargar();
    return () => { vigente = false; clearTimeout(timer.current); };
  }, []);

  const dataIdioma = pricingData?.[selections.idioma] || null;
  const dataModalidad = dataIdioma?.modalidades?.[selections.modalidad?.key] || null;
  const formatoValido = Boolean(dataModalidad?.formatos.includes(selections.formato));
  const calcularCotizacion = plan => crearCotizacion(plan, dataIdioma, dataModalidad, selections.formato);
  const cotizacion = calcularCotizacion(selections.plan);
  const cupos = useHorarios(step === PASO_FINAL);
  const listaHorarios = listarHorarios(cupos.horarios, dataIdioma?.nombre, selections.modalidad?.key, selections.formato);
  const seleccionValida = !cupos.cargando && !cupos.error && horarioDisponible(listaHorarios, selections.horario);

  // Mantener la transición visual de 250 ms, cancelándola si el usuario navega.
  function avanzar(destino) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStep(destino), 250);
  }
  function handleSelectIdioma(idioma) {
    const nombre = typeof idioma === 'object' ? idioma?.nombre : idioma;
    if (step !== 0 || !pricingData?.[nombre]) return;
    setSelections({ ...INICIAL, idioma: nombre });
    avanzar(1);
  }
  function handleSelectModalidad(key) {
    const modalidad = dataIdioma?.modalidades?.[key];
    if (step !== 1 || !modalidad) return;
    setSelections(prev => ({ ...prev, modalidad: { ...modalidad, key }, formato: null, plan: null, horario: '' }));
    avanzar(2);
  }
  function handleSelectFormato(formato) {
    if (step !== 2 || !dataModalidad?.formatos.includes(formato)) return;
    setSelections(prev => ({ ...prev, formato, plan: null, horario: '' }));
    avanzar(3);
  }
  function handleSelectPlan(plan) {
    if (step !== 3 || !calcularCotizacion(plan)) return;
    setSelections(prev => ({ ...prev, plan, horario: '' }));
    avanzar(4);
  }
  function handleSelectHorario(horario) {
    if (step === PASO_FINAL && (!texto(horario) || (!cupos.cargando && !cupos.error && horarioDisponible(listaHorarios, texto(horario))))) setSelections(prev => ({ ...prev, horario: texto(horario) }));
  }
  function isNextDisabled() {
    return ![Boolean(dataIdioma), Boolean(dataModalidad), formatoValido, Boolean(cotizacion), false][step];
  }
  function handleNext() {
    if (step >= PASO_FINAL || isNextDisabled()) return;
    clearTimeout(timer.current);
    setStep(step + 1);
  }
  function handlePrev() {
    if (step <= 0) return;
    clearTimeout(timer.current);
    setSelections(prev => {
      const siguiente = { ...prev, horario: '' };
      if (step <= 4) siguiente.plan = null;
      if (step <= 3) siguiente.formato = null;
      if (step <= 2) siguiente.modalidad = null;
      if (step <= 1) siguiente.idioma = '';
      return siguiente;
    });
    setStep(step - 1);
  }

  // La disponibilidad se valida también en la acción de envío.
  const isWhatsAppReady = Boolean(step === PASO_FINAL && cotizacion && formatoValido && seleccionValida);
  function abrirWhatsApp(mensaje) {
    if (!mensaje) return;
    const telefono = texto(import.meta.env.VITE_WHATSAPP_PHONE) || '59169782201';
    if (!/^\d{7,15}$/.test(telefono)) {
      console.error('Número de WhatsApp inválido.');
      return;
    }
    window.open(`https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener,noreferrer');
  }

  function enviarWhatsApp() {
    if (!isWhatsAppReady) return;
    abrirWhatsApp(crearMensajeWhatsApp(cotizacion, dataIdioma, dataModalidad, selections.formato, selections.horario));
  }
  function consultarAsesor() {
    if (step !== PASO_FINAL || !cotizacion || !formatoValido) return;
    abrirWhatsApp(crearMensajeAsesor(cotizacion, dataIdioma, dataModalidad, selections.formato, motivoConsulta(cupos, listaHorarios)));
  }

  return { pricingData, isLoading, error, step, selections, dataIdioma, dataModalidad,
    calcularCotizacion, cotizacion, isWhatsAppReady, cupos, listaHorarios, handleSelectIdioma, handleSelectModalidad,
    handleSelectFormato, handleSelectPlan, handleSelectHorario, handleNext, handlePrev,
    isNextDisabled, enviarWhatsApp, consultarAsesor };
}
