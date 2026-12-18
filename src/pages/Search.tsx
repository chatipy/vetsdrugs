import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { searchDrugs, Drug } from '../utils/db';
import { useTheme } from '../components/ThemeProvider';

export default function Search() {
  const navigate = useNavigate();
  const { isDarkTheme } = useTheme();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Drug[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Synchronize query state if URL search param changes
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
  }, [searchParams]);

  // State for active filter category: 'Species' | 'Manufacturer' | null
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  // Load persistent recent searches from localStorage
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    const saved = localStorage.getItem('recentSearches');
    return saved ? JSON.parse(saved) : ['Amflor Vet', 'Rimadyl', 'Metacam'];
  });

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      searchDrugs(query)
        .then((data) => {
          // If query is empty, we show no results (or empty state) to keep history clean
          setResults(query.trim() ? data : []);
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }, 150);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  // Handle clicking a drug search result
  const handleDrugClick = (drugName: string, drugId: number) => {
    const updated = [drugName, ...recentSearches.filter(item => item !== drugName)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
    navigate(`/drugs/${drugId}`);
  };

  // Handle clearing all search history
  const handleClearAll = () => {
    setRecentSearches([]);
    localStorage.setItem('recentSearches', JSON.stringify([]));
  };

  // Handle removing a single search history item
  const handleRemoveSearch = (e: React.MouseEvent, searchItem: string) => {
    e.stopPropagation();
    const updated = recentSearches.filter(item => item !== searchItem);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  };

  return (
    <div className="pt-4 px-margin-mobile md:px-margin-tablet max-w-4xl mx-auto space-y-6 pb-24 animate-fade-in">
      
      {/* Back to Home Button */}
      <div className="flex items-center">
        <button 
          onClick={() => navigate('/home')} 
          className="flex items-center gap-1.5 text-primary text-xs font-bold hover:underline active:scale-95 cursor-pointer bg-surface-container/60 border border-outline-variant/60 px-4 py-2 rounded-full shadow-sm"
        >
          <span className="material-symbols-outlined text-[16px]">home</span> 
          <span>Back to Home</span>
        </button>
      </div>

      {/* Header Info */}
      <div className="flex flex-col gap-1.5 px-1">
        <h2 className="font-headline font-extrabold text-xl text-on-surface">Medication Search</h2>
        <p className="font-body text-xs text-on-surface-variant">Search by trade name, generic ingredient, clinical class, or manufacturer.</p>
      </div>

      {/* Search Bar Input */}
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <span className="material-symbols-outlined text-on-surface-variant/70 text-[20px]">search</span>
        </div>
        <input 
          autoFocus
          className="w-full bg-surface-container-low border border-outline-variant rounded-2xl py-4 pl-12 pr-12 focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all font-body text-sm font-semibold shadow-sm text-on-surface" 
          placeholder="Search medications, generic base, category..." 
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        {query && (
          <button 
            onClick={() => setQuery('')}
            className="absolute inset-y-0 right-12 pr-4 flex items-center text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        )}
        <div className="absolute inset-y-0 right-0 pr-4 flex items-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px]">science</span>
        </div>
      </div>

      {!query && (
        <div className="space-y-6">
          {/* Filter Options */}
          <div className="flex flex-col gap-3">
            <div className="flex gap-2 pb-1 overflow-x-auto no-scrollbar">
              <button 
                onClick={() => setActiveFilter(activeFilter === 'Species' ? null : 'Species')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  activeFilter === 'Species'
                    ? 'bg-primary text-on-primary shadow-md border border-primary/20'
                    : 'bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:border-outline'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">filter_alt</span> 
                <span>Species Filter</span>
              </button>
              <button 
                onClick={() => setActiveFilter(activeFilter === 'Manufacturer' ? null : 'Manufacturer')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  activeFilter === 'Manufacturer'
                    ? 'bg-primary text-on-primary shadow-md border border-primary/20'
                    : 'bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:border-outline'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">factory</span> 
                <span>Manufacturer Filter</span>
              </button>
            </div>

            {/* Sub-Category Filter Tags */}
            {activeFilter && (
              <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-4 flex flex-wrap gap-2 animate-fade-in shadow-inner">
                {activeFilter === 'Species' && ['Canine', 'Feline', 'Bovine', 'Equine', 'Sheep', 'Goats', 'Poultry', 'Pigs'].map(sp => (
                  <button 
                    key={sp} 
                    onClick={() => { setQuery(sp); setActiveFilter(null); }}
                    className="px-3.5 py-1.5 rounded-xl bg-surface-container border border-outline-variant/50 text-on-surface text-xs font-bold hover:bg-primary hover:text-on-primary hover:border-primary/20 transition-all active:scale-95 cursor-pointer"
                  >
                    🐾 {sp}
                  </button>
                ))}
                {activeFilter === 'Manufacturer' && ['Zoetis Veterinary Health', 'Boehringer Ingelheim Vetmedica', 'MediVet Labs International', 'The ACME Laboratories Ltd.', 'Popular Pharma Ltd.', 'Square Pharmaceuticals Ltd.', 'Techno Drugs Ltd.', 'Renata Limited'].map(mfg => (
                  <button 
                    key={mfg} 
                    onClick={() => { setQuery(mfg); setActiveFilter(null); }}
                    className="px-3.5 py-1.5 rounded-xl bg-surface-container border border-outline-variant/50 text-on-surface text-xs font-bold hover:bg-primary hover:text-on-primary hover:border-primary/20 transition-all active:scale-95 cursor-pointer"
                  >
                    🏢 {mfg}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-headline text-sm text-on-surface font-extrabold">Search History</h2>
              {recentSearches.length > 0 && (
                <button 
                  onClick={handleClearAll}
                  className="text-primary text-xs font-bold hover:underline active:scale-95 transition-all cursor-pointer"
                >
                  Clear History
                </button>
              )}
            </div>
            {recentSearches.length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
                {recentSearches.map((searchItem, index) => (
                  <div 
                    key={index}
                    onClick={() => setQuery(searchItem)}
                    className="bg-surface-container-lowest/50 border border-outline-variant/50 rounded-2xl p-3.5 flex items-center justify-between hover:bg-surface-container-low transition-all cursor-pointer group shadow-sm"
                  >
                    <div className="flex items-center gap-3 overflow-hidden mr-2">
                      <span className="material-symbols-outlined text-on-surface-variant/60 group-hover:text-primary transition-colors text-[20px]">history</span>
                      <p className="font-body text-xs font-bold text-on-surface truncate">{searchItem}</p>
                    </div>
                    <button 
                      onClick={(e) => handleRemoveSearch(e, searchItem)}
                      className="material-symbols-outlined text-on-surface-variant/60 hover:text-error transition-colors p-1.5 rounded-full hover:bg-surface-container-high cursor-pointer text-[18px]"
                      title="Remove"
                    >
                      close
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 border border-dashed border-outline-variant/60 rounded-2xl text-on-surface-variant/70 text-xs font-bold bg-surface-container-lowest/30">
                <span className="material-symbols-outlined text-on-surface-variant/40 text-[28px] mb-1.5 block">history</span>
                No search history
              </div>
            )}
          </div>

          {/* Suggested Content */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 px-1 text-primary">
              <span className="material-symbols-outlined text-[18px] font-bold">trending_up</span>
              <h2 className="font-headline text-sm font-extrabold text-on-surface">Suggested Picks</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div 
                onClick={() => handleDrugClick('Metacam (Meloxicam 1.5mg/ml)', 3)}
                className="sm:col-span-2 bg-gradient-to-br from-primary/10 via-secondary/5 to-primary/15 border border-primary/25 rounded-3xl p-5 relative overflow-hidden cursor-pointer hover:shadow-md transition-shadow group"
              >
                <span className="bg-primary/20 text-primary text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-block mb-2.5">
                  Featured Standard Preset
                </span>
                <h3 className="font-headline text-base font-extrabold text-primary group-hover:underline">
                  Metacam (Meloxicam 1.5mg/ml)
                </h3>
                <p className="font-body text-[11px] text-on-surface-variant/90 mt-1 max-w-[85%] leading-relaxed">
                  Broad-spectrum dosage rate presets for canine skeletal pain relief, dental recovery, and osteoarthritis therapy.
                </p>
                <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-[96px] opacity-10 select-none">vaccines</span>
              </div>

              <div 
                onClick={() => setQuery('Rimadyl')} 
                className="bg-surface-container-lowest/60 border border-outline-variant/60 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-surface-container-low transition-all hover:border-primary/10 shadow-sm"
              >
                <span className="material-symbols-outlined text-primary mb-1.5 text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>pets</span>
                <p className="font-headline text-xs font-bold text-on-surface">Rimadyl Presets</p>
                <p className="font-body text-[10px] text-on-surface-variant">Carprofen NSAID guidelines</p>
              </div>

              <div 
                onClick={() => setQuery('Amoxicillin')} 
                className="bg-surface-container-lowest/60 border border-outline-variant/60 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-surface-container-low transition-all hover:border-primary/10 shadow-sm"
              >
                <span className="material-symbols-outlined text-primary mb-1.5 text-[22px]">medication</span>
                <p className="font-headline text-xs font-bold text-on-surface">Amoxicillin Presets</p>
                <p className="font-body text-[10px] text-on-surface-variant">Broad-spectrum antibiotics</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {query && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-headline text-sm font-extrabold text-on-surface">Search Results</h3>
            <span className="text-on-surface-variant font-bold text-xs bg-surface-container/60 border border-outline-variant/40 px-2.5 py-0.5 rounded-full">
              {results.length} found
            </span>
          </div>

          {loading ? (
            <div className="text-center py-10 text-on-surface-variant/70 font-semibold text-xs">
              <span className="material-symbols-outlined animate-spin text-[24px] text-primary mb-2 block">sync</span>
              Searching clinical database...
            </div>
          ) : results.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5">
              {results.map(drug => (
                <div 
                  key={drug.id}
                  onClick={() => handleDrugClick(drug.name, drug.id)}
                  className="bg-surface-container-lowest/50 p-4.5 rounded-2xl border border-outline-variant/60 shadow-sm cursor-pointer hover:bg-surface-container-low hover:border-primary/20 transition-all"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="overflow-hidden">
                      <h4 className="font-headline font-extrabold text-sm text-on-surface truncate">{drug.name}</h4>
                      <p className="font-body text-[11px] text-on-surface-variant truncate mt-0.5">{drug.generic}</p>
                    </div>
                    <span className="bg-primary/10 border border-primary/20 text-primary px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider whitespace-nowrap shrink-0">
                      {drug.class}
                    </span>
                  </div>

                  <div className="flex gap-1.5 items-center mt-3.5 flex-wrap">
                    <span className="material-symbols-outlined text-primary/70 text-[16px]">pets</span>
                    {drug.species.map(sp => (
                      <span key={sp} className="text-[9px] font-bold bg-surface-container text-on-surface-variant border border-outline-variant/30 px-2 py-0.5 rounded-md">
                        {sp}
                      </span>
                    ))}
                    {drug.manufacturer && (
                      <span className="text-[9px] font-bold bg-secondary/10 border border-secondary/15 text-secondary px-2 py-0.5 rounded-md ml-auto truncate max-w-[150px]">
                        {drug.manufacturer}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-surface-container-lowest/30 rounded-2xl border border-outline-variant/60">
              <span className="material-symbols-outlined text-on-surface-variant/40 text-[36px] mb-2 block">search_off</span>
              <p className="font-headline text-xs font-bold text-on-surface-variant">No medicines match "{query}"</p>
              <p className="font-body text-[10px] text-on-surface-variant/70 mt-0.5">Please check spelling or try another keyword.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
