import React from 'react';
import { useTranslation } from 'react-i18next'; // ✅ i18n inteqrasiyası
import { Activity, Target, Zap, Plus } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const ExerciseCard = ({ data, onClick }) => {
  const { t } = useTranslation();

  // ✅ i18n Keys üçün formatlaşdırma
  const difficultyKey = data.difficulty?.toLowerCase() || 'beginner';
  const targetKey = data.target?.toLowerCase().replace(/\s+/g, '_') || '';
  const bodyPartKey = data.bodyPart?.toLowerCase().replace(/\s+/g, '_') || '';
  const mechanicsKey = data.mechanics?.toLowerCase() || 'compound';

  return (
    <div 
      onClick={onClick}
      className={cx(
        "group relative flex flex-col transition-all duration-500 cursor-pointer overflow-hidden rounded-2xl border",
        // Light Mode
        "bg-white border-zinc-100 shadow-sm hover:shadow-2xl hover:border-zinc-300 hover:-translate-y-1.5",
        // Dark Mode
        "dark:bg-zinc-900 dark:border-zinc-800 dark:hover:border-accent dark:shadow-none"
      )}
    >
      {/* ================= VISUAL HUB ================= */}
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100 dark:bg-black">
        <img 
          src={data.image} 
          alt={data.name} 
          className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 scale-100 group-hover:scale-110 opacity-80 group-hover:opacity-100" 
        />
        
        {/* Difficulty Badge - Nike Style Overlay */}
        <div className="absolute top-4 left-4 z-10">
          <span className={cx(
            "px-3 py-1 text-[9px] font-black uppercase tracking-[0.2em] italic border-none",
            data.difficulty === "Beginner" ? "bg-emerald-500 text-white" : 
            data.difficulty === "Intermediate" ? "bg-accent text-black" : "bg-red-600 text-white"
          )}>
            {t(`exercises.card.levels.${difficultyKey}`, data.difficulty)}
          </span>
        </div>

        {/* Action Button - Floating Plus */}
        <div className="absolute bottom-4 right-4 translate-y-6 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 ease-out z-10">
          <div className="w-12 h-12 bg-zinc-900 dark:bg-accent text-white dark:text-black flex items-center justify-center rounded-xl shadow-xl">
            <Plus size={24} strokeWidth={3} />
          </div>
        </div>

        {/* Bottom Gradient for Text Contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </div>

      {/* ================= INFO HUB ================= */}
      <div className="p-6 flex flex-col flex-1">
        <div className="flex justify-between items-center mb-4">
          <span className="text-[10px] font-black text-emerald-600 dark:text-accent uppercase tracking-[0.3em]">
            {t(`exercises.filters.targets.${bodyPartKey}`, data.bodyPart)}
          </span>
          <div className="h-[2px] w-8 bg-zinc-100 dark:bg-zinc-800 group-hover:w-12 group-hover:bg-emerald-500 dark:group-hover:bg-accent transition-all duration-500" />
        </div>

        <h3 className="text-xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-[0.9] mb-8 group-hover:text-emerald-700 dark:group-hover:text-accent transition-colors">
          {data.name}
        </h3>

        {/* TECH SPECS - Perfectly Aligned */}
        <div className="mt-auto grid grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-5">
          <div className="flex items-center gap-2 min-w-0">
            <Target size={14} className="text-zinc-300 dark:text-zinc-600 shrink-0" />
            <span className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase truncate tracking-widest">
              {t(`builder.exercise.targets.${targetKey}`, data.target)}
            </span>
          </div>
          <div className="flex items-center gap-2 border-l border-zinc-100 dark:border-zinc-800 pl-4">
            <Zap size={14} className="text-zinc-300 dark:text-zinc-600 shrink-0" />
            <span className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
              {t(`exercises.filters.modality.${mechanicsKey}`, data.mechanics)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExerciseCard;