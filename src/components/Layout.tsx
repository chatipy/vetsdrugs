import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AppLogo } from './AppLogo';
import { BottomNav } from './BottomNav';
import { useTheme } from './ThemeProvider';

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDarkTheme, toggleTheme } = useTheme();

  // Show "back" button on specific pages like DrugDetails
  const showBack = location.pathname.startsWith('/drugs/');

  // Exclude header on Home screen since it defines its own detailed dashboard
  const hideHeader = ['/home', '/'].includes(location.pathname);

  return (
    <div className="min-h-screen pb-24 md:pb-6 overflow-x-hidden relative flex flex-col">
      {/* Decorative Gradient Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute top-[-10%] left-[-10%] w-[55%] h-[55%] bg-primary/8 rounded-full blur-[140px] animate-pulse-glow"></div>
        <div className="absolute bottom-[5%] right-[-5%] w-[45%] h-[45%] bg-secondary/8 rounded-full blur-[140px] animate-pulse-glow" style={{ animationDelay: '1.2s' }}></div>
      </div>

      {/* Top App Bar */}
      {!hideHeader && (
        <header className="fixed top-0 w-full z-50 bg-surface-container-low/85 backdrop-blur-xl border-b border-outline-variant/60 flex items-center justify-between px-6 h-16 shadow-sm transition-colors duration-300">
          <div className="flex items-center gap-sm">
            {showBack ? (
              <button 
                onClick={() => navigate(-1)} 
                className="p-2 active:scale-95 transition-transform duration-150 rounded-full hover:bg-on-surface/5 text-primary flex items-center justify-center cursor-pointer"
                title="Go Back"
              >
                <span className="material-symbols-outlined font-semibold text-[22px]">arrow_back</span>
              </button>
            ) : (
              <AppLogo
                imageClassName="h-8 w-8 rounded-lg shadow-md shadow-primary/10"
                titleClassName="font-headline font-bold text-base tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-on-surface to-on-surface-variant"
              />
            )}
            {showBack && (
              <h1 className="font-headline font-bold text-sm tracking-tight text-on-surface ml-1">
                VetsDrugs Details
              </h1>
            )}
          </div>

          {/* Theme Switcher Toggle */}
          <div className="flex items-center gap-initial">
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
      )}

      {/* Main Content Area */}
      <div className={`relative z-10 flex-1 flex flex-col ${!hideHeader ? 'pt-20' : ''}`}>
        <main className="flex-1">
          <Outlet />
        </main>
        
        {/* Legal Disclaimer Box */}
        {true && (
          <div className="px-margin-mobile md:px-0 w-full">
            <div className={`mx-auto max-w-[480px] mt-8 mb-20 md:mb-6 p-4 rounded-2xl border text-[11px] leading-relaxed flex gap-3 transition-all duration-300 glass-panel ${
              isDarkTheme
                ? 'bg-amber-950/10 border-amber-500/20 text-amber-200'
                : 'bg-amber-50/70 border-amber-600/15 text-amber-900'
            }`}>
              <span className={`material-symbols-outlined text-[18px] shrink-0 ${isDarkTheme ? 'text-amber-400' : 'text-amber-600'}`}>gavel</span>
              <div className="space-y-1 w-full">
                <span className={`font-bold uppercase tracking-wider text-[10px] block ${isDarkTheme ? 'text-amber-100' : 'text-amber-800'}`}>Medical Disclaimer</span>
                <p className="font-semibold opacity-90">
                  The drug information in this app is compiled from pharmaceutical company literature and references. Despite care, errors in dose, duration, or administration may exist. Always verify details with official product inserts and consult a registered veterinarian before clinical use.
                </p>
                <p className="opacity-75">
                  This app is for informational purposes only. Use of this information is at your own risk.
                </p>
                <div className={`pt-2 border-t mt-2 flex justify-between items-center text-[10px] opacity-80 ${
                  isDarkTheme ? 'border-amber-500/20' : 'border-amber-600/15'
                }`}>
                  <span>VetsDrugs Tools</span>
                  <button 
                    type="button"
                    onClick={() => navigate('/privacy-policy')} 
                    className="underline cursor-pointer font-bold hover:opacity-85 transition-opacity"
                  >
                    Privacy Policy
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Nav for Mobile */}
      <BottomNav />
    </div>
  );
}
