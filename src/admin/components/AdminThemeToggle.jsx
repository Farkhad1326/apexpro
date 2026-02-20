import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

// Sənin PreferencesProvider-dən gələn hook-u import edirik
import { usePreferences } from '@/client/providers/PreferencesProvider'; 

const AdminThemeToggle = () => {
  // Provider-dən tema məlumatlarını çəkirik (adların uyğunluğuna diqqət et)
  const { theme, toggleTheme } = usePreferences(); 

  return (
    <button
      onClick={toggleTheme}
      className="w-full flex items-center justify-between px-6 py-4 border-t border-b border-zinc-200 dark:border-zinc-900 bg-white dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 hover:text-accent dark:hover:text-accent transition-all rounded-none group"
    >
      <div className="flex items-center gap-4">
        {theme === 'dark' ? (
          <Sun size={18} className="text-accent group-hover:rotate-90 transition-transform duration-500" />
        ) : (
          <Moon size={18} className="group-hover:-rotate-12 transition-transform duration-500" />
        )}
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
          {theme === 'dark' ? 'Light_Mode' : 'Dark_Mode'}
        </span>
      </div>
      
      {/* Taktiki Status İndikatoru */}
      <div className={cx(
        "w-2 h-2 rounded-none transition-colors duration-500",
        theme === 'dark' ? "bg-accent shadow-[0_0_8px_#D4F458]" : "bg-zinc-300 dark:bg-zinc-700"
      )} />
    </button>
  );
};

export default AdminThemeToggle;