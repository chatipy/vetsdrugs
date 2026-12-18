import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDrugs, Drug } from '../utils/db';
import { useTheme } from '../components/ThemeProvider';

interface CategoryItem {
  id: string;
  name: string;
  classQuery: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  borderClass: string;
  description: string;
  badgeText: string;
}

export default function Categories() {
  const navigate = useNavigate();
  const { isDarkTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch drugs to compute category counts dynamically
  useEffect(() => {
    setLoading(true);
    getDrugs()
      .then((data) => {
        setDrugs(data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load drugs in categories', err);
        setLoading(false);
      });
  }, []);

  const getCount = (classQuery: string) => {
    return drugs.filter(d => d.class?.toLowerCase() === classQuery.toLowerCase()).length;
  };

  const categoriesList: CategoryItem[] = [
    {
      id: 'cat-1',
      name: 'Antibiotics',
      classQuery: 'Antibiotic',
      icon: 'microbiology',
      iconBg: 'bg-emerald-500/10 border-emerald-500/20',
      iconColor: 'text-emerald-400',
      borderClass: 'border-emerald-500/25',
      description: 'Broad and narrow-spectrum antibacterial agents for treating bacterial infections.',
      badgeText: 'Antibacterial'
    },
    {
      id: 'cat-2',
      name: 'NSAIDs & Analgesics',
      classQuery: 'NSAID',
      icon: 'healing',
      iconBg: 'bg-red-500/10 border-red-500/20',
      iconColor: 'text-red-400',
      borderClass: 'border-red-500/25',
      description: 'Non-steroidal anti-inflammatory drugs and therapeutic pain relief agents.',
      badgeText: 'Pain Relief'
    },
    {
      id: 'cat-3',
      name: 'Dewormers & Anthelmintics',
      classQuery: 'Anthelmintic',
      icon: 'bug_report',
      iconBg: 'bg-amber-500/10 border-amber-500/20',
      iconColor: 'text-amber-400',
      borderClass: 'border-amber-500/25',
      description: 'Medications for treating internal parasites, roundworms, tapeworms, and flukes.',
      badgeText: 'Antiparasitic'
    },
    {
      id: 'cat-4',
      name: 'Ectoparasiticides',
      classQuery: 'Ectoparasiticide',
      icon: 'pest_control',
      iconBg: 'bg-orange-500/10 border-orange-500/20',
      iconColor: 'text-orange-400',
      borderClass: 'border-orange-500/25',
      description: 'External parasite control for fleas, ticks, mites, and biting lice.',
      badgeText: 'External Parasite'
    },
    {
      id: 'cat-5',
      name: 'Infusions & Fluids',
      classQuery: 'Infusion',
      icon: 'water_drop',
      iconBg: 'bg-blue-500/10 border-blue-500/20',
      iconColor: 'text-blue-400',
      borderClass: 'border-blue-500/25',
      description: 'Intravenous fluids, fluid therapy electrolyte replacements, and support infusions.',
      badgeText: 'Supportive Care'
    },
    {
      id: 'cat-6',
      name: 'Sedatives & Anesthetics',
      classQuery: 'Sedative',
      icon: 'bedtime',
      iconBg: 'bg-purple-500/10 border-purple-500/20',
      iconColor: 'text-purple-400',
      borderClass: 'border-purple-500/25',
      description: 'Calming agents, sedatives, pre-anesthetics, and general anesthetics.',
      badgeText: 'Anesthetics'
    },
    {
      id: 'cat-7',
      name: 'Hormones & Endocrine',
      classQuery: 'Hormone',
      icon: 'opacity',
      iconBg: 'bg-pink-500/10 border-pink-500/20',
      iconColor: 'text-pink-400',
      borderClass: 'border-pink-500/25',
      description: 'Endocrine treatments including insulin, thyroid medication, and reproductive hormones.',
      badgeText: 'Endocrine'
    },
    {
      id: 'cat-8',
      name: 'Anesthetics (General)',
      classQuery: 'Anesthetic',
      icon: 'local_pharmacy',
      iconBg: 'bg-slate-500/10 border-slate-500/20',
      iconColor: 'text-slate-400',
      borderClass: 'border-slate-500/25',
      description: 'General surgical anesthetics and deep sedation agents for clinical veterinary surgeries.',
      badgeText: 'Surgical Anesthesia'
    },
    {
      id: 'cat-9',
      name: 'Veterinary Products',
      classQuery: 'Veterinary Product',
      icon: 'health_and_safety',
      iconBg: 'bg-cyan-500/10 border-cyan-500/20',
      iconColor: 'text-cyan-400',
      borderClass: 'border-cyan-500/25',
      description: 'Specialized clinical veterinary products, dermal ointments, and nutritional supplements.',
      badgeText: 'Clinical Product'
    }
  ];

  const filteredCategories = categoriesList.filter(cat => 
    cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cat.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cat.badgeText.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="pt-4 px-margin-mobile md:px-margin-tablet max-w-5xl mx-auto space-y-6 pb-24 animate-fade-in">
      {/* Home Navigation */}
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
        <h2 className="font-headline font-extrabold text-xl text-on-surface">Therapeutic Categories</h2>
        <p className="font-body text-xs text-on-surface-variant">Browse veterinary medications by clinical classification and pharmacological action.</p>
      </div>

      {/* Search Categories Input */}
      <div className="relative">
        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/70 text-[20px]">search</span>
        <input 
          type="text" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search drug categories..."
          className="w-full bg-surface-container-low border border-outline-variant rounded-xl py-3.5 pl-12 pr-4 focus:ring-1 focus:ring-primary focus:border-primary outline-none font-body text-sm font-semibold shadow-sm transition-all text-on-surface"
        />
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCategories.map((category) => {
          const drugCount = getCount(category.classQuery);

          return (
            <div 
              key={category.id}
              onClick={() => navigate(`/search?q=${encodeURIComponent(category.classQuery)}`)}
              className={`glass-panel border ${category.borderClass} p-5 rounded-2xl shadow-sm flex flex-col justify-between min-h-[200px] hover:shadow-md hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer group`}
            >
              <div className="flex justify-between items-start gap-4">
                <div className="flex flex-col gap-2">
                  <div className={`w-11 h-11 rounded-xl ${category.iconBg} border flex items-center justify-center group-hover:scale-105 transition-transform duration-300`}>
                    <span className={`material-symbols-outlined ${category.iconColor} text-[22px]`}>{category.icon}</span>
                  </div>
                  <h3 className="font-headline font-extrabold text-sm text-on-surface leading-snug mt-1">{category.name}</h3>
                  <p className="font-body text-[11px] text-on-surface-variant leading-relaxed opacity-95">{category.description}</p>
                </div>
                <span className="bg-primary/10 border border-primary/20 text-primary font-bold text-[10px] px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                  {loading ? '...' : `${drugCount} Meds`}
                </span>
              </div>
              
              <div className="flex items-center justify-between mt-5 pt-3 border-t border-outline-variant/30">
                <span className="text-[9px] font-bold text-on-surface-variant uppercase tracking-wider bg-surface-container px-2 py-0.5 rounded border border-outline-variant/30">
                  {category.badgeText}
                </span>
                <div className="flex items-center gap-0.5 text-primary text-xs font-bold group-hover:translate-x-0.5 transition-transform">
                  <span>Explore</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </div>
              </div>
            </div>
          );
        })}

        {filteredCategories.length === 0 && (
          <div className="col-span-full py-16 text-center text-on-surface-variant bg-surface-container-lowest/30 border border-outline-variant/60 rounded-2xl">
            <span className="material-symbols-outlined text-[36px] mb-2 text-on-surface-variant/40">category</span>
            <p className="font-headline text-xs font-bold text-on-surface-variant">No matching drug categories found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
