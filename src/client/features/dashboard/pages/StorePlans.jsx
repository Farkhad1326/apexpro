import React from "react";
import { ShoppingBag, PackageOpen, Zap } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ Tərcümə Hook-u

export default function StorePlans() {
  const { t } = useTranslation();

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* HEADER */}
      <div className="flex items-center gap-4 mb-8">
        <div className="h-12 w-12 rounded-2xl bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 flex items-center justify-center transition-colors shadow-sm dark:shadow-none">
          <ShoppingBag className="text-lime-600 dark:text-lime-400" size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white transition-colors">
            {t("dashboard.store.title")}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 font-mono transition-colors">
            {t("dashboard.store.subtitle")}
          </p>
        </div>
      </div>

      {/* PLACEHOLDER CARD (Gələcəkdə mini-store bura gələcək) */}
      <div className="rounded-3xl border border-zinc-200 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] backdrop-blur-xl p-10 flex flex-col items-center justify-center min-h-[400px] text-center shadow-sm dark:shadow-none transition-all relative overflow-hidden group">
        
        {/* Dekorativ Arxa Plan Parıltısı */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-lime-500/10 dark:bg-lime-400/5 rounded-full blur-3xl opacity-50 group-hover:opacity-100 transition-opacity pointer-events-none" />

        {/* Mərkəzi İkon */}
        <div className="relative z-10 w-20 h-20 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-full flex items-center justify-center mb-6 text-zinc-400 dark:text-zinc-600 group-hover:text-lime-600 dark:group-hover:text-lime-400 group-hover:border-lime-500/30 transition-all duration-500 shadow-inner">
          <PackageOpen size={32} />
          <div className="absolute -bottom-2 -right-2 bg-lime-500 dark:bg-lime-400 text-white dark:text-black p-1.5 rounded-full shadow-lg">
             <Zap size={14} className="fill-current" />
          </div>
        </div>

        <h3 className="relative z-10 text-xl font-black text-zinc-900 dark:text-white tracking-tight mb-2 transition-colors">
          {t("dashboard.store.coming_soon_title")}
        </h3>
        
        <p className="relative z-10 text-zinc-500 dark:text-zinc-400 max-w-md transition-colors">
          {t("dashboard.store.coming_soon_desc")}
        </p>

        <p className="relative z-10 mt-6 text-zinc-400 dark:text-zinc-600 text-[10px] font-mono uppercase tracking-widest px-4 py-2 bg-zinc-100 dark:bg-zinc-900/50 rounded-lg border border-zinc-200 dark:border-zinc-800 transition-colors">
          Status: 404_FIX // IN_DEVELOPMENT
        </p>
      </div>
      
    </div>
  );
}