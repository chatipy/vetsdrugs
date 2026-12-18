import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDrugById, Drug } from '../utils/db';
import { useTheme } from '../components/ThemeProvider';

export default function DrugDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isDarkTheme } = useTheme();
  const [drug, setDrug] = useState<Drug | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    
    const numericId = parseInt(id || '', 10);
    if (isNaN(numericId)) {
      setError('Invalid drug ID');
      setLoading(false);
      return;
    }

    getDrugById(numericId)
      .then((data) => {
        if (!data) {
          throw new Error('Medication not found in offline database');
        }
        setDrug(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message || 'Failed to fetch drug details');
        setLoading(false);
      });
  }, [id]);

  const getSpeciesIcon = (speciesName: string) => {
    const name = speciesName.toLowerCase();
    if (name.includes('canine') || name.includes('dog')) return '🐶';
    if (name.includes('feline') || name.includes('cat')) return '🐱';
    if (name.includes('bovine') || name.includes('cattle') || name.includes('cow')) return '🐮';
    if (name.includes('poultry') || name.includes('chicken')) return '🐔';
    if (name.includes('equine') || name.includes('horse')) return '🐴';
    return '🐾';
  };

  if (loading) {
    return (
      <div className="pt-24 px-margin-mobile md:px-margin-tablet flex flex-col items-center justify-center max-w-5xl mx-auto pb-24 animate-fade-in">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-on-surface-variant/70 text-xs font-bold">Retrieving offline drug card...</p>
      </div>
    );
  }

  if (error || !drug) {
    return (
      <div className="pt-24 px-margin-mobile md:px-margin-tablet flex flex-col items-center justify-center max-w-5xl mx-auto pb-24 text-center animate-fade-in">
        <span className="material-symbols-outlined text-[56px] text-error mb-4">warning</span>
        <h2 className="font-headline font-extrabold text-lg mb-1.5">Medication Offline Alert</h2>
        <p className="text-on-surface-variant/80 text-xs font-medium max-w-sm mb-6">{error || 'Drug details could not be found.'}</p>
        <button 
          onClick={() => navigate('/home')} 
          className="px-6 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold shadow-md shadow-primary/20 active:scale-95 transition-all cursor-pointer"
        >
          Go Back Home
        </button>
      </div>
    );
  }

  return (
    <div className="pt-4 px-margin-mobile md:px-margin-tablet max-w-5xl mx-auto pb-24 animate-fade-in">
      {/* Navigation Buttons */}
      <div className="flex items-center gap-3 mb-6 px-1">
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center gap-1 text-primary text-xs font-bold hover:underline active:scale-95 cursor-pointer bg-surface-container/60 border border-outline-variant/60 px-3.5 py-1.5 rounded-full shadow-sm"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span> Back
        </button>
        <span className="text-outline-variant/50">|</span>
        <button 
          onClick={() => navigate('/home')} 
          className="flex items-center gap-1 text-primary text-xs font-bold hover:underline active:scale-95 cursor-pointer bg-surface-container/60 border border-outline-variant/60 px-3.5 py-1.5 rounded-full shadow-sm"
        >
          <span className="material-symbols-outlined text-[16px]">home</span> Home
        </button>
      </div>

      {/* Hero Header Card */}
      <section className="glass-panel p-6 rounded-3xl mb-6 shadow-md border-primary/10">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="font-headline text-2xl font-extrabold text-on-surface leading-tight tracking-tight mb-1">{drug.name}</h2>
            <p className="font-body text-xs font-bold text-primary">{drug.generic}</p>
          </div>
          <span className="bg-primary/10 border border-primary/20 text-primary px-3.5 py-1 rounded-full font-bold text-[10px] uppercase tracking-wider self-start sm:self-auto shadow-sm">
            {drug.class}
          </span>
        </div>
        
        {/* Composition & Manufacturer */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-outline-variant/30 pt-5">
          <div className="flex flex-col gap-1">
            <span className="text-on-surface-variant/80 text-[10px] font-bold uppercase tracking-wider">Chemical Composition</span>
            <p className="font-body text-xs font-medium text-on-surface">{drug.composition || 'Not Specified'}</p>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-on-surface-variant/80 text-[10px] font-bold uppercase tracking-wider">Manufacturer / Distributor</span>
            <p className="font-body text-xs font-medium text-on-surface">{drug.manufacturer || 'Not Specified'}</p>
          </div>
        </div>
      </section>

      {/* Structured Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        
        {/* Dosage Details Table */}
        <div className="md:col-span-8 glass-panel p-6 rounded-3xl shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-2 border-b border-outline-variant/30">
            <span className="material-symbols-outlined text-primary text-xl font-bold">medication</span>
            <h3 className="font-headline text-sm font-extrabold text-on-surface">Dosage & Administration Routes</h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[320px]">
              <thead>
                <tr className="border-b border-outline-variant/40">
                  <th className="py-2.5 font-bold text-[11px] uppercase tracking-wider text-on-surface-variant/80">Target Species</th>
                  <th className="py-2.5 font-bold text-[11px] uppercase tracking-wider text-on-surface-variant/80">Route</th>
                  <th className="py-2.5 font-bold text-[11px] uppercase tracking-wider text-on-surface-variant/80 text-right">Dosage Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {drug.dosage && drug.dosage.length > 0 ? (
                  drug.dosage.map((dos, idx) => (
                    <tr key={idx} className="hover:bg-on-surface/2 transition-colors">
                      <td className="py-3.5 flex items-center gap-2 pr-2">
                        <span className="text-xl filter drop-shadow">{getSpeciesIcon(dos.species)}</span>
                        <span className="font-body text-xs font-bold text-on-surface">{dos.species}</span>
                      </td>
                      <td className="py-3.5 font-body text-xs text-on-surface-variant/90 pr-2">{dos.route}</td>
                      <td className="py-3.5 font-body text-xs font-black text-primary text-right whitespace-pre-wrap">{dos.rate}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-on-surface-variant/60 font-semibold text-xs">
                      Please refer to product labels or clinician instructions.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Withdrawal Period Metrics Card */}
        <div className="md:col-span-4 bg-gradient-to-br from-tertiary-container/30 to-tertiary-container/10 border border-tertiary/20 rounded-3xl p-6 flex flex-col justify-between shadow-sm relative overflow-hidden">
          <div className="absolute right-4 top-4 opacity-5">
            <span className="material-symbols-outlined text-[96px] leading-none select-none">timer</span>
          </div>

          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-tertiary/10">
              <span className="material-symbols-outlined text-tertiary font-bold text-xl">timer</span>
              <h3 className="font-headline text-sm font-extrabold text-on-surface">Withdrawal Times</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/80 mb-0.5">Meat</p>
                <p className="text-2xl font-black text-tertiary tracking-tight">{drug.withdrawal?.meat || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/80 mb-0.5">Milk</p>
                <p className="text-2xl font-black text-tertiary tracking-tight">{drug.withdrawal?.milk || 'N/A'}</p>
              </div>
            </div>
          </div>
          
          <p className="mt-6 text-[10px] font-semibold leading-relaxed text-on-surface-variant/80 relative z-10 pt-3 border-t border-tertiary/10">
            {drug.withdrawal ? 'Withdrawal times must be strictly observed under stewardship rules.' : 'No withdrawal intervals documented.'}
          </p>
        </div>

        {/* Indications List */}
        <div className="md:col-span-6 glass-panel p-6 rounded-3xl shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-2 border-b border-outline-variant/30">
            <span className="material-symbols-outlined text-primary text-xl font-bold">check_circle</span>
            <h3 className="font-headline text-sm font-extrabold text-on-surface">Indications</h3>
          </div>
          <ul className="space-y-2.5">
            {drug.indications && drug.indications.length > 0 ? (
              drug.indications.map((ind, idx) => (
                <li key={idx} className="flex gap-2 items-start">
                  <span className="material-symbols-outlined text-primary text-[16px] mt-0.5 shrink-0">check</span>
                  <p className="font-body text-xs leading-relaxed text-on-surface-variant/90">{ind}</p>
                </li>
              ))
            ) : (
              <li className="flex gap-1.5 items-start">
                <p className="font-body text-xs text-on-surface-variant/60">No explicit clinical indications listed.</p>
              </li>
            )}
          </ul>
        </div>

        {/* Contraindications & Side Effects */}
        <div className="md:col-span-6 glass-panel p-6 rounded-3xl shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-2 border-b border-outline-variant/30">
            <span className="material-symbols-outlined text-error text-xl font-bold">warning</span>
            <h3 className="font-headline text-sm font-extrabold text-error">Contraindications</h3>
          </div>
          <p className="font-body text-xs leading-relaxed text-on-surface-variant/95">
            {drug.contraindications || 'No contraindications documented.'}
          </p>
          
          {drug.sideEffects && (
            <div className="pt-4 border-t border-outline-variant/30 mt-2">
              <h4 className="text-[10px] font-bold text-on-surface-variant/80 uppercase tracking-wider mb-1.5">Common Side Effects</h4>
              <p className="font-body text-xs leading-relaxed text-on-surface-variant/90">{drug.sideEffects}</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
