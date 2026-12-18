import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../components/ThemeProvider';

interface DrugPreset {
  name: string;
  defaultRate: number; // mg/kg
  defaultConc: number; // mg/ml
  defaultSpecies: 'canine' | 'feline' | 'equine' | 'bovine';
}

const DRUG_PRESETS: DrugPreset[] = [
  { name: 'Amoxicillin', defaultRate: 12.5, defaultConc: 50, defaultSpecies: 'canine' },
  { name: 'Gabapentin', defaultRate: 10, defaultConc: 50, defaultSpecies: 'canine' },
  { name: 'Rimadyl (Carprofen)', defaultRate: 4.4, defaultConc: 50, defaultSpecies: 'canine' },
  { name: 'Clavamox', defaultRate: 12.5, defaultConc: 62.5, defaultSpecies: 'feline' },
  { name: 'Apoquel (Oclacitinib)', defaultRate: 0.4, defaultConc: 16, defaultSpecies: 'canine' },
  { name: 'Metacam (Meloxicam)', defaultRate: 0.2, defaultConc: 1.5, defaultSpecies: 'canine' },
  { name: 'Ketamine', defaultRate: 5.0, defaultConc: 100, defaultSpecies: 'feline' },
  { name: 'Penicillin G', defaultRate: 22000, defaultConc: 300000, defaultSpecies: 'bovine' } // IU/kg and IU/ml
];

interface CalculationHistoryItem {
  id: string;
  timestamp: string;
  drugName: string;
  species: string;
  weight: number;
  weightUnit: 'kg' | 'lb';
  dosageRate: number;
  concentration: number;
  calculatedDose: string;
}

