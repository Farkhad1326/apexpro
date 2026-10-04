import React from 'react';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';
import { Flame, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

const BodyHeatmap = () => {
  const { t } = useTranslation();
  const { heatmapData } = useTracker();

  // Son 20 həftə (təxminən 140 gün)
  const displayData = heatmapData ? heatmapData.slice(-140) : []; 

  const getColor = (level) => {
    // level undefined gələrsə hibrid boşluq rəngi
    if (level === undefined || level === null) return 'bg-zinc-100 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800';

    switch (level) {
      case 0: return 'bg-zinc-100 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800'; // Rest
      case 1: return 'bg-lime-200 dark:bg-lime-900 border-lime-300 dark:border-lime-800';      // Light
      case 2: return 'bg-lime-400 dark:bg-lime-700 border-lime-500 dark:border-lime-600';      // Moderate
      case 3: return 'bg-lime-500 dark:bg-lime-500 border-lime-600 dark:border-lime-400';      // Hard
      case 4: return 'bg-lime-600 dark:bg-lime-400 border-lime-700 dark:border-lime-300 shadow-[0_0_8px_rgba(163,230,53,0.4)] dark:shadow-[0_0_8px_rgba(163,230,53,0.6)]'; // Extreme
      default: return 'bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800';
    }
  };

  return (
    <div className="h-full flex flex-col p-6 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white/80 dark:bg-zinc-900/40 backdrop-blur-sm transition-all duration-300 shadow-sm dark:shadow-none">
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2 transition-colors">
            <Flame size={18} className="text-orange-500 fill-current" />
            {t("dashboard.progress.heatmap_title")}
          </h3>
          <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest transition-colors">
            {t("dashboard.progress.training_density")}
          </p>
        </div>
        <Info size={14} className="text-zinc-400 dark:text-zinc-600 cursor-pointer hover:text-zinc-900 dark:hover:text-white transition-colors" />
      </div>

      <div className="flex-1 flex items-center justify-center overflow-hidden">
        {/* Grid Flow Column: Həftənin günlərinə görə düzülüş */}
        <div className="grid grid-rows-7 grid-flow-col gap-1.5">
          {displayData.map((day, index) => (
            <div
              key={index}
              className={`w-3 h-3 rounded-[1px] border ${getColor(day.intensity)} transition-all hover:scale-150 cursor-pointer`}
              title={`${day.date} | Intensity: ${day.intensity}`}
            />
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-[10px] text-zinc-500 font-mono uppercase tracking-tighter">
        <span>{t("dashboard.progress.rest")}</span>
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"></div>
          <div className="w-2.5 h-2.5 bg-lime-200 dark:bg-lime-900 border border-lime-300 dark:border-lime-800"></div>
          <div className="w-2.5 h-2.5 bg-lime-400 dark:bg-lime-700 border border-lime-500 dark:border-lime-600"></div>
          <div className="w-2.5 h-2.5 bg-lime-600 dark:bg-lime-400 border border-lime-700 dark:border-lime-300"></div>
        </div>
        <span>{t("dashboard.progress.max")}</span>
      </div>
    </div>
  );
};

export default BodyHeatmap;