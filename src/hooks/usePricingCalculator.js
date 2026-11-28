// src/hooks/usePricingCalculator.js
import { useState, useEffect } from 'react';
import { fetchPricingData } from '../services/sheetsService';

export function usePricingCalculator() {
  const [pricingData, setPricingData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState({
    idioma: '',
    modalidad: '',
    formato: '',
    plan: null,
    horario: '',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchPricingData();
        setPricingData(data);
        setIsLoading(false);
      } catch (err) {
        console.error("Error crítico al cargar Google Sheets:", err);
        setError("No pudimos cargar los precios. Por favor, verifica tu conexión o intenta más tarde.");
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const handleSelectIdioma = (idioma) => {
    const nombreIdioma = typeof idioma === 'object' ? idioma.nombre : idioma;
    setSelections({
      idioma: nombreIdioma,
      modalidad: null,
      formato: null,
      plan: null,
      horario: '',
    });
    setTimeout(() => {
      setStep(1);
    }, 250);
  };

  const handleSelectModalidad = (modKey, modValue) => {
    setSelections((prev) => ({
      ...prev,
      modalidad: { key: modKey, ...modValue },
      formato: null,
      plan: null,
      horario: '',
    }));
    setTimeout(() => {
      setStep(2);
    }, 250);
  };

  const handleSelectFormato = (formato) => {
    setSelections((prev) => ({
      ...prev,
      formato: formato,
      plan: null,
      horario: '',
    }));
    setTimeout(() => {
      setStep(3);
    }, 250);
  };

  const handleSelectPlan = (plan) => {
    setSelections((prev) => ({
      ...prev,
      plan: plan,
      horario: '',
    }));
    setTimeout(() => {
      setStep(4);
    }, 250);
  };

  const handleSelectHorario = (horario) => {
    setSelections((prev) => ({ ...prev, horario }));
  };

  const handleNext = () => {
    if (step < 4) setStep((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (step > 0) {

      setSelections((prev) => {
        const reset = { ...prev };
        if (step === 1) reset.idioma = '';
        if (step === 2) reset.modalidad = null;
        if (step === 3) reset.formato = null;
        if (step === 4) reset.plan = null;
        reset.horario = '';
        return reset;
      });
      setStep((prev) => prev - 1);
    }
  };

  const isNextDisabled = () => {
    if (step === 0 && !selections.idioma) return true;
    if (step === 1 && !selections.modalidad) return true;
    if (step === 2 && !selections.formato) return true;
    if (step === 3 && !selections.plan) return true;
    if (step === 4) return true;
    return false;
  };

  const dataIdioma = selections.idioma ? pricingData?.[selections.idioma] : null;
  const modalKey = selections.modalidad?.key || selections.modalidad;
  const dataModalidad = dataIdioma?.modalidades?.[modalKey];
  const calcularCotizacion = (plan) => {
    if (!plan || !dataIdioma || !dataModalidad || !['mensual', 'anticipado'].includes(plan.id)) return null;
    const esPromo = plan.enPromocion === true;
    const esAnticipado = plan.id === 'anticipado';
    const esPagoCompleto = esAnticipado;
    const meses = parseInt(dataModalidad?.duracion, 10);
    const periodo = {3: 'trimestre', 4: 'cuatrimestre', 6: 'semestre'}[meses] || 'nivel';
    const nombrePlan = esAnticipado
      ? ({3: 'Pago trimestral', 4: 'Pago cuatrimestral', 6: 'Pago semestral'}[meses] || (meses > 0 ? `Pago anticipado de ${meses} meses` : 'Pago anticipado'))
      : 'Plan mensual';
    const derechosAcademicos = Number(dataIdioma.matricula) || 0;
    const precioRegular = Number(plan.cuotaMontoRegular) || 0;
    const precioFinal = esPromo ? Number(plan.cuotaMontoPromo) : precioRegular;
    const totalCuotas = esPagoCompleto ? 1 : Number(plan.cuotasCantidad) || 1;
    const cuotasRestantes = totalCuotas - 1;
    const pagoInicial = derechosAcademicos + precioFinal;
    return { esPromo, esAnticipado, esPagoCompleto, meses, periodo, nombrePlan, derechosAcademicos,
      precioRegular, precioFinal, totalCuotas, cuotasRestantes, pagoInicial,
      etiquetaPromo: plan.etiquetaPromo || '', motivoDescuento: plan.motivoDescuento || '' };
  };

  const cotizacion = calcularCotizacion(selections.plan);
  const isWhatsAppReady = Boolean(
      cotizacion &&
      Number.isFinite(cotizacion.pagoInicial) &&
      dataIdioma &&
      dataModalidad &&
      selections.formato &&
      selections.horario?.trim()
    );

  const enviarWhatsApp = () => {
    if (!isWhatsAppReady) return;
    const telefono = "59169782201";
    const c = cotizacion;
    const lineas = [
      '¡Hola! Quiero cotizar mi inscripción en Da Vinci Educativo:',
      '',
      `*IDIOMA:* ${dataIdioma.nombre}`,
      `*MODALIDAD:* ${dataModalidad.nombre}`,
      `*FORMATO:* ${selections.formato}`,
      `*PLAN:* ${c.nombrePlan}`,
      `*DURACIÓN:* ${dataModalidad.duracion}`,
      `*HORARIO:* ${selections.horario || 'Por coordinar con un asesor'}`,
      '', '*DESGLOSE DE INVERSIÓN:*',
      ...(c.esPromo ? [`*BENEFICIO:* ${c.etiquetaPromo} - ${c.motivoDescuento}`] : []),
      `- Derechos académicos (pago único): Bs. ${c.derechosAcademicos}`,
      `- ${c.esPagoCompleto ? 'Pago del nivel completo' : 'Primera mensualidad'}: Bs. ${c.precioFinal}`,
      ...(c.cuotasRestantes > 0 ? [`- Siguientes ${c.cuotasRestantes} mensualidades: Bs. ${c.precioFinal} / mes`] : []),
      '', `*TOTAL PARA COMENZAR:* Bs. ${c.pagoInicial}`,
      ...(c.esPagoCompleto && c.meses > 0 ? [`Incluye los ${c.meses} meses de formación.`] : [])
    ];
    window.open(`https://wa.me/${telefono}?text=${encodeURIComponent(lineas.join('\n'))}`, '_blank');
  };

  return {
    pricingData,
    isLoading,
    error,
    step,
    selections,
    dataIdioma,
    dataModalidad,
    calcularCotizacion,
    cotizacion,
    isWhatsAppReady,
    handleSelectIdioma,
    handleSelectModalidad,
    handleSelectFormato,
    handleSelectPlan,
    handleSelectHorario,
    handleNext,
    handlePrev,
    isNextDisabled,
    enviarWhatsApp,
  };
}