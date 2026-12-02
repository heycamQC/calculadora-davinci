// src/App.jsx
import { usePricingCalculator } from './hooks/usePricingCalculator';
import WizardHeader from './components/WizardHeader';
import StepIdioma from './components/StepIdioma';
import StepModalidad from './components/StepModalidad';
import StepFormato from './components/StepFormato';
import StepPlan from './components/StepPlan';
import StepResumen from './components/StepResumen';
import WizardFooter from './components/WizardFooter';
import './App.css';
import './components/Davinci2027.css';
import { temaIdioma } from './components/temaIdioma';

function App() {
  const {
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
    cupos,
    listaHorarios,
    handleSelectIdioma,
    handleSelectModalidad,
    handleSelectFormato,
    handleSelectPlan,
    handleSelectHorario,
    handleNext,
    handlePrev,
    isNextDisabled,
    enviarWhatsApp,
    consultarAsesor,
  } = usePricingCalculator();

  if (isLoading) {
    return (
      <div className="app-wrapper">
        <main className="wizard-card" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <h2>Conectando con el Instituto... ⏳</h2>
          <p style={{ color: '#6b7280', marginTop: '10px' }}>Cargando tarifas actualizadas</p>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-wrapper">
        <main className="wizard-card" style={{ justifyContent: 'center', alignItems: 'center', padding: '20px', textAlign: 'center' }}>
          <h2 style={{ color: '#d52b1e' }}>Oops! Hubo un problema</h2>
          <p style={{ color: '#6b7280', marginTop: '10px' }}>{error}</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      <main
        className={`wizard-card dv27-wizard ${step === 0 ? 'dv27-neutral' : ''}`}
        style={temaIdioma(step === 0 ? null : dataIdioma)}
      >
        <WizardHeader step={step} />

        {step === 0 && (
          <StepIdioma 
            data={pricingData}
            selectedIdioma={selections.idioma} 
            onSelectIdioma={handleSelectIdioma} 
          />
        )}

        {step === 1 && (
          <StepModalidad 
            dataIdioma={dataIdioma} 
            selectedModalidad={selections.modalidad} 
            onSelectModalidad={handleSelectModalidad}
          />
        )}

        {step === 2 && (
          <StepFormato 
            dataModalidad={dataModalidad} 
            dataIdioma={dataIdioma} 
            selectedFormato={selections.formato} 
            onSelectFormato={handleSelectFormato}
          />
        )}

        {step === 3 && (
          <StepPlan 
            dataModalidad={dataModalidad} 
            dataIdioma={dataIdioma} 
            selectedFormato={selections.formato}
            selectedPlan={selections.plan} 
            calcularCotizacion={calcularCotizacion}
            onSelectPlan={handleSelectPlan}
          />
        )}

        {step === 4 && (
          <StepResumen 
            dataIdioma={dataIdioma}
            dataModalidad={dataModalidad}
            selections={selections}
            cotizacion={cotizacion}
            isWhatsAppReady={isWhatsAppReady}
            cupos={cupos}
            listaHorarios={listaHorarios}
            onSelectHorario={handleSelectHorario}
            onEnviarWhatsApp={enviarWhatsApp}
            onConsultarAsesor={consultarAsesor}
          />
        )}

        <WizardFooter 
          step={step} 
          onPrev={handlePrev} 
          onNext={handleNext} 
          isNextDisabled={isNextDisabled()} 
        />
      </main>
    </div>
  );
}

export default App;