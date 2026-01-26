// client/features/routine/components/ExerciseCard.jsx

import React from 'react';
import { Trash2, Plus, Minus } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

import { Input } from '@/shared/ui/shared/input';
import { Button } from '@/shared/ui/shared/button';

const ExerciseCard = ({ exercise, dayId, onRemove, onUpdateSets, index }) => {
  
  // Set əlavə etmək
  const addSet = () => {
    const newSet = { 
      id: Date.now() + Math.random(), 
      kg: 0, 
      reps: 10, 
      rest: 60 
    };
    const updatedSets = [...exercise.sets, newSet];
    onUpdateSets(dayId, exercise.uniqueId, updatedSets);
  };

  // Seti silmək
  const removeSet = (setId) => {
    if (exercise.sets.length === 1) return; // Ən azı 1 set qalmalıdır
    const updatedSets = exercise.sets.filter(s => s.id !== setId);
    onUpdateSets(dayId, exercise.uniqueId, updatedSets);
  };

  // Set dəyərini dəyişmək (Kg, Reps, Rest)
  const updateSetField = (setId, field, value) => {
    const updatedSets = exercise.sets.map(s => 
      s.id === setId ? { ...s, [field]: parseFloat(value) || 0 } : s
    );
    onUpdateSets(dayId, exercise.uniqueId, updatedSets);
  };

  return (
    <div 
      className={cx(
        "rounded-2xl border mb-3 overflow-hidden transition-all duration-200",
        // Light
        "bg-white border-gray-200 shadow-sm",
        // Dark (Solid)
        "dark:bg-zinc-900 dark:border-zinc-800"
      )}
    >
      
      {/* --- HEADER --- */}
      <div className={cx(
        "flex justify-between items-center px-4 py-3 border-b",
        // Light
        "bg-gray-50 border-gray-100",
        // Dark
        "dark:bg-black/20 dark:border-white/5"
      )}>
        <div className="flex items-center gap-3 min-w-0">
          {/* Number Badge */}
          <div className="hidden sm:flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 dark:bg-zinc-800 text-[10px] font-black text-gray-500 dark:text-zinc-500">
             {index + 1}
          </div>

          {/* Image */}
          <div className={cx(
              "h-10 w-10 rounded-lg overflow-hidden shrink-0 border",
              "bg-white border-gray-200",
              "dark:bg-zinc-950 dark:border-zinc-800"
          )}>
            <img 
                src={exercise.image} 
                alt="" 
                className="w-full h-full object-cover opacity-90" 
            />
          </div>

          {/* Name */}
          <div className="min-w-0">
             <h4 className="font-bold text-sm truncate text-zinc-900 dark:text-white">
                {exercise.name}
             </h4>
             <p className="text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-zinc-500">
                {exercise.target}
             </p>
          </div>
        </div>

        <Button 
          variant="ghost"
          size="icon"
          onClick={() => onRemove(dayId, exercise.uniqueId)} 
          className="h-8 w-8 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:text-zinc-600 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-colors"
        >
          <Trash2 size={16} />
        </Button>
      </div>

      {/* --- SETS TABLE --- */}
      <div className="p-3">
        {/* Table Head */}
        <div className="grid grid-cols-10 gap-2 mb-2 px-1 text-[9px] sm:text-[10px] uppercase font-black tracking-wider text-center text-gray-400 dark:text-zinc-500">
          <div className="col-span-1">Set</div>
          <div className="col-span-3">Kg</div>
          <div className="col-span-3">Reps</div>
          <div className="col-span-2">Rest</div>
          <div className="col-span-1"></div>
        </div>

        {/* Sets Rows */}
        <div className="space-y-2">
          {exercise.sets.map((set, setIdx) => (
            <div key={set.id} className="grid grid-cols-10 gap-2 items-center px-1">
              
              {/* Set Number */}
              <div className="col-span-1 flex justify-center">
                <div className={cx(
                    "w-6 h-6 rounded-md text-xs flex items-center justify-center font-bold font-mono",
                    "bg-gray-100 text-gray-500",
                    "dark:bg-zinc-800 dark:text-zinc-500"
                )}>
                  {setIdx + 1}
                </div>
              </div>

              {/* KG Input */}
              <div className="col-span-3">
                <Input 
                  type="number" 
                  className={cx(
                    "w-full h-9 px-0 text-center text-sm font-mono font-bold rounded-lg transition-all",
                    // Light
                    "bg-white border-gray-200 text-zinc-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500",
                    // Dark (Solid)
                    "dark:bg-zinc-950 dark:border-zinc-800 dark:text-white dark:focus:border-accent dark:focus:ring-1 dark:focus:ring-accent"
                  )}
                  placeholder="0"
                  value={set.kg === 0 ? '' : set.kg}
                  onChange={(e) => updateSetField(set.id, 'kg', e.target.value)}
                />
              </div>

              {/* Reps Input */}
              <div className="col-span-3">
                <Input 
                  type="number" 
                  className={cx(
                    "w-full h-9 px-0 text-center text-sm font-mono font-bold rounded-lg transition-all",
                    // Light
                    "bg-white border-gray-200 text-zinc-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500",
                    // Dark (Solid)
                    "dark:bg-zinc-950 dark:border-zinc-800 dark:text-white dark:focus:border-accent dark:focus:ring-1 dark:focus:ring-accent"
                  )}
                  value={set.reps}
                  onChange={(e) => updateSetField(set.id, 'reps', e.target.value)}
                />
              </div>

               {/* Rest Input */}
               <div className="col-span-2">
                <Input 
                  type="number" 
                  className={cx(
                    "w-full h-9 px-0 text-center text-xs font-mono font-medium rounded-lg transition-all",
                    // Light
                    "bg-gray-50 border-gray-200 text-gray-500 focus:bg-white focus:border-emerald-500",
                    // Dark
                    "dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:focus:bg-zinc-950 dark:focus:border-accent"
                  )}
                  value={set.rest}
                  onChange={(e) => updateSetField(set.id, 'rest', e.target.value)}
                />
              </div>

              {/* Delete Set Button */}
              <div className="col-span-1 flex justify-center">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeSet(set.id)}
                  className={cx(
                    "h-6 w-6 transition-colors",
                    "text-gray-400 hover:text-red-500 hover:bg-transparent",
                    "dark:text-zinc-600 dark:hover:text-red-400",
                    exercise.sets.length === 1 ? "opacity-0 pointer-events-none" : "opacity-100"
                  )}
                  disabled={exercise.sets.length === 1}
                >
                  <Minus size={14} />
                </Button>
              </div>

            </div>
          ))}
        </div>

        {/* Add Set Button */}
        <Button 
          variant="ghost"
          onClick={addSet}
          className={cx(
            "w-full mt-4 h-9 text-xs font-bold uppercase tracking-wider rounded-lg border border-dashed transition-all",
            // Light
            "border-gray-300 text-gray-500 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50",
            // Dark
            "dark:border-zinc-700 dark:text-zinc-500 dark:hover:border-accent dark:hover:text-accent dark:hover:bg-accent/10"
          )}
        >
          <Plus size={14} className="mr-2" /> Add Set
        </Button>

      </div>
    </div>
  );
};

export default ExerciseCard;