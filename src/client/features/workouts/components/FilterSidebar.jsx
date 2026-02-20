import React from 'react';
import { 
  Dumbbell, 
  Flame, 
  Zap, 
  Activity, 
  LayoutGrid, 
  Move, 
  X,
  ChevronRight
} from 'lucide-react';
import { useTranslation } from "react-i18next";
import { cx } from "@/client/features/store/lib/helpers";
import { Button } from "@/shared/ui/shared/button";

const FilterSidebar = ({ selectedGoal, setSelectedGoal, isFilterActive, resetFilters }) => {
  const { t } = useTranslation();

  const CATEGORIES = [
    { id: "All", label: t("workouts.filter.all"), icon: <LayoutGrid size={20} /> },
    { id: "Building Muscle", label: t("workouts.filter.muscle"), icon: <Dumbbell size={20} /> },
    { id: "Fat Loss", label: t("workouts.filter.fat_loss"), icon: <Flame size={20} /> },
    { id: "Strength", label: t("workouts.filter.strength"), icon: <Zap size={20} /> },
    { id: "Endurance", label: t("workouts.filter.endurance"), icon: <Activity size={20} /> },
    { id: "Flexibility", label: t("workouts.filter.flexibility"), icon: <Move size={20} /> },
  ];

  return (
    <aside className="w-full h-fit space-y-12">
      {/* ✅ Glassmorphism Wrapper */}
      <div className="relative overflow-hidden rounded-[2rem] border border-zinc-200/60 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] backdrop-blur-2xl supports-[backdrop-filter]:bg-white/45 dark:supports-[backdrop-filter]:bg-white/[0.035] saturate-150 shadow-[0_30px_80px_-60px_rgba(0,0,0,0.35)]">
        {/* subtle glass shine */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-white/10 dark:from-white/[0.08] dark:to-white/[0.02]" />

        <div className="relative p-8">
          <div className="group">
            {/* HEADER */}
            <div className="flex items-end justify-between mb-8 overflow-hidden">
              <div className="space-y-1">
                <span className="text-[10px] font-black tracking-[0.3em] text-emerald-600 dark:text-accent uppercase">
                  {t("workouts.filter.step_01")}
                </span>
                <h3 className="text-3xl font-black italic tracking-tighter text-zinc-900 dark:text-white uppercase leading-none">
                  {t("workouts.filter.title")}
                </h3>
              </div>

              {isFilterActive && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="group/reset flex items-center gap-1.5 text-[10px] font-black tracking-widest text-red-500 hover:text-red-600 transition-all uppercase cursor-pointer"
                >
                  <X size={12} className="group-hover/reset:rotate-90 transition-transform" />
                  {t("workouts.filter.reset")}
                </button>
              )}
            </div>
            
            {/* CATEGORIES LIST */}
            <div className="flex flex-col space-y-1">
              {CATEGORIES.map((cat) => {
                const isActive = selectedGoal === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedGoal(cat.id)}
                    className={cx(
                      "group relative w-full flex items-center justify-between px-3 py-5 transition-all duration-300 border-b cursor-pointer rounded-xl",
                      "border-transparent",
                      isActive 
                        ? "bg-zinc-900/5 dark:bg-accent/5 border-zinc-900 dark:border-accent" 
                        : "hover:bg-gray-100/50 dark:hover:bg-white/5 hover:pl-6"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cx(
                        "w-11 h-11 rounded-full flex items-center justify-center transition-all duration-500",
                        isActive 
                          ? "bg-zinc-900 text-white dark:bg-accent dark:text-black scale-110 shadow-lg dark:shadow-accent/20" 
                          : "bg-gray-50 text-gray-400 dark:bg-zinc-900/50 dark:text-zinc-600 group-hover:scale-110 group-hover:bg-white dark:group-hover:bg-zinc-800"
                      )}>
                        {cat.icon}
                      </div>

                      <span className={cx(
                        "text-sm font-black uppercase tracking-tight transition-all duration-300",
                        isActive 
                          ? "text-zinc-900 dark:text-white" 
                          : "text-gray-400 dark:text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-zinc-300"
                      )}>
                        {cat.label}
                      </span>
                    </div>

                    <ChevronRight 
                      size={18} 
                      className={cx(
                        "transition-all duration-300",
                        isActive 
                          ? "opacity-100 translate-x-0 text-emerald-600 dark:text-accent" 
                          : "opacity-0 -translate-x-4 group-hover:opacity-30 group-hover:translate-x-[-4px]"
                      )} 
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* PRO TIP / UPSELL CARD */}
          <div className="pt-6">
            <div className="p-7 rounded-[2rem] bg-zinc-900 dark:bg-accent flex flex-col gap-5 shadow-2xl dark:shadow-[0_20px_50px_rgba(204,255,0,0.15)] relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 dark:bg-black/5 rounded-full -mr-10 -mt-10 blur-2xl" />
              
              <h4 className="text-white dark:text-black font-black italic text-xl leading-tight uppercase tracking-tighter">
                {t("workouts.filter.pro_tip_title")}
              </h4>
              <p className="text-white/60 dark:text-black/60 text-[11px] font-bold leading-relaxed uppercase tracking-wider">
                {t("workouts.filter.pro_tip_desc")}
              </p>
              <Button className="w-full bg-white dark:bg-black text-black dark:text-white font-black hover:scale-[1.02] transition-transform rounded-xl h-12 text-[10px] tracking-widest uppercase cursor-pointer">
                {t("workouts.filter.unlock_pro")}
              </Button>
            </div>
          </div>

        </div>
      </div>
    </aside>
  );
};

export default FilterSidebar;
