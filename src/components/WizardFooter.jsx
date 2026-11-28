export default function WizardFooter({step,onPrev,onNext,isNextDisabled}) {
  return <footer className="dv27-footer">
    <button type="button" onClick={onPrev} disabled={step===0}>‹ Volver</button>
    {step<4 && <button type="button" className="dv27-primary" onClick={onNext} disabled={isNextDisabled}>Continuar ›</button>}
  </footer>;
}
