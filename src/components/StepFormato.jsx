export default function StepFormato({dataIdioma,dataModalidad,selectedFormato,onSelectFormato}) {
  if (!dataModalidad) return null;
  return <section className="dv27-screen">
    <div className="dv27-banner"><p>{dataIdioma.nombre.toUpperCase()} · {dataModalidad.nombre}</p><h2>¿Cómo prefieres asistir?</h2></div>
    <div className="dv27-plans">{dataModalidad.formatos.map(f=>{
      const sel=selectedFormato===f;
      return <button key={f} type="button" aria-pressed={sel} className={`dv27-plan ${sel?'dv27-selected':''}`} onClick={()=>onSelectFormato(f)}><span className="dv27-plan-head"><span className="dv27-plan-name">{f}<small>{f.toLowerCase()==='virtual'?'Sesiones sincrónicas en vivo por Zoom.':'Sesiones en nuestras instalaciones o alternadas con sesiones virtuales.'}</small></span><span className="dv27-radio" aria-hidden="true">{sel?'✓':''}</span></span></button>;
    })}</div>
  </section>;
}
