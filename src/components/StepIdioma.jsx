import { temaIdioma, normalizar } from './temaIdioma';

export default function StepIdioma({ data, selectedIdioma, onSelectIdioma }) {
  if (!data) return null;
  return <section className="dv27-screen">
    <div className="dv27-banner"><p>ELIGE TU PROGRAMA</p><h2>¿Qué idioma quieres estudiar?</h2></div>
    <div className="dv27-language-grid">
      {Object.entries(data).map(([key, idioma]) => {
        const seleccionado = selectedIdioma === idioma.nombre;
        const id = normalizar(idioma.id || key);
        return <button key={key} type="button" className="dv27-language dv27-language-image"
          style={temaIdioma(idioma)} aria-label={idioma.nombre} aria-pressed={seleccionado}
          onClick={() => onSelectIdioma(idioma.nombre)}>
          <img src={`/images/${id}.jpeg`} alt={idioma.nombre} />
          {seleccionado && <span className="dv27-language-check" aria-hidden="true">✓</span>}
        </button>;
      })}
    </div>
  </section>;
}
