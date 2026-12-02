import { tituloBeneficio } from './motorCampanas.js';
const texto = valor => String(valor ?? '').trim();

// El mensaje no incluye inversión total ni ahorro acumulado.
export function crearMensajeWhatsApp(c, idioma, modalidad, formato, horario) {
  if (!texto(horario)) return '';
  return crearMensajeContacto(c, idioma, modalidad, formato, horario, '');
}

export function crearMensajeAsesor(c, idioma, modalidad, formato, motivo) {
  return crearMensajeContacto(c, idioma, modalidad, formato, '', texto(motivo) || 'Quisiera consultar otras opciones de inscripción.');
}

function crearMensajeContacto(c, idioma, modalidad, formato, horario, motivo) {
  if (!c || !idioma || !modalidad || !texto(formato)) return '';
  const beneficio = [...new Set([tituloBeneficio(c.etiquetaPromo, c.campana?.descuentoMatricula), c.campana?.motivo || c.motivoDescuento].filter(Boolean))].join(' - ');
  return [
    motivo ? '¡Hola! Estoy interesado en estudiar en Da Vinci Educativo:' : '¡Hola! Quiero cotizar mi inscripción en Da Vinci Educativo:', '',
    `*IDIOMA:* ${idioma.nombre}`,
    `*MODALIDAD:* ${modalidad.nombre}`,
    `*FORMATO:* ${formato}`,
    `*PLAN:* ${c.nombrePlan}`,
    ...(c.esMision ? [`*BECA MISIÓN:* ${c.nivelMeta} · Ruta completa`] : []),
    `*DURACIÓN:* ${c.esMision ? `${c.meses} meses (ruta completa)` : modalidad.duracion}`,
    `*HORARIO:* ${motivo ? 'Por confirmar con un asesor' : horario}`, '', '*DETALLE DE PAGO:*',
    ...(c.campana ? [`*CAMPAÑA:* ${c.campana.nombre}`] : []),
    ...((c.esPromo || c.campana) && beneficio ? [`*BENEFICIO:* ${beneficio}`] : []),
    `- Derechos académicos (pago único): Bs. ${c.derechosAcademicos}`,
    ...(c.campana?.descuentoMatricula ? [`  Tarifa habitual de derechos académicos: Bs. ${c.campana.matriculaHabitual}`] : []),
    `- ${c.esMision ? 'Pago de la ruta completa' : c.esPagoCompleto ? 'Pago del nivel completo' : 'Primera mensualidad'}: Bs. ${c.precioFinal}`,
    ...(c.cuotasRestantes > 0 ? [`- Siguientes ${c.cuotasRestantes} mensualidades: Bs. ${c.precioFinal} / mes`] : []),
    '', `*${c.esMision ? "PAGO ÚNICO AL INSCRIBIRTE" : "TOTAL PARA COMENZAR"}:* Bs. ${c.pagoInicial}`,
    ...(c.esPagoCompleto ? [`Incluye los ${c.meses} meses de formación.`] : []),
    ...(motivo ? ['', motivo] : [])
  ].join('\n');
}

