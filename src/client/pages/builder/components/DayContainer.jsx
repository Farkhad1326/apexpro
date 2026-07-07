import React, { useState, useEffect } from 'react';
import { ChevronDown, Trash2, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ i18n inteqrasiyası
import { cx } from "@/client/features/store/lib/helpers";

import { Input } from '@/shared/ui/shared/input';
import { Button } from '@/shared/ui/shared/button';
import ExerciseCard from './ExerciseCard';

const DayContainer = ({ 
  day, 
  isActive, 
  onClick, 
  onDropExercise, 
  onRemoveExercise, 
  onUpdateSets, 
  onRenameDay, 
  onDeleteDay 
}) => {
  const { t } = useTranslation(); // ✅ Tərcümə hook-u
  const [isOver, setIsOver] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    if (isActive) {
      setTimeout(() => {
        setIsExpanded(true);
      }, 0);
    }
  }, [isActive]);

  const handleDragOver = (e) => { e.preventDefault(); setIsOver(true); };
  const handleDragLeave = () => { setIsOver(false); };
  
  const handleDrop = (e) => {
    e.preventDefault();
    setIsOver(false);
    const data = e.dataTransfer.getData("exercise");
    if (data) {
        setIsExpanded(true); 
        onDropExercise(day.id, JSON.parse(data));
    }
  };

  const toggleAccordion = () => {
    setIsExpanded(!isExpanded);
    if (!isExpanded) {
        onClick(day.id);
    }
  };

  return (
    <div 
      onClick={() => onClick(day.id)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cx(
        "group rounded-3xl border transition-all duration-300 mb-4 overflow-hidden relative",
        
        isActive 
          ? [
              "bg-white border-emerald-500 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500",
              "dark:bg-zinc-900 dark:border-accent dark:shadow-[0_0_15px_rgba(212,244,88,0.1)] dark:ring-1 dark:ring-accent"
            ]
          : [
              "bg-white border-gray-200 hover:border-gray-300",
              "dark:bg-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-700"
            ],

        isOver && "bg-emerald-50 ring-2 ring-emerald-500 dark:bg-zinc-800 dark:ring-accent scale-[1.01]"
      )}
    >
      
      {/* --- HEADER --- */}
      <div 
        className={cx(
          "flex justify-between items-center px-5 py-4 cursor-pointer select-none transition-colors",
          "bg-gray-50/50 border-b border-gray-100",
          "dark:bg-black/20 dark:border-white/5"
        )}
        onClick={toggleAccordion}
      >
        <div className="flex items-center gap-3 flex-1 overflow-hidden">
            <div className={cx(
                "transition-transform duration-300",
                isExpanded ? "rotate-180" : "rotate-0",
                isActive ? "text-emerald-600 dark:text-accent" : "text-gray-400 dark:text-zinc-500"
            )}>
                <ChevronDown size={16} />
            </div>

            <div className="flex-1">
                <Input 
                  type="text" 
                  value={day.name}
                  onChange={(e) => onRenameDay(day.id, e.target.value)}
                  onClick={(e) => { e.stopPropagation(); onClick(day.id); }}
                  className={cx(
                      "w-full h-auto p-0 border-none bg-transparent shadow-none",
                      "text-lg font-black italic uppercase tracking-tight focus-visible:ring-0",
                      isActive ? "text-zinc-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"
                  )}
                  placeholder={t("builder.day.name_placeholder")} // ✅ Tərcümə olundu
                />
            </div>
        </div>

        <div className="flex items-center gap-3">
            {!isExpanded && day.exercises.length > 0 && (
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-zinc-400 bg-gray-200 dark:bg-zinc-800 px-2 py-1 rounded-md">
                    {day.exercises.length} {t("builder.day.exercise_count")} {/* ✅ Tərcümə olundu */}
                </span>
            )}

            <Button 
                variant="ghost"
                size="icon"
                onClick={(e) => { e.stopPropagation(); onDeleteDay(day.id); }} 
                className="h-8 w-8 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:text-zinc-600 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-colors"
            >
                <Trash2 size={16} />
            </Button>
        </div>
      </div>

      {/* --- BODY --- */}
      <div className={cx(
          "transition-all duration-500 ease-in-out overflow-hidden",
          isExpanded ? "max-h-[3000px] opacity-100" : "max-h-0 opacity-0"
      )}>
        <div className="p-4">
            {day.exercises.length === 0 ? (
                <div className={cx(
                    "py-10 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center transition-colors",
                    isActive 
                        ? "border-emerald-200 bg-emerald-50/30 text-emerald-700 dark:border-accent/30 dark:bg-accent/5 dark:text-accent" 
                        : "border-gray-200 text-gray-400 dark:border-zinc-800 dark:text-zinc-600"
                )}>
                    {isActive ? (
                        <>
                            <div className="mb-2 animate-bounce"><Plus size={24} /></div>
                            <p className="text-xs font-black uppercase tracking-widest">
                              {t("builder.day.drop_here")} {/* ✅ Tərcümə olundu */}
                            </p>
                        </>
                    ) : (
                        <p className="text-xs font-bold uppercase tracking-widest">
                          {t("builder.day.activate_hint")} {/* ✅ Tərcümə olundu */}
                        </p>
                    )}
                </div>
            ) : (
                <div className="space-y-3">
                    {day.exercises.map((item, index) => (
                        <ExerciseCard 
                            key={item.uniqueId} 
                            exercise={item}
                            dayId={day.id}
                            index={index}
                            onRemove={onRemoveExercise}
                            onUpdateSets={onUpdateSets}
                        />
                    ))}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default DayContainer;