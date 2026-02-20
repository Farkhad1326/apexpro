import React, { useState } from 'react';
import { Settings, Palette, Globe, Sun, Moon, Check } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

// Sənin Theme Hook-un
import { usePreferences } from '@/client/providers/PreferencesProvider'; 

const AdminSettings = () => {
  const { theme, toggleTheme } = usePreferences();
  // Gələcək dil funksionallığı üçün müvəqqəti state (Sonra bunu da context-ə bağlayarsan)
  const [language, setLanguage] = useState('EN'); 

  return (
    <div className="space-y-10 pb-20">
      
      {/* --- HEADER --- */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 dark:border-zinc-900 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2 animate-in fade-in slide-in-from-left-4">
            <span className="h-[2px] w-8 bg-accent" />
            <span className="font-mono text-[10px] font-bold text-accent uppercase tracking-widest">
              /// SYSTEM_CONFIGURATION
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white">
            Settings_Panel
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* --- LEFT COLUMN: SETTINGS MENU --- */}
        <div className="lg:col-span-3 space-y-2">
          <button className="w-full flex items-center gap-3 px-6 py-4 border-l-4 border-accent bg-zinc-100 dark:bg-zinc-900/50 text-zinc-900 dark:text-white font-bold uppercase text-xs tracking-widest transition-all">
            <Palette size={16} className="text-accent" /> Interface
          </button>
          <button className="w-full flex items-center gap-3 px-6 py-4 border-l-4 border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/30 font-bold uppercase text-xs tracking-widest transition-all">
            <Globe size={16} /> Localization
          </button>
          {/* Gələcəkdə bura Security, Notifications kimi tablar gələ bilər */}
        </div>

        {/* --- RIGHT COLUMN: CONFIGURATION CARDS --- */}
        <div className="lg:col-span-9 space-y-8">
          
          {/* 1. INTERFACE APPEARANCE (THEME) */}
          <div className="border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-950 p-8 md:p-10">
            <div className="flex items-center gap-3 mb-8">
              <Palette size={20} className="text-accent" />
              <h2 className="text-xl font-black italic uppercase tracking-tighter">Interface_Appearance</h2>
            </div>
            
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest mb-6">
              Select the operational theme for the Command Center.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Light Mode Option */}
              <button 
                onClick={() => theme === 'dark' && toggleTheme()}
                className={cx(
                  "relative flex items-center justify-between p-6 border transition-all duration-300 rounded-none group",
                  theme === 'light' 
                    ? "border-accent bg-zinc-50 dark:bg-accent/5" 
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 bg-transparent"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cx(
                    "w-10 h-10 flex items-center justify-center transition-colors",
                    theme === 'light' ? "bg-accent text-black" : "bg-zinc-100 dark:bg-zinc-900 text-zinc-500"
                  )}>
                    <Sun size={20} />
                  </div>
                  <div className="text-left">
                    <p className={cx("font-black uppercase tracking-widest text-sm", theme === 'light' ? "text-zinc-900 dark:text-white" : "text-zinc-500")}>
                      Light_Mode
                    </p>
                    <p className="font-mono text-[9px] text-zinc-400 tracking-widest mt-1">STANDARD_VISIBILITY</p>
                  </div>
                </div>
                {theme === 'light' && <Check size={20} className="text-accent absolute right-6" />}
              </button>

              {/* Dark Mode Option */}
              <button 
                onClick={() => theme === 'light' && toggleTheme()}
                className={cx(
                  "relative flex items-center justify-between p-6 border transition-all duration-300 rounded-none group",
                  theme === 'dark' 
                    ? "border-accent bg-zinc-900/50" 
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 bg-transparent"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cx(
                    "w-10 h-10 flex items-center justify-center transition-colors",
                    theme === 'dark' ? "bg-accent text-black shadow-[0_0_15px_#D4F458]" : "bg-zinc-100 dark:bg-zinc-900 text-zinc-500"
                  )}>
                    <Moon size={20} />
                  </div>
                  <div className="text-left">
                    <p className={cx("font-black uppercase tracking-widest text-sm", theme === 'dark' ? "text-white" : "text-zinc-500")}>
                      Dark_Mode
                    </p>
                    <p className="font-mono text-[9px] text-zinc-400 tracking-widest mt-1">TACTICAL_STEALTH</p>
                  </div>
                </div>
                {theme === 'dark' && <Check size={20} className="text-accent absolute right-6" />}
              </button>
            </div>
          </div>

          {/* 2. LOCALIZATION (LANGUAGE) */}
          <div className="border border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-950 p-8 md:p-10">
            <div className="flex items-center gap-3 mb-8">
              <Globe size={20} className="text-accent" />
              <h2 className="text-xl font-black italic uppercase tracking-tighter">Localization_Directive</h2>
            </div>
            
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest mb-6">
              Set the primary language for the system interface.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {['EN', 'AZ'].map((lang) => (
                <button 
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={cx(
                    "relative flex items-center justify-between p-6 border transition-all duration-300 rounded-none",
                    language === lang 
                      ? "border-accent bg-zinc-50 dark:bg-accent/5" 
                      : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 bg-transparent"
                  )}
                >
                  <div className="text-left">
                    <p className={cx("font-black uppercase tracking-widest text-sm", language === lang ? "text-zinc-900 dark:text-white" : "text-zinc-500")}>
                      {lang === 'EN' ? 'English (US)' : 'Azərbaycan (AZ)'}
                    </p>
                    <p className="font-mono text-[9px] text-zinc-400 tracking-widest mt-1">
                      {lang === 'EN' ? 'GLOBAL_STANDARD' : 'LOCAL_REGION'}
                    </p>
                  </div>
                  {language === lang && <Check size={20} className="text-accent absolute right-6" />}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default AdminSettings;