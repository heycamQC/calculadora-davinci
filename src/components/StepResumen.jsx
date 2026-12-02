import { useState } from 'react';
import './ResumenCupos2027.css';
import { crearUrlWidget } from '../services/cuposService';
import { clave, horarioDisponible, indicadorCupos } from '../utils/filtrosCupos';

import { normalizar } from './temaIdioma';

const bs = valor => Number(valor).toLocaleString('es-BO');

// Separar las horas sin alterar el valor original enviado a WhatsApp.
const separarHorario = valor => {
  const texto = String(valor ?? '').trim();
  const match = texto.match(/(\d{1,2}:\d{2}\s*(?:[-–—]|a)\s*\d{1,2}:\d{2})/i);
  if (!match) return { horas: texto, dias: '' };
  return {
    horas: match[0].replace(/\s*(?:[-–—]|a)\s*/i, ' – '),
    dias: texto.replace(match[0], '').trim().replace(/[,·–-]+$/, '').trim()
  };
};

export default function StepResumen({ dataIdioma, dataModalidad, selections,
  cotizacion, isWhatsAppReady, cupos, listaHorarios, onSelectHorario, onEnviarWhatsApp, onConsultarAsesor }) {
  const [showCupos, setShowCupos] = useState(false);
  const { cargando, error } = cupos;
  if (!dataIdioma || !dataModalidad || !selections.plan || !cotizacion) return null;
  const c = cotizacion;
  const idiomaKey = dataIdioma.id || normalizar(dataIdioma.nombre);
  const planKey = clave(selections.modalidad?.key || dataModalidad.nombre);
  const cuposUrl = crearUrlWidget(dataIdioma.nombre, planKey, selections.formato);
  const lista = listaHorarios;
  const seleccionValida = !cargando && !error && horarioDisponible(lista, selections.horario);
  const listo = isWhatsAppReady && seleccionValida;
  const hayHorarioDisponible = !cargando && !error && lista.some(h => horarioDisponible(lista, h.valor));
  const contactoPrincipal = !hayHorarioDisponible;
  const enlaceSeguro = valor => {
    try { const u = new URL(String(valor || '').trim()); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
  };
  const especial = ['coreano', 'japones'].includes(normalizar(idiomaKey));
  const informacion = enlaceSeguro(dataIdioma.urlMasInformacion);
  const planes = enlaceSeguro(dataIdioma.urlPlanesPago);
  const concepto = c.esMision ? 'Pago de la ruta completa' : c.esPagoCompleto
    ? (!c.periodo || c.periodo === 'nivel' ? 'Pago del primer nivel' : `Pago del ${c.periodo}`)
    : 'Primera mensualidad';
  return (
    <section className="dv27-screen dv27-step">
      <div className="dv27-banner">
        <p>TU COTIZACIÓN · IDIOMAS 2027</p><h2>{dataIdioma.nombre}</h2>
        <span>{dataModalidad.nombre} · {selections.formato}</span>
      </div>
      <div className="rc27-summary">
        <div className="rc27-summary-heading">
          <h3>{c.nombrePlan || (c.esPagoCompleto ? 'Pago anticipado' : 'Plan mensual')}</h3>
          <p>{c.esMision ? `Beca Misión ${c.nivelMeta} · Ruta completa · ${c.meses} meses` : c.meses > 0 ? `Primer nivel · ${c.meses} meses` : dataModalidad.duracion}</p>
        </div>
        <div className="rc27-total">
          <span>{c.esMision ? 'Pago único al inscribirte' : 'Total para comenzar'}</span>
          <strong>Bs. {bs(c.pagoInicial)}</strong>
          <small>{c.esMision ? 'Incluye derechos académicos' : 'Tu pago inicial · incluye derechos académicos'}</small>
        </div>
        <div className="rc27-detail">
          <h4>Detalle de tu pago</h4>
          <div className="rc27-row">
            <span>Derechos académicos<small>Pago único</small></span>
            <b>Bs. {bs(c.derechosAcademicos)}</b>
          </div>
          <div className="rc27-row">
            <span>{concepto}{c.esPromo && <small>Tarifa regular: <s>Bs. {bs(c.precioRegular)}{!c.esPagoCompleto && '/mes'}</s></small>}</span>
            <span className="rc27-course-amount"><b>Bs. {bs(c.precioFinal)}</b>
              {c.esPromo && c.etiquetaPromo && <small className="rc27-inline-discount">{c.etiquetaPromo}</small>}
            </span>
          </div>
          {c.esPromo && c.etiquetaPromo && <p className="rc27-benefit-line">{c.motivoDescuento}</p>}
        </div>
        {(c.esPagoCompleto || c.cuotasRestantes > 0) && <p className="rc27-next">
          {c.esPagoCompleto ? (c.meses > 0 ? `Incluye los ${c.meses} meses de formación.` : 'Pago completo del primer nivel.') : `Después, ${c.cuotasRestantes} ${c.cuotasRestantes === 1 ? 'pago mensual' : 'pagos mensuales'} de Bs. ${bs(c.precioFinal)}.`}
        </p>}
        <div className="rc27-schedule-panel">
          <div className="rc27-schedule">
            <h3 className="rc27-options-title">Selecciona tu horario</h3>
            {cargando ? <p role="status">Cargando horarios…</p> : error ? <p role="status">No se pudieron cargar los horarios. Intenta nuevamente.</p> : lista.length ? (
              <>
                <div className="rc27-horarios-list">
                  {lista.map((h, i) => {
                    const seleccionado = selections.horario === h.valor && h.libres > 0;
                    const { horas, dias } = separarHorario(h.horario);
                    const indicador = indicadorCupos(h);
                    return <button key={`${h.valor}-${i}`} type="button"
                      disabled={!horarioDisponible(lista, h.valor)}
                      aria-pressed={seleccionado}
                      className={`rc27-horario ${seleccionado ? 'rc27-horario-selected' : ''}`}
                      onClick={() => onSelectHorario(h.valor)}>
                      <span className="rc27-horario-text"><b>{horas}</b>
                        {dias && <small>{dias}</small>}
                        <small className={`rc27-disponibilidad rc27-disponibilidad-${indicador.estado}`}>{indicador.texto}</small>
                      </span>
                      <span className="rc27-radio" aria-hidden="true">{seleccionado ? '✓' : ''}</span>
                    </button>;
                  })}
                </div>
              </>
            ) : <p role="status">No hay horarios publicados para esta modalidad y formato.</p>}
            {seleccionValida && <button type="button" className="rc27-clear" onClick={() => onSelectHorario('')}>Quitar selección</button>}
          </div>
          {cuposUrl && <div className="rc27-cupos">
            <button type="button" className="rc27-cupos-button" aria-expanded={showCupos} onClick={() => setShowCupos(v => !v)}>
              <span>Consultar disponibilidad de cupos</span><span aria-hidden="true">{showCupos ? '▲' : '▼'}</span>
            </button>
            {showCupos && <div className="rc27-cupos-frame"><iframe src={cuposUrl} title="Disponibilidad de cupos" loading="lazy" /></div>}
          </div>}
        </div>
        {(informacion || planes) && <div className="rc27-extras">
          <h3>Más oportunidades para ti</h3>
          {informacion && <a className="rc27-extra rc27-pagos" href={informacion} target="_blank" rel="noopener noreferrer"><span className="rc27-extra-icon" aria-hidden="true">ⓘ</span><span className="rc27-extra-copy"><strong>Más información</strong><small>Conoce todos los detalles del curso.</small></span><span aria-hidden="true">↗</span></a>}
          {planes && <a className="rc27-extra rc27-pagos" href={planes} target="_blank" rel="noopener noreferrer"><span className="rc27-extra-icon" aria-hidden="true">▤</span><span className="rc27-extra-copy"><strong>Tu plan de pago</strong><small>{especial ? 'Consulta las facilidades en dos cuotas sin intereses.' : 'Conoce el precio de cada nivel.'}</small></span><span aria-hidden="true">↗</span></a>}
        </div>}
        <button type="button" className="rc27-whatsapp" onClick={contactoPrincipal ? onConsultarAsesor : onEnviarWhatsApp} disabled={!contactoPrincipal && !listo}>{(listo || contactoPrincipal) ? <><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.5L4 20l.9-3.8a8.5 8.5 0 1 1 15.6-4.5Z" /><path d="M9 8c-.5.2-.8.8-.8 1.5 0 2.4 2.8 5.1 5.2 5.4.7.1 1.4-.3 1.7-.9l-2.1-1.3-.9.8c-1.3-.5-2.3-1.5-2.8-2.8l.7-.9L9 8Z" /></svg>{contactoPrincipal ? 'Consultar con un asesor' : 'Enviar cotización por WhatsApp'}</> : 'Selecciona tu horario para continuar'}</button>
        {contactoPrincipal ? <p className="rc27-info">Consulta con un asesor sobre nuevos grupos y otros horarios.</p> : <button type="button" className="rc27-asesor" onClick={onConsultarAsesor}>¿Ningún horario se adapta a ti? Consulta con un asesor.</button>}
      </div>
    </section>
  );
}
