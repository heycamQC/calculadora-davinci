const pasos = ['Idioma', 'Modalidad', 'Formato', 'Pago', 'Resumen'];
export default function WizardHeader({step = 0}) {
  return <header className="dv27-header">
    <p className="dv27-eyebrow">DA VINCI EDUCATIVO · IDIOMAS 2027</p>
    <h1>Calculadora de precio</h1>
    <p>Conoce el precio de tu programa de idiomas.</p>
    <div className="dv27-progress" aria-label={`Paso ${step+1} de 5: ${pasos[step]}`}>
      {pasos.map((p,i)=><span key={p} className={i<=step?'done':''} />)}
    </div>
    <p className="dv27-stepcount">Paso {step+1} de 5 · {pasos[step]}</p>
  </header>;
}