export default function Calculator() {
  const navigate = useNavigate();
  const { isDarkTheme } = useTheme();
  const [selectedSpecies, setSelectedSpecies] = useState<'canine' | 'feline' | 'equine' | 'bovine'>('canine');
  const [selectedDrugName, setSelectedDrugName] = useState('Amoxicillin');
  
  // Input states
  const [weight, setWeight] = useState('20.8');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [concentration, setConcentration] = useState('50');
  const [dosageRate, setDosageRate] = useState('12.5');
  
  // UI states
  const [showDrugDropdown, setShowDrugDropdown] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<CalculationHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('vetsdrugs_calc_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  // Update presets when drug selection changes
  const handleDrugSelect = (preset: DrugPreset) => {
    setSelectedDrugName(preset.name);
    setDosageRate(preset.defaultRate.toString());
    setConcentration(preset.defaultConc.toString());
    setSelectedSpecies(preset.defaultSpecies);
    setShowDrugDropdown(false);
    showToast(`Loaded presets for ${preset.name}`);
  };

  // Toast notifier helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Perform core dosage math
  const calculateDose = (): { doseVal: string; totalMg: string } => {
    const weightNum = parseFloat(weight);
    const concNum = parseFloat(concentration);
    const rateNum = parseFloat(dosageRate);

    if (isNaN(weightNum) || isNaN(concNum) || isNaN(rateNum) || concNum <= 0 || weightNum <= 0 || rateNum <= 0) {
      return { doseVal: '0.0', totalMg: '0.0' };
    }

    // Convert pounds to kg if necessary
    const weightInKg = weightUnit === 'lb' ? weightNum / 2.20462 : weightNum;
    
    const requiredMg = weightInKg * rateNum;
    const finalDoseMl = requiredMg / concNum;

    return {
      doseVal: finalDoseMl.toFixed(1),
      totalMg: requiredMg.toFixed(1)
    };
  };

  const { doseVal, totalMg } = calculateDose();

  const handleSaveToHistory = () => {
    const newHistoryItem: CalculationHistoryItem = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      drugName: selectedDrugName,
      species: selectedSpecies.charAt(0).toUpperCase() + selectedSpecies.slice(1),
      weight: parseFloat(weight) || 0,
      weightUnit,
      dosageRate: parseFloat(dosageRate) || 0,
      concentration: parseFloat(concentration) || 0,
      calculatedDose: `${doseVal} ml`
    };

    const updated = [newHistoryItem, ...history].slice(0, 20); // Keep last 20
    setHistory(updated);
    localStorage.setItem('vetsdrugs_calc_history', JSON.stringify(updated));
    showToast('Saved to calculation history');
  };

  return (
    <div className="bg-background text-on-background min-h-screen pb-28 pt-4 font-body transition-colors duration-300">
      
      {/* Top Header Section */}
      <header className="fixed top-0 left-0 w-full h-16 bg-surface-container-low/85 backdrop-blur-xl border-b border-outline-variant/60 z-50 flex items-center justify-between px-6 shadow-sm transition-colors duration-300">
        <div className="flex items-center gap-sm">
          <button 
            onClick={() => navigate(-1)} 
            className="text-primary hover:text-on-surface p-1.5 active:scale-95 transition-transform cursor-pointer"
            title="Go Back"
          >
            <span className="material-symbols-outlined text-[22px] font-bold">arrow_back</span>
          </button>
          <button 
            onClick={() => navigate('/home')} 
            className="text-primary hover:text-on-surface p-1.5 active:scale-95 transition-transform cursor-pointer"
            title="Home"
          >
            <span className="material-symbols-outlined text-[22px]">home</span>
          </button>
        </div>
        <h1 className="font-headline font-bold text-sm tracking-tight text-on-surface">Dosage Calculator</h1>
        <button 
          onClick={() => setShowHistory(!showHistory)}
          className="text-primary hover:text-on-surface p-1.5 active:scale-95 transition-transform relative cursor-pointer"
          title="Calculation History"
        >
          <span className="material-symbols-outlined text-[22px]">history</span>
          {history.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-error text-on-error text-[8px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold border border-background">
              {history.length}
            </span>
          )}
        </button>
      </header>

      {/* Main Container */}
      <main className="max-w-[480px] mx-auto px-4 mt-16 flex flex-col gap-5 relative animate-fade-in">
        
        {/* Dynamic Toast Alert */}
        {toastMessage && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 border border-white/10 text-white text-xs py-2 px-4 rounded-full shadow-lg flex items-center gap-1.5 animate-bounce">
            <span className="material-symbols-outlined text-primary text-[14px]">info</span>
            <span className="font-bold">{toastMessage}</span>
          </div>
        )}

        {/* Calculated Dose Premium Card */}
        <section className="bg-gradient-to-br from-primary via-primary to-teal-700 text-on-primary rounded-3xl p-6 shadow-lg shadow-primary/10 relative overflow-hidden border border-white/10">
          {/* Overlay Background Icon */}
          <div className="absolute right-2 top-2 opacity-[0.07] select-none pointer-events-none">
            <span className="material-symbols-outlined text-[130px] leading-none">calculate</span>
          </div>

          <div className="relative z-10 flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <span className="text-[9px] font-extrabold uppercase tracking-widest opacity-85">Calculated Dose</span>
              <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-md">ml</span>
            </div>
            
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-5xl font-black tracking-tight text-white">{doseVal}</span>
              <span className="text-xl font-bold opacity-90">ml</span>
            </div>

            <p className="text-xs opacity-90 font-bold mt-2 leading-relaxed">
              Based on {dosageRate} mg/kg for a {weight} {weightUnit} patient ({totalMg} mg active ingredient)
            </p>

            <button 
              onClick={handleSaveToHistory}
              className="mt-6 w-full h-11 bg-white/15 hover:bg-white/25 border border-white/35 text-white rounded-full flex items-center justify-center gap-1.5 text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
              <span>Save to History Logs</span>
            </button>
          </div>
        </section>

        {/* Species Selector Grid */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 px-1">
            <span className="material-symbols-outlined text-primary font-bold text-[18px]">pets</span>
            <h2 className="font-headline font-bold text-xs text-on-surface">Select Species Category</h2>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {/* Canine */}
            <button 
              onClick={() => setSelectedSpecies('canine')}
              className={`h-22 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer border-2 ${
                selectedSpecies === 'canine' 
                  ? 'bg-primary/10 border-primary ring-2 ring-primary/10 scale-[1.02]' 
                  : 'bg-surface-container border-outline-variant hover:border-outline-variant/80'
              }`}
            >
              <span className="text-2xl filter drop-shadow">🐶</span>
              <span className={`text-[10px] font-bold ${selectedSpecies === 'canine' ? 'text-primary' : 'text-on-surface-variant'}`}>Canine</span>
            </button>

            {/* Feline */}
            <button 
              onClick={() => setSelectedSpecies('feline')}
              className={`h-22 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer border-2 ${
                selectedSpecies === 'feline' 
                  ? 'bg-primary/10 border-primary ring-2 ring-primary/10 scale-[1.02]' 
                  : 'bg-surface-container border-outline-variant hover:border-outline-variant/80'
              }`}
            >
              <span className="text-2xl filter drop-shadow">🐱</span>
              <span className={`text-[10px] font-bold ${selectedSpecies === 'feline' ? 'text-primary' : 'text-on-surface-variant'}`}>Feline</span>
            </button>

            {/* Equine */}
            <button 
              onClick={() => setSelectedSpecies('equine')}
              className={`h-22 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer border-2 ${
                selectedSpecies === 'equine' 
                  ? 'bg-primary/10 border-primary ring-2 ring-primary/10 scale-[1.02]' 
                  : 'bg-surface-container border-outline-variant hover:border-outline-variant/80'
              }`}
            >
              <span className="text-2xl filter drop-shadow">🐴</span>
              <span className={`text-[10px] font-bold ${selectedSpecies === 'equine' ? 'text-primary' : 'text-on-surface-variant'}`}>Equine</span>
            </button>

            {/* Bovine */}
            <button 
              onClick={() => setSelectedSpecies('bovine')}
              className={`h-22 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer border-2 ${
                selectedSpecies === 'bovine' 
                  ? 'bg-primary/10 border-primary ring-2 ring-primary/10 scale-[1.02]' 
                  : 'bg-surface-container border-outline-variant hover:border-outline-variant/80'
              }`}
            >
              <span className="text-2xl filter drop-shadow">🐮</span>
              <span className={`text-[10px] font-bold ${selectedSpecies === 'bovine' ? 'text-primary' : 'text-on-surface-variant'}`}>Bovine</span>
            </button>
          </div>
        </section>

        {/* Medication Details Card */}
        <section className="glass-panel rounded-3xl p-5 shadow-md flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-2 border-b border-outline-variant/30">
            <span className="material-symbols-outlined text-primary text-lg font-bold">medical_services</span>
            <h2 className="font-headline font-bold text-xs text-on-surface">Medication Parameters</h2>
          </div>

          {/* Preset Dropdown */}
          <div className="relative">
            <label className="absolute -top-2 left-3 bg-surface-container-low px-1.5 rounded text-[10px] font-bold text-primary z-10">
              Drug Preset
            </label>
            <div 
              onClick={() => setShowDrugDropdown(!showDrugDropdown)}
              className="w-full h-12 bg-surface-container border border-outline-variant rounded-xl px-4 flex items-center justify-between cursor-pointer hover:border-outline transition-all shadow-sm"
            >
              <span className="font-bold text-on-surface text-sm">{selectedDrugName}</span>
              <span className="material-symbols-outlined text-on-surface-variant text-[18px]">arrow_drop_down</span>
            </div>

            {showDrugDropdown && (
              <ul className="absolute top-13 left-0 w-full bg-surface-container-high border border-outline rounded-xl shadow-2xl z-20 max-h-56 overflow-y-auto divide-y divide-outline-variant">
                {DRUG_PRESETS.map((preset) => (
                  <li 
                    key={preset.name}
                    onClick={() => handleDrugSelect(preset)}
                    className="h-11 px-4 flex items-center justify-between hover:bg-surface-container-highest text-xs font-bold text-on-surface cursor-pointer transition-colors"
                  >
                    <span>{preset.name}</span>
                    <span className="text-[9px] uppercase bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full font-bold">
                      {preset.defaultSpecies}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Weight Input Row */}
          <div className="flex gap-2.5">
            <div className="relative flex-1">
              <label className="absolute -top-2 left-3 bg-surface-container-low px-1.5 rounded text-[10px] font-bold text-primary z-10">
                Patient Weight
              </label>
              <div className="w-full h-12 border border-outline-variant rounded-xl flex items-center px-4 bg-surface-container focus-within:border-primary transition-all shadow-sm">
                <input 
                  type="number" 
                  step="any"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full h-full bg-transparent font-bold text-on-surface text-sm outline-none"
                  placeholder="0.0"
                />
                <span className="material-symbols-outlined text-on-surface-variant/75 text-[18px]">scale</span>
              </div>
            </div>

            {/* Toggle unit switch */}
            <div className="w-24 h-12 border border-outline-variant rounded-xl p-1 bg-surface-container flex shadow-inner">
              <button 
                type="button"
                onClick={() => setWeightUnit('kg')}
                className={`flex-1 rounded-lg text-[10px] font-bold flex items-center justify-center transition-all cursor-pointer ${
                  weightUnit === 'kg' 
                    ? 'bg-primary text-on-primary shadow-sm' 
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                kg
              </button>
              <button 
                type="button"
                onClick={() => setWeightUnit('lb')}
                className={`flex-1 rounded-lg text-[10px] font-bold flex items-center justify-center transition-all cursor-pointer ${
                  weightUnit === 'lb' 
                    ? 'bg-primary text-on-primary shadow-sm' 
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                lb
              </button>
            </div>
          </div>

          {/* Concentration and Dosage Rate Side-by-Side */}
          <div className="grid grid-cols-2 gap-3">
            {/* Concentration */}
            <div className="relative">
              <label className="absolute -top-2 left-3 bg-surface-container-low px-1.5 rounded text-[10px] font-bold text-primary z-10">
                Concentration
              </label>
              <div className="w-full h-12 border border-outline-variant rounded-xl flex items-center px-3 bg-surface-container focus-within:border-primary transition-all shadow-sm">
                <input 
                  type="number"
                  step="any"
                  value={concentration}
                  onChange={(e) => setConcentration(e.target.value)}
                  className="w-full h-full bg-transparent font-bold text-on-surface text-sm outline-none text-right"
                  placeholder="50"
                />
                <span className="text-[10px] font-bold text-on-surface-variant/75 ml-1.5 whitespace-nowrap">mg/ml</span>
              </div>
            </div>

            {/* Dosage Rate */}
            <div className="relative">
              <label className="absolute -top-2 left-3 bg-surface-container-low px-1.5 rounded text-[10px] font-bold text-primary z-10">
                Dosage Rate
              </label>
              <div className="w-full h-12 border border-outline-variant rounded-xl flex items-center px-3 bg-surface-container focus-within:border-primary transition-all shadow-sm">
                <input 
                  type="number"
                  step="any"
                  value={dosageRate}
                  onChange={(e) => setDosageRate(e.target.value)}
                  className="w-full h-full bg-transparent font-bold text-on-surface text-sm outline-none text-right"
                  placeholder="12.5"
                />
                <span className="text-[10px] font-bold text-on-surface-variant/75 ml-1.5 whitespace-nowrap">mg/kg</span>
              </div>
            </div>
          </div>
        </section>

        {/* Stewardship Alert Banner */}
        <section className="bg-amber-950/10 border border-amber-500/20 rounded-2xl p-4 flex gap-3 shadow-inner">
          <div className="w-9 h-9 bg-error-container/20 rounded-full flex shrink-0 items-center justify-center border border-error/20">
            <span className="material-symbols-outlined text-error text-xl font-bold">warning</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-[10px] text-error uppercase tracking-wider">Clinical Notice</span>
            <p className="text-[11px] leading-relaxed text-on-surface-variant font-semibold">
              Cross-verify calculations with official product label details. Dosages are for reference and do not override veterinary clinical judgment.
            </p>
          </div>
        </section>

        {/* calculation history Slide-over overlay */}
        {showHistory && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-end justify-center p-4">
            <div className="bg-surface-container-low border border-outline border-b-none rounded-t-3xl w-full max-w-[480px] max-h-[70vh] flex flex-col p-6 shadow-2xl animate-[slideUp_0.25s_ease-out]">
              <div className="flex justify-between items-center pb-4 border-b border-outline-variant mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">history</span>
                  <span className="font-headline font-bold text-sm text-on-surface">Calculations Log</span>
                </div>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              {history.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 gap-2 text-on-surface-variant/60">
                  <span className="material-symbols-outlined text-4xl">calculate</span>
                  <span className="text-xs font-bold">No saved calculations yet.</span>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto divide-y divide-outline-variant/30 pr-1">
                  {history.map((item) => (
                    <div key={item.id} className="py-3 flex flex-col gap-1 text-xs">
                      <div className="flex justify-between items-baseline">
                        <span className="font-bold text-on-surface">{item.drugName}</span>
                        <span className="text-[9px] text-on-surface-variant font-medium">{item.timestamp}</span>
                      </div>
                      <div className="flex justify-between items-center text-on-surface-variant">
                        <span>{item.species} ({item.weight} {item.weightUnit})</span>
                        <span className="font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full">{item.calculatedDose}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {history.length > 0 && (
                <button 
                  onClick={() => {
                    localStorage.removeItem('vetsdrugs_calc_history');
                    setHistory([]);
                    showToast('History cleared.');
                  }}
                  className="mt-4 w-full h-11 bg-error-container text-on-error-container hover:bg-error/20 border border-error/10 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                  Clear History Log
                </button>
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
