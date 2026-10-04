import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Dumbbell, Bookmark, Check, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ i18n inteqrasiyası
import { useRoutine } from "@/app/providers/RoutineContext";
import { cx } from "@/shared/lib/helpers";

const WorkoutCard = ({ data }) => {
  const { t } = useTranslation();
  const { addRoutine, myRoutines } = useRoutine();

  if (!data) return null;

  const { id, title, thumbnail, image, meta } = data;
  const displayImage = thumbnail || image;

  const isSaved = myRoutines.some(routine => routine.id === id);

  const handleSave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSaved) {
      addRoutine(data);
    }
  };

  // ✅ Dinamik dəyərlər üçün i18n açarlarının yaradılması
  const levelKey = meta.level?.trim().toLowerCase() || 'beginner';
  const rawGoalKey = meta.goal?.trim().toLowerCase().replace(/\s+/g, '_') || '';
  const goalKey = rawGoalKey === 'muscle_gain' ? 'building_muscle' : rawGoalKey;
  const rawEquipmentKey = meta.equipment?.trim().toLowerCase().replace(/\s+/g, '_') || '';
  const equipmentKey =
    rawEquipmentKey === 'bodyweight_only'
      ? 'bodyweight'
      : rawEquipmentKey === 'none'
      ? 'no_equipment'
      : rawEquipmentKey === 'dumbbell'
      ? 'dumbbells'
      : rawEquipmentKey;

  return (
    <Link
      to={`/workouts/${id}`}
      className={cx(
        "group relative flex flex-col overflow-hidden rounded-[2rem] transition-all duration-500 cursor-pointer",
        "hover:-translate-y-2",
        // Light Theme
        "bg-white border border-gray-200 shadow-sm hover:shadow-2xl hover:border-zinc-900",
        // Dark Theme
        "dark:bg-[#121212] dark:border-white/5 dark:hover:border-accent/50 dark:hover:shadow-[0_20px_40px_rgba(204,255,0,0.1)]"
      )}
    >
      
      {/* ================= IMAGE SECTION ================= */}
      <div className="relative h-[280px] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
        <img
          src={displayImage}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          loading="lazy"
        />
        
        {/* Aggressive Dark Gradient for Text/Badge Pop */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />

        {/* --- Level Badge (Top Left) --- */}
        <div className="absolute top-5 left-5 z-10 flex items-center gap-2">
          <div className={cx(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border shadow-lg",
            getLevelBadgeStyle(levelKey)
          )}>
            <Zap size={12} className={cx("fill-current", levelKey === 'advanced' ? "animate-pulse" : "")} />
            <span className="text-[10px] font-black uppercase tracking-widest">
              {t(`workouts.card.levels.${levelKey}`, meta.level)}
            </span>
          </div>
        </div>

        {/* --- Save Button (Top Right) --- */}
        <button
          onClick={handleSave}
          className={cx(
            "absolute top-5 right-5 z-20 h-11 w-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-300 shadow-lg cursor-pointer",
            isSaved
              ? "bg-emerald-500 text-white hover:bg-emerald-600 dark:bg-accent dark:text-black hover:scale-110"
              : "bg-black/30 text-white border border-white/20 hover:bg-white hover:text-black hover:scale-110"
          )}
        >
          {isSaved ? <Check size={18} strokeWidth={3} /> : <Bookmark size={18} strokeWidth={2.5} />}
        </button>

        {/* Goal Overlay (Bottom Left inside Image) */}
        <div className="absolute bottom-4 left-5 z-10">
          <span className="text-[10px] font-black tracking-[0.2em] text-white/90 uppercase drop-shadow-md">
            {t("workouts.card.target")}: <span className="text-emerald-400 dark:text-accent">
              {/* Datadan gələn dəyəri tərcümə et, tapmasa özünü yaz */}
              {t(`workouts.card.goals.${goalKey}`, meta.goal)}
            </span>
          </span>
        </div>
      </div>

      {/* ================= CONTENT SECTION ================= */}
      <div className="flex flex-1 flex-col p-6">
        
        {/* Title */}
        <h3 className="text-2xl font-black italic uppercase leading-[1.1] tracking-tighter text-zinc-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors mb-2 line-clamp-2">
          {title}
        </h3>
        
        {/* Author */}
        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-6">
          {t("workouts.card.by")} <span className="text-zinc-700 dark:text-zinc-300">{meta.author}</span>
        </p>

        {/* Footer Metrics */}
        <div className={cx(
            "mt-auto grid grid-cols-2 gap-4 border-t pt-5",
            "border-gray-100 dark:border-white/5"
        )}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gray-50 dark:bg-white/5 flex items-center justify-center text-zinc-900 dark:text-white group-hover:bg-emerald-50 dark:group-hover:bg-accent/10 transition-colors">
              <Clock size={14} className="group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors" />
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">{t("workouts.card.frequency")}</span>
              <span className="text-xs font-black text-zinc-900 dark:text-white uppercase">{meta.days} {t("workouts.card.days_week")}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gray-50 dark:bg-white/5 flex items-center justify-center text-zinc-900 dark:text-white group-hover:bg-emerald-50 dark:group-hover:bg-accent/10 transition-colors">
              <Dumbbell size={14} className="group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[9px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">{t("workouts.card.gear")}</span>
              <span className="text-xs font-black text-zinc-900 dark:text-white uppercase truncate" title={meta.equipment}>
                {/* Datadan gələn avadanlığı tərcümə et */}
                {t(`workouts.card.equipment.${equipmentKey}`, meta.equipment)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

// --- Helper for Tech-Spec Badge Colors ---
const getLevelBadgeStyle = (level) => {
  if (level === 'beginner') {
    return 'bg-emerald-500/90 text-white border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30';
  }
  if (level === 'intermediate') {
    return 'bg-amber-500/90 text-white border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30';
  }
  if (level === 'advanced') {
    return 'bg-rose-600/90 text-white border-rose-500/50 dark:bg-rose-500/20 dark:text-rose-400 dark:border-rose-500/30';
  }
  return 'bg-black/50 text-white border-white/20';
};

export default WorkoutCard;