export default function StepModalidad({dataIdioma,selectedModalidad,onSelectModalidad}) {
  if (!dataIdioma) return null;
  return <section className="dv27-screen">
    <div className="dv27-banner"><p>{dataIdioma.nombre.toUpperCase()} · MODALIDAD</p><h2>Elige tu ritmo de estudio</h2></div>
    <div className="dv27-plans">{Object.entries(dataIdioma.modalidades).map(([key,mod])=>{
      const sel=selectedModalidad?.key===key;
      return <button key={key} type="button" aria-pressed={sel} className={`dv27-plan ${sel?'dv27-selected':''}`} onClick={()=>onSelectModalidad(key,mod)}><span className="dv27-plan-head"><span className="dv27-plan-name">{mod.nombre}<small>Cada nivel: {String(mod.duracion ?? '').replace(/\s+por\s+(?:el\s+)?primer\s+nivel\s*$/i, '').trim()}</small></span><span className="dv27-radio" aria-hidden="true">{sel?'✓':''}</span></span></button>;
    })}</div>
  </section>;
}
