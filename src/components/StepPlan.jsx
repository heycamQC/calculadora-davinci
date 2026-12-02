import './Davinci2027.css';
import { tituloBeneficio } from '../utils/motorCampanas';

export default function StepPlan({ dataIdioma, dataModalidad, selectedFormato,
  selectedPlan, onSelectPlan, calcularCotizacion }) {
  if (!dataIdioma || !dataModalidad) return null;
  const formato = String(selectedFormato || '').trim().toLowerCase();
  const planes = dataModalidad.planes.filter(p =>
    ['mensual', 'anticipado', 'beca_mision'].includes(p.id) && formato &&
    (p.formatosAplica || '').split(',').some(f => f.trim().toLowerCase() === formato));
  return (
    <section className="dv27-screen dv27-step">
      <div className="dv27-banner">
        <p>{dataIdioma.nombre.toUpperCase()} · PLAN DE PAGO</p><h2>¿Cómo prefieres pagar?</h2>
      </div>
      <div className="dv27-plans">
        {planes.map(plan => {
          const c = calcularCotizacion(plan);
          if (!c) return null;
          const seleccionado = selectedPlan?.id === plan.id && selectedPlan?.nombre === plan.nombre;
          const mision = c.esMision;
          const completo = c.esPagoCompleto;
          const meses = c.meses;
          const duracion = Number.isFinite(meses) ? ` durante ${meses} meses` : ' durante el primer nivel';
          const nombre = c.nombrePlan || (completo ? 'Pago anticipado' : 'Plan mensual');
          return (
            <button key={plan.id} type="button" aria-pressed={seleccionado}
              className={`dv27-plan ${seleccionado ? 'dv27-selected' : ''}`} onClick={() => onSelectPlan(plan)}>
              <span className="dv27-plan-head">
                <span className="dv27-icon" aria-hidden="true">{mision ? '▣' : completo ? '▤' : '▦'}</span>
                <span className="dv27-plan-name">{nombre}<small>{mision ? `Beca Misión ${c.nivelMeta} · Ruta completa` : completo ? 'Pago anticipado' : 'Pagos mes a mes'}</small></span>
                <span className="dv27-radio" aria-hidden="true">{seleccionado ? '✓' : ''}</span>
              </span>
              <span className="dv27-description">{mision ? `Un solo pago por toda tu ruta formativa de ${meses} meses.` : completo ? (Number.isFinite(meses) ? `Un solo pago por los ${meses} meses del primer nivel.` : 'Un solo pago por el primer nivel.') : `Realiza tus pagos mes a mes${duracion}.`}</span>
              {c.esPromo && c.etiquetaPromo && <span className="dv27-benefit"><b>{tituloBeneficio(c.etiquetaPromo, c.campana?.descuentoMatricula)}</b><small>{c.campana?.descuentoMatricula ? 'Beneficio sobre el curso' : c.motivoDescuento || 'Beneficio aplicado'}</small></span>}
              {c.campana?.descuentoMatricula && <span className="dv27-benefit"><b>{!c.esPromo && c.etiquetaPromo ? tituloBeneficio(c.etiquetaPromo) : 'Beneficio en derechos académicos'}</b><small>{c.campana.motivo}</small></span>}
              {c.campana && !c.esPromo && !c.campana.descuentoMatricula && <span className="dv27-benefit"><b>{tituloBeneficio(c.etiquetaPromo) || c.campana.nombre}</b><small>{c.campana.motivo}</small></span>}
            </button>
          );
        })}
        {!planes.length && <p className="dv27-muted">No hay planes disponibles para este formato.</p>}
        <p className="dv27-info">Consulta los precios y el detalle de tu pago en el siguiente paso.</p>
      </div>
    </section>
  );
}
