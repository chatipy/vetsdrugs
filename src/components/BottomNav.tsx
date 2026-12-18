import React from 'react';
import { NavLink } from 'react-router-dom';

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center h-20 pb-safe px-2 border-t md:hidden bg-surface-container-low/80 backdrop-blur-xl border-outline-variant/60 text-on-surface transition-all duration-300 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
      {/* Home */}
      <NavLink
        to="/home"
        className="flex flex-1 min-w-0 flex-col items-center justify-center h-full transition-all duration-200 active:scale-95 group"
      >
        {({ isActive }) => (
          <>
            <div className={`w-12 h-8 rounded-full flex items-center justify-center transition-all duration-250 ${
              isActive 
                ? 'bg-primary text-on-primary shadow-sm shadow-primary/20 border border-primary/30' 
                : 'text-on-surface-variant hover:bg-on-surface/5'
            }`}>
              <span className="material-symbols-outlined font-semibold text-[21px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>grid_view</span>
            </div>
            <span className={`text-[10px] font-bold tracking-tight mt-1 transition-colors duration-200 ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`}>Home</span>
          </>
        )}
      </NavLink>

      {/* Search */}
      <NavLink
        to="/search"
        className="flex flex-1 min-w-0 flex-col items-center justify-center h-full transition-all duration-200 active:scale-95 group"
      >
        {({ isActive }) => (
          <>
            <div className={`w-12 h-8 rounded-full flex items-center justify-center transition-all duration-250 ${
              isActive 
                ? 'bg-primary text-on-primary shadow-sm shadow-primary/20 border border-primary/30' 
                : 'text-on-surface-variant hover:bg-on-surface/5'
            }`}>
              <span className="material-symbols-outlined font-semibold text-[21px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>search</span>
            </div>
            <span className={`text-[10px] font-bold tracking-tight mt-1 transition-colors duration-200 ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`}>Search</span>
          </>
        )}
      </NavLink>

      {/* Dose Calculator */}
      <NavLink
        to="/calculator"
        className="flex flex-1 min-w-0 flex-col items-center justify-center h-full transition-all duration-200 active:scale-95 group"
      >
        {({ isActive }) => (
          <>
            <div className={`w-12 h-8 rounded-full flex items-center justify-center transition-all duration-250 ${
              isActive 
                ? 'bg-primary text-on-primary shadow-sm shadow-primary/20 border border-primary/30' 
                : 'text-on-surface-variant hover:bg-on-surface/5'
            }`}>
              <span className="material-symbols-outlined font-semibold text-[21px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>calculate</span>
            </div>
            <span className={`text-[10px] font-bold tracking-tight mt-1 transition-colors duration-200 ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`}>Dose Calc</span>
          </>
        )}
      </NavLink>

      {/* Categories */}
      <NavLink
        to="/categories"
        className="flex flex-1 min-w-0 flex-col items-center justify-center h-full transition-all duration-200 active:scale-95 group"
      >
        {({ isActive }) => (
          <>
            <div className={`w-12 h-8 rounded-full flex items-center justify-center transition-all duration-250 ${
              isActive 
                ? 'bg-primary text-on-primary shadow-sm shadow-primary/20 border border-primary/30' 
                : 'text-on-surface-variant hover:bg-on-surface/5'
            }`}>
              <span className="material-symbols-outlined font-semibold text-[21px]" style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}>category</span>
            </div>
            <span className={`text-[10px] font-bold tracking-tight mt-1 transition-colors duration-200 ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`}>Categories</span>
          </>
        )}
      </NavLink>
    </nav>
  );
}
