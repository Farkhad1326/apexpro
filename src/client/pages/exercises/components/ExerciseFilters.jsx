// client/features/exercises/components/ExerciseFilters.jsx

import React from 'react';
import { Target, Dumbbell, Settings2, Shield, X } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const FilterGroup = ({ label, icon: Icon, options, selectedValue, onSelect }) => (
  <div className="mb-10">
    <div className="flex items-center gap-2 mb-5">
      <Icon size={14} className="text-accent" />
      <span className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 dark:text-zinc-600">
        {label}
      </span>
    </div>
    <div className="flex flex-col space-y-1">
      {options.map((option) => {
        const isActive = selectedValue === option;
        return (
          <button
            key={option}
            onClick={() => onSelect(option)}
            className={cx(
              "text-left py-2 px-3 text-xs font-bold uppercase tracking-wider transition-all relative border-l-2",
              isActive 
                ? "text-zinc-900 dark:text-white border-accent bg-accent/5" 
                : "text-zinc-400 dark:text-zinc-500 border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-600 dark:hover:text-zinc-300"
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  </div>
);

const ExerciseFilters = ({ filters, setFilters, stats, isFilterActive, resetFilters }) => {
  return (
    <aside className="w-full lg:sticky lg:top-32 h-fit">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-zinc-100 dark:border-zinc-900">
        <h3 className="text-lg font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white flex items-center gap-2">
          <Settings2 size={18} className="text-accent" /> Control_Panel
        </h3>
        {isFilterActive && (
          <button 
            onClick={resetFilters}
            className="text-[10px] font-black text-red-500 hover:underline flex items-center gap-1"
          >
            <X size={12} /> RESET
          </button>
        )}
      </div>

      <FilterGroup 
        label="Target_Region" 
        icon={Target}
        options={["All", "Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"]}
        selectedValue={filters.bodyPart}
        onSelect={(val) => setFilters(prev => ({ ...prev, bodyPart: val }))}
      />

      <FilterGroup 
        label="Equipment_Load" 
        icon={Dumbbell}
        options={["All", "Barbell", "Dumbbell", "Cables", "Machine", "Bodyweight"]}
        selectedValue={filters.equipment}
        onSelect={(val) => setFilters(prev => ({ ...prev, equipment: val }))}
      />

      <FilterGroup 
        label="Modality" 
        icon={Shield}
        options={["All", "Compound", "Isolation"]}
        selectedValue={filters.mechanics}
        onSelect={(val) => setFilters(prev => ({ ...prev, mechanics: val }))}
      />
      
      {/* Search Stats (Optional but cool) */}
      <div className="mt-12 p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-none border border-zinc-100 dark:border-zinc-800">
        <p className="font-mono text-[9px] text-zinc-400 uppercase leading-relaxed">
          System_Status: Optimal <br/>
          Sync: {stats.total} Units Loaded <br/>
          Filters: {isFilterActive ? 'Active' : 'Standby'}
        </p>
      </div>
    </aside>
  );
};

export default ExerciseFilters;