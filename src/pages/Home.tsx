import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLogo } from '../components/AppLogo';
import { useTheme } from '../components/ThemeProvider';
import { searchDrugs, Drug } from '../utils/db';
import veterinaryLabNews from '../assets/veterinary_lab_news.png';

export default function Home() {
  const navigate = useNavigate();
  const { isDarkTheme, toggleTheme } = useTheme();
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    searchDrugs('')
      .then((list) => {
        setDrugs(list.slice(0, 6)); // Show first 6 popular drugs
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load local drugs', err);
        setLoading(false);
      });
  }, []);

  const getSpeciesIcon = (speciesName: string) => {
    const name = speciesName.toLowerCase();
    if (name.includes('canine') || name.includes('dog')) return '🐶';
    if (name.includes('feline') || name.includes('cat')) return '🐱';
    if (name.includes('bovine') || name.includes('cattle') || name.includes('cow')) return '🐮';
    if (name.includes('poultry') || name.includes('chicken')) return '🐔';
    if (name.includes('equine') || name.includes('horse')) return '🐴';
    return '🐾';
  };

  return (
    <div className="bg-background text-on-background min-h-screen pb-28 font-body relative overflow-x-hidden transition-colors duration-300">
      
      {/* Top Header Panel (Integrated Dashboard Header) */}
      <header className="fixed top-0 left-0 w-full h-16 bg-surface-container-low/85 backdrop-blur-xl border-b border-outline-variant/60 z-50 flex items-center justify-between px-6 shadow-sm transition-colors duration-300">
        <AppLogo
          imageClassName="h-8 w-8 rounded-lg shadow-md shadow-primary/10"
          titleClassName="font-headline font-bold text-base tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-on-surface via-primary to-secondary"
        />
        
        {/* Toggle Theme Button */}
        <div className="flex items-center">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-on-surface/5 active:scale-95 transition-all text-primary flex items-center justify-center cursor-pointer"
            title={isDarkTheme ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            <span className="material-symbols-outlined text-[22px]">
              {isDarkTheme ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </header>

      {/* Hero Search and Metrics Wrapper */}
      <div className="max-w-[480px] mx-auto pt-20 px-4 space-y-6 animate-fade-in">
        
        {/* Search Input Bar */}
        <section>
          <div 
            className="relative flex items-center bg-surface-container-low border border-outline-variant rounded-full px-4 py-3.5 cursor-pointer shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-200" 
            onClick={() => navigate('/search')}
          >
            <span className="material-symbols-outlined text-on-surface-variant/70 mr-2 text-[20px]">search</span>
            <input 
              type="text" 
              placeholder="Search medicines, brand name, generic..." 
              className="w-full bg-transparent border-none outline-none text-sm text-on-surface placeholder:text-on-surface-variant/60 font-medium cursor-pointer"
              readOnly
            />
            <div className="flex items-center gap-2.5 text-on-surface-variant/70 shrink-0 ml-2">
              <span className="material-symbols-outlined text-[19px] hover:text-primary transition-colors">science</span>
            </div>
          </div>
        </section>

        {/* Featured Showcase: Popular Drugs */}
        <section>
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="font-headline font-bold text-sm text-on-surface">Featured Medications</h2>
            <button 
              onClick={() => navigate('/search')} 
              className="text-primary text-xs font-bold flex items-center gap-0.5 hover:underline cursor-pointer"
            >
              View All <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
          
          {loading ? (
            <div className="py-12 text-center text-on-surface-variant/60">
              <span className="material-symbols-outlined animate-spin text-[24px] text-primary">sync</span>
            </div>
          ) : drugs.length > 0 ? (
            <div className="relative">
              {/* Highlight Card: First drug (Amoxicillin Forte or other first drug) */}
              {drugs[0] && (
                <div 
                  className="rounded-3xl overflow-hidden glass-panel cursor-pointer shadow-lg border border-outline-variant/60 group"
                  onClick={() => navigate(`/drugs/${drugs[0].id}`)}
                >
                  {/* Card Header Tag */}
                  <div className="bg-gradient-to-r from-primary/20 via-secondary/15 to-primary/25 px-5 py-3.5 flex justify-between items-center relative overflow-hidden">
                    <span className="bg-primary/15 border border-primary/20 text-primary text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      {drugs[0].class}
                    </span>
                    <span className="material-symbols-outlined text-primary/40 group-hover:scale-110 transition-transform text-[18px]">verified</span>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex justify-between items-center bg-surface-container-lowest/40">
                    <div className="overflow-hidden mr-2">
                      <h3 className="text-xl font-extrabold text-on-surface tracking-tight leading-tight mb-1 truncate">
                        {drugs[0].name}
                      </h3>
                      <p className="text-xs font-semibold text-on-surface-variant truncate mb-3.5">
                        {drugs[0].generic}
                      </p>
                      
                      {/* Species Badges */}
                      <div className="flex flex-wrap gap-1.5">
                        {drugs[0].species.slice(0, 3).map((sp) => (
                          <span key={sp} className="inline-flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-lg border border-outline-variant/40 text-[10px] font-bold text-on-surface-variant">
                            <span>{getSpeciesIcon(sp)}</span>
                            <span>{sp}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Badge Container */}
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 bg-primary/8 border border-primary/10 shadow-inner group-hover:scale-105 transition-transform duration-300">
                      <span className="material-symbols-outlined text-primary text-[32px]">medication</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-10 glass-panel rounded-2xl border border-outline-variant/50">
              <span className="material-symbols-outlined text-[32px] text-on-surface-variant/40">error_outline</span>
              <p className="text-xs text-on-surface-variant mt-2 font-bold">No medications loaded.</p>
            </div>
          )}
        </section>

        {/* Species Quick Links Grid */}
        <section>
          <h2 className="font-headline font-bold text-sm text-on-surface mb-3 px-1">Species Reference</h2>
          <div className="grid grid-cols-4 gap-3">
            {/* Dogs */}
            <div className="flex flex-col items-center">
              <button 
                onClick={() => navigate('/search?q=Canine')} 
                className="w-full flex items-center justify-center bg-surface-container border border-outline-variant rounded-2xl shadow-sm hover:scale-105 hover:border-primary/20 transition-all aspect-square cursor-pointer"
              >
                <span className="text-3xl filter drop-shadow">🐶</span>
              </button>
              <span className="font-bold text-on-surface-variant text-[11px] mt-2 text-center">Dogs</span>
            </div>

            {/* Cats */}
            <div className="flex flex-col items-center">
              <button 
                onClick={() => navigate('/search?q=Feline')} 
                className="w-full flex items-center justify-center bg-surface-container border border-outline-variant rounded-2xl shadow-sm hover:scale-105 hover:border-primary/20 transition-all aspect-square cursor-pointer"
              >
                <span className="text-3xl filter drop-shadow">🐱</span>
              </button>
              <span className="font-bold text-on-surface-variant text-[11px] mt-2 text-center">Cats</span>
            </div>

            {/* Cattle */}
            <div className="flex flex-col items-center">
              <button 
                onClick={() => navigate('/search?q=Bovine')} 
                className="w-full flex items-center justify-center bg-surface-container border border-outline-variant rounded-2xl shadow-sm hover:scale-105 hover:border-primary/20 transition-all aspect-square cursor-pointer"
              >
                <span className="text-3xl filter drop-shadow">🐮</span>
              </button>
              <span className="font-bold text-on-surface-variant text-[11px] mt-2 text-center">Cattle</span>
            </div>

            {/* Poultry */}
            <div className="flex flex-col items-center">
              <button 
                onClick={() => navigate('/search?q=Poultry')} 
                className="w-full flex items-center justify-center bg-surface-container border border-outline-variant rounded-2xl shadow-sm hover:scale-105 hover:border-primary/20 transition-all aspect-square cursor-pointer"
              >
                <span className="text-3xl filter drop-shadow">🐔</span>
              </button>
              <span className="font-bold text-on-surface-variant text-[11px] mt-2 text-center">Poultry</span>
            </div>
          </div>
        </section>

        {/* Recently Updated Section (Direct from Local DB) */}
        <section>
          <h2 className="font-headline font-bold text-sm text-on-surface mb-3 px-1">Medication Database Updates</h2>
          <div className="grid grid-cols-1 gap-2.5">
            {drugs.slice(1, 4).map((drug, index) => (
              <div 
                key={drug.id}
                onClick={() => navigate(`/drugs/${drug.id}`)}
                className="glass-panel rounded-2xl border border-outline-variant/60 p-3 shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3 overflow-hidden mr-2">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-primary/10 border border-primary/15 text-primary">
                    <span className="material-symbols-outlined text-[20px]">science</span>
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="text-xs font-bold text-on-surface leading-tight truncate">{drug.name}</h4>
                    <p className="text-[10px] font-semibold text-on-surface-variant/75 truncate mt-0.5">{drug.generic}</p>
                  </div>
                </div>
                
                {/* Category Chip Badge */}
                <span className="text-[9px] font-bold text-primary bg-primary/10 border border-primary/15 shrink-0 ml-1 px-2.5 py-1 rounded-full uppercase tracking-wider">
                  {drug.class}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Antimicrobial Stewardship News Banner (Veterinary Stewardship Card) */}
        <section>
          <h2 className="font-headline font-bold text-sm text-on-surface mb-3 px-1">Clinical Spotlight</h2>
          <div 
            className="rounded-3xl overflow-hidden relative shadow-md aspect-[16/10] flex items-end group border border-outline-variant/50"
          >
            {/* Spotlight Image */}
            <img 
              src={veterinaryLabNews} 
              alt="Veterinary Spotlight" 
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
            />
            
            {/* Gradation Shadow Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent z-10"></div>
            
            {/* Context Text Overlay */}
            <div className="relative z-20 p-5 w-full">
              <span className="text-primary text-[9px] font-extrabold uppercase tracking-widest mb-1.5 block">
                Guidance Bulletin • Offline Medical Library
              </span>
              <h3 className="text-sm font-extrabold leading-snug text-white tracking-tight">
                Guidelines for Antimicrobial Stewardship & Dosage Verification in Livestock
              </h3>
            </div>
          </div>
        </section>



      </div>
    </div>
  );
}
