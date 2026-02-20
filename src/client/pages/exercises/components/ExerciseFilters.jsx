import React from 'react';
import { Target, Dumbbell, Settings2, Shield, X } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { cx } from "@/client/features/store/lib/helpers";

const FilterGroup = ({ label, icon: Icon, options, selectedValue, onSelect, i18nPath, action }) => {
  const { t } = useTranslation();
  
  return (
    <div className="mb-10 group/section">
      {/* Group Header - Nike Style + Reset Action */}
      <div className="flex items-center justify-between mb-6 overflow-hidden">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-zinc-100 dark:bg-zinc-900 rounded-lg text-emerald-600 dark:text-accent">
            <Icon size={14} strokeWidth={3} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 dark:text-zinc-600 group-hover/section:text-zinc-900 dark:group-hover/section:text-white transition-colors">
            {label}
          </span>
        </div>
        
        {/* ✅ RESET BUTTON HERE */}
        {action && (
          <div className="animate-in fade-in slide-in-from-right-2">
            {action}
          </div>
        )}
      </div>

      <div className="flex flex-col space-y-1">
        {options.map((opt) => {
          const isActive = selectedValue === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => onSelect(opt.id)}
              className={cx(
                "group/btn text-left py-3 px-4 text-[11px] font-black uppercase tracking-widest transition-all relative flex items-center justify-between cursor-pointer rounded-xl",
                isActive 
                  ? "text-zinc-900 dark:text-white bg-zinc-100 dark:bg-accent/10" 
                  : "text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/5"
              )}
            >
              <span className={cx(
                "transition-transform duration-300",
                isActive ? "translate-x-1" : "group-hover/btn:translate-x-1"
              )}>
                {t(`${i18nPath}.${opt.id.toLowerCase().replace(/\s+/g, '_')}`, opt.label)}
              </span>

              {isActive && (
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-accent shadow-[0_0_8px_#ccff00]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const ExerciseFilters = ({ filters, setFilters, stats, isFilterActive, resetFilters }) => {
  const { t } = useTranslation();

  const TARGETS = [
    { id: "All", label: "All" }, { id: "Chest", label: "Chest" },
    { id: "Back", label: "Back" }, { id: "Legs", label: "Legs" },
    { id: "Shoulders", label: "Shoulders" }, { id: "Arms", label: "Arms" },
    { id: "Core", label: "Core" }, { id: "Cardio", label: "Cardio" }
  ];

  const EQUIPMENT = [
    { id: "All", label: "All" }, { id: "Barbell", label: "Barbell" },
    { id: "Dumbbell", label: "Dumbbell" }, { id: "Cables", label: "Cables" },
    { id: "Machine", label: "Machine" }, { id: "Bodyweight", label: "Bodyweight" }
  ];

  const MODALITY = [
    { id: "All", label: "All" }, { id: "Compound", label: "Compound" },
    { id: "Isolation", label: "Isolation" }
  ];

  return (
    <aside
      className={cx(
        // ✅ Sticky: mobile + desktop
        "w-full h-fit space-y-2 lg:pr-12 lg:border-r border-emerald-500/10 dark:border-accent/5",
        // your existing separation on desktop
        "lg:pr-12 lg:border-r border-emerald-500/10 dark:border-accent/5"
      )}
    >
      {/* ✅ Glassmorphism wrapper (background for filter panel) */}
      <div className="relative overflow-hidden rounded-[2rem] border border-zinc-200/60 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] backdrop-blur-2xl supports-[backdrop-filter]:bg-white/45 dark:supports-[backdrop-filter]:bg-white/[0.035] saturate-150 shadow-[0_30px_80px_-60px_rgba(0,0,0,0.35)]">
        {/* subtle glass shine */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-white/10 dark:from-white/[0.08] dark:to-white/[0.02]" />
        
        <div className="relative p-8 space-y-2">
          {/* --- SIMPLIFIED HEADER --- */}
          <div className="flex items-end justify-between mb-10 pb-4 border-b-2 border-zinc-100/80 dark:border-zinc-900/80">
            <div className="space-y-1">
              <span className="text-[9px] font-black tracking-[0.4em] text-emerald-600 dark:text-accent uppercase">
                {t("exercises.filters.system_prefix")}
              </span>
              <h3 className="text-2xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white">
                {t("exercises.filters.title")}
              </h3>
            </div>
          </div>

          {/* --- TARGET GROUP WITH PULSING RESET --- */}
          <FilterGroup 
            label={t("exercises.filters.group_target")} 
            icon={Target}
            options={TARGETS}
            i18nPath="exercises.filters.targets"
            selectedValue={filters.bodyPart}
            onSelect={(val) => setFilters(prev => ({ ...prev, bodyPart: val }))}
            action={isFilterActive && (
              <button 
                onClick={resetFilters}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all duration-300 cursor-pointer group/reset shadow-sm shadow-red-500/10"
              >
                {/* ✅ PULSE EFFECT POINT */}
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500 group-hover/reset:bg-white"></span>
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest">{t("exercises.filters.reset")}</span>
                <X size={10} strokeWidth={4} className="group-hover/reset:rotate-90 transition-transform" />
              </button>
            )}
          />

          <FilterGroup 
            label={t("exercises.filters.group_equipment")} 
            icon={Dumbbell}
            options={EQUIPMENT}
            i18nPath="exercises.filters.equipment"
            selectedValue={filters.equipment}
            onSelect={(val) => setFilters(prev => ({ ...prev, equipment: val }))}
          />

          <FilterGroup 
            label={t("exercises.filters.group_modality")} 
            icon={Shield}
            options={MODALITY}
            i18nPath="exercises.filters.modality"
            selectedValue={filters.mechanics}
            onSelect={(val) => setFilters(prev => ({ ...prev, mechanics: val }))}
          />
          
          {/* --- STATUS FOOTER --- */}
          <div className="mt-12 p-6 bg-zinc-900/95 rounded-[1.5rem] relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-white group-hover:rotate-12 transition-transform">
              <Settings2 size={40} />
            </div>
            <div className="relative z-10 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <p className="font-mono text-[9px] text-zinc-400 uppercase tracking-widest">
                  {t("exercises.filters.status_label")}: <span className="text-white">OPTIMAL</span>
                </p>
              </div>
              <p className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest leading-relaxed">
                {t("exercises.filters.sync_label")}: <span className="text-accent">{stats.total} UNITS</span> <br/>
                {t("exercises.filters.mode_label")}: {isFilterActive ? <span className="text-orange-400">FILTER_ACTIVE</span> : 'STANDBY'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default ExerciseFilters;
