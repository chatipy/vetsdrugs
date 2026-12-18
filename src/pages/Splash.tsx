import React from 'react';
import iconImage from '../assets/vetsdrugs_icon.png';

export default function Splash() {
  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col items-center justify-between py-12 px-6 relative overflow-hidden transition-colors duration-300">
      {/* Dynamic Background Blurs */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute top-[-10%] left-[-10%] w-[55%] h-[55%] bg-primary/10 rounded-full blur-[130px] animate-pulse-glow"></div>
        <div className="absolute bottom-[10%] right-[-5%] w-[45%] h-[45%] bg-secondary/10 rounded-full blur-[130px] animate-pulse-glow" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md z-10 animate-fade-in">
        <div className="mb-6 w-24 h-24 rounded-2xl overflow-hidden shadow-xl shadow-primary/10 border border-outline/20 flex items-center justify-center transition-all bg-white/5 hover:scale-105 duration-300">
          <img 
            src={iconImage} 
            alt="VetsDrugs App Icon" 
            className="w-full h-full object-cover" 
          />
        </div>
        <h1 className="font-headline text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-on-surface via-primary to-secondary tracking-tight">
          VetsDrugs
        </h1>
        <p className="font-body text-sm font-semibold text-on-surface-variant mt-1.5 opacity-85">
          Professional Veterinary Pharmacology
        </p>
      </div>

      {/* Progress Bar & Database Status */}
      <div className="w-full max-w-[220px] flex flex-col items-center gap-2.5 z-10 mb-12 animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <div className="w-full h-1 bg-surface-container-high rounded-full overflow-hidden border border-outline-variant/30 relative">
          <div className="h-full bg-gradient-to-r from-primary to-secondary rounded-full absolute left-0 top-0 w-2/5 animate-[shimmer_1.8s_infinite_ease-in-out]"></div>
        </div>
        <span className="font-body text-[10px] font-bold text-on-surface-variant tracking-wider uppercase opacity-75">
          Initialising Database
        </span>
      </div>
    </div>
  );
}
