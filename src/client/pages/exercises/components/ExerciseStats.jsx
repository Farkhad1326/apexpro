import React from 'react';
import { useTranslation } from 'react-i18next'; // ✅ i18n inteqrasiyası
import { Database, Activity, Cpu, Layers } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const StatLine = ({ label, value, subValue, colorClass }) => (
  <div className="flex justify-between items-end mb-4 group">
    <div>
      <p className="text-[9px] font-black text-zinc-400 dark:text-zinc-600 uppercase tracking-widest mb-1 flex items-center gap-2">
        <span className={cx("w-1 h-1 rounded-full", colorClass || "bg-zinc-300 dark:bg-zinc-800")} />
        {label}
      </p>
      <p className="text-xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-none">
        {value}
      </p>
    </div>
    {subValue && (
      <span className="text-[10px] font-mono font-bold text-zinc-300 dark:text-zinc-700 mb-0.5 uppercase">
        {subValue}
      </span>
    )}
  </div>
);

const ExerciseStats = ({ total, filtered, isFilterActive }) => {
  const { t } = useTranslation(); // ✅ Hook
  
  // Filtrləmə faizini hesablayaq
  const matchPercentage = total > 0 ? Math.round((filtered / total) * 100) : 0;

  return (
    <div className="mt-12 p-8 bg-white dark:bg-zinc-900/30 border border-zinc-100 dark:border-zinc-900 relative overflow-hidden group rounded-2xl">
      
      {/* Decorative Corner */}
      <div className="absolute top-0 right-0 w-8 h-8 border-t border-r border-zinc-200 dark:border-zinc-800 transition-colors group-hover:border-accent" />

      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Cpu size={16} className="text-accent animate-pulse" />
        <h5 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-900 dark:text-white">
          {t("exercises.stats.title")}
        </h5>
      </div>

      <div className="space-y-6">
        {/* Database Total */}
        <StatLine 
          label={t("exercises.stats.total_label")} 
          value={total} 
          subValue={t("exercises.stats.status_stable")} 
        />

        {/* Filtered Results */}
        <StatLine 
          label={t("exercises.stats.detected_label")} 
          value={filtered} 
          subValue={isFilterActive ? t("exercises.stats.status_filter_on") : t("exercises.stats.status_standby")}
          colorClass={isFilterActive ? "bg-accent" : "bg-zinc-800"}
        />

        {/* Matching Bar */}
        <div className="pt-2">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[9px] font-black text-zinc-400 dark:text-zinc-600 uppercase tracking-widest flex items-center gap-2">
              <Layers size={10} /> {t("exercises.stats.sync_efficiency")}
            </span>
            <span className="text-[10px] font-mono font-black text-accent">{matchPercentage}%</span>
          </div>
          <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-none overflow-hidden">
            <div 
              className="h-full bg-accent transition-all duration-1000 ease-out shadow-[0_0_10px_#D4F458]"
              style={{ width: `${matchPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer Meta */}
      <div className="mt-8 pt-6 border-t border-zinc-50 dark:border-zinc-800/50 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[8px] font-mono text-zinc-300 dark:text-zinc-700 uppercase tracking-widest">
          <span>{t("exercises.stats.module_info")}</span>
          <span>{t("exercises.stats.latency_info")}</span>
        </div>
        <div className="flex items-center gap-2">
          <Activity size={10} className="text-accent/50" />
          <span className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-tighter italic">
            {t("exercises.stats.interface_engaged")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ExerciseStats;