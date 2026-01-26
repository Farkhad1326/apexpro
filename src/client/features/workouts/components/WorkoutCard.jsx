// client/features/workouts/components/WorkoutCard.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Dumbbell, Bookmark, Check } from 'lucide-react';
import { useRoutine } from "@/client/model/RoutineContext";
import { cx } from "@/client/features/store/lib/helpers";

// Shadcn
import { Button } from "@/shared/ui/shared/button";
import { Badge } from "@/shared/ui/shared/badge";

const WorkoutCard = ({ data }) => {
  if (!data) return null;

  const { addRoutine, myRoutines } = useRoutine();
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

  return (
    <Link
      to={`/workouts/${id}`}
      className={cx(
        "group relative flex flex-col overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1",
        // Light
        "bg-white border-gray-200 shadow-sm hover:shadow-xl hover:border-gray-300",
        // Dark
        "dark:bg-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-700 dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)]"
      )}
    >
      
      {/* --- IMAGE SECTION --- */}
      <div className="relative h-64 w-full overflow-hidden">
        <img
          src={displayImage}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        
        {/* Gradient Overlay (Dark mode transition) */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Level Badge (Top Left) */}
        <div className="absolute top-4 left-4 z-10">
          <Badge className={cx("rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wider border-none shadow-sm", getLevelBadgeClass(meta.level))}>
            {meta.level}
          </Badge>
        </div>

        {/* Save Button (Top Right) */}
        <Button
          onClick={handleSave}
          variant="ghost"
          size="icon"
          className={cx(
            "absolute top-4 right-4 z-20 h-10 w-10 rounded-full backdrop-blur-md border transition-all duration-300 shadow-sm",
            isSaved
              ? "bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600 dark:bg-accent dark:text-black dark:border-accent"
              : "bg-white/90 text-zinc-900 border-transparent hover:bg-emerald-500 hover:text-white dark:bg-black/50 dark:text-white dark:hover:bg-accent dark:hover:text-black"
          )}
        >
          {isSaved ? <Check size={18} /> : <Bookmark size={18} />}
        </Button>
      </div>

      {/* --- CONTENT SECTION --- */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        
        {/* Goal Badge */}
        <div className="mb-3">
          <Badge variant="outline" className="rounded-md border-gray-200 text-gray-500 dark:border-zinc-700 dark:text-zinc-400 text-[10px] font-black uppercase tracking-widest">
            {meta.goal}
          </Badge>
        </div>

        {/* Title */}
        <h3 className="text-xl font-black leading-tight tracking-tight text-zinc-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors mb-1">
          {title}
        </h3>
        
        <p className="text-sm font-medium text-gray-400 dark:text-zinc-500 mb-6">
          by {meta.author}
        </p>

        {/* Footer Info */}
        <div className={cx(
            "mt-auto flex items-center justify-between border-t pt-4 text-sm font-bold",
            "border-gray-100 text-gray-500",
            "dark:border-zinc-800 dark:text-zinc-400"
        )}>
          <div className="flex items-center gap-1.5">
            <Clock size={16} className="text-emerald-500 dark:text-accent" />
            <span>{meta.days} Days/Week</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Dumbbell size={16} className="text-emerald-500 dark:text-accent" />
            <span>{meta.equipment}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

// Helper for Badge Colors
const getLevelBadgeClass = (level) => {
  const lower = level?.toLowerCase?.() || '';

  if (lower === 'beginner') {
    return 'bg-emerald-500 text-white dark:bg-emerald-600';
  }
  if (lower === 'intermediate') {
    return 'bg-yellow-500 text-white dark:bg-yellow-600';
  }
  if (lower === 'advanced') {
    return 'bg-red-500 text-white dark:bg-red-600';
  }
  return 'bg-gray-500 text-white';
};

export default WorkoutCard;