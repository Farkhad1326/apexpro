// client/features/workouts/components/FilterSidebar.jsx

import React from 'react';
import { 
  Dumbbell, 
  Flame, 
  Zap, 
  Activity, 
  LayoutGrid, 
  Move, 
  X 
} from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

// Shadcn Button
import { Button } from "@/shared/ui/shared/button";

// Kateqoriyalar Siyahısı (Lucide İkonları ilə)
const CATEGORIES = [
  { name: "All", icon: <LayoutGrid size={18} /> },
  { name: "Building Muscle", icon: <Dumbbell size={18} /> },
  { name: "Fat Loss", icon: <Flame size={18} /> },
  { name: "Strength", icon: <Zap size={18} /> },
  { name: "Endurance", icon: <Activity size={18} /> },
  { name: "Flexibility", icon: <Move size={18} /> },
];

const FilterSidebar = ({ selectedGoal, setSelectedGoal, isFilterActive, resetFilters }) => {
  return (
    <aside className="lg:w-full lg:sticky lg:top-32 h-fit space-y-10">
      
      {/* Category Filter */}
      <div>
        {/* Header with RESET Button */}
        <div className={cx(
            "flex items-center justify-between mb-4 pb-2 border-b",
            "border-gray-200 dark:border-zinc-800"
        )}>
          <h3 className="text-xl font-black italic tracking-tighter text-zinc-900 dark:text-white flex items-center gap-2">
            <span className="text-emerald-600 dark:text-accent font-mono text-sm not-italic">01.</span> TARGET
          </h3>

          {/* RESET BUTTON (Only visible when filter active) */}
          {isFilterActive && (
            <Button
              onClick={resetFilters}
              variant="outline"
              size="sm"
              className={cx(
                "h-7 px-2 text-[10px] font-bold uppercase tracking-widest border transition-all animate-pulse",
                // Light
                "bg-red-50 text-red-600 border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600",
                // Dark
                "dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30 dark:hover:bg-red-600 dark:hover:text-white"
              )}
            >
              <X size={12} className="mr-1" />
              RESET
            </Button>
          )}
        </div>
        
        {/* Categories List */}
        <div className={cx(
            "flex flex-col space-y-1 border-l ml-2 transition-colors",
            "border-gray-200 dark:border-zinc-800"
        )}>
          {CATEGORIES.map((cat) => {
            const isActive = selectedGoal === cat.name;

            return (
              <Button
                key={cat.name}
                onClick={() => setSelectedGoal(cat.name)}
                variant="ghost"
                className={cx(
                  "group relative pl-6 py-6 text-left text-sm uppercase tracking-wider font-bold transition-all duration-300 flex items-center gap-3 justify-start h-auto rounded-none w-full",
                  
                  // --- Text Colors ---
                  isActive 
                    ? "text-zinc-900 dark:text-white bg-transparent hover:bg-transparent" 
                    : "text-gray-400 dark:text-zinc-500 hover:text-emerald-600 dark:hover:text-white hover:bg-transparent"
                )}
              >
                {/* Active Indicator Line */}
                <span className={cx(
                  "absolute left-0 top-0 bottom-0 w-[3px] transition-all duration-300",
                  isActive 
                    ? "h-full bg-emerald-600 dark:bg-accent shadow-[0_0_10px_rgba(16,185,129,0.4)] dark:shadow-[0_0_10px_#ccff00]" 
                    : "h-0 bg-transparent"
                )}></span>

                {/* Icon */}
                <span className={cx(
                  "transition-colors duration-300",
                  isActive 
                    ? "text-emerald-600 dark:text-accent" 
                    : "text-gray-300 dark:text-zinc-700 group-hover:text-emerald-600 dark:group-hover:text-white"
                )}>
                  {cat.icon}
                </span>

                {cat.name}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Gələcəkdə bura "Equipment" və ya "Level" filtrləri də əlavə edilə bilər */}
    </aside>
  );
};

export default FilterSidebar;