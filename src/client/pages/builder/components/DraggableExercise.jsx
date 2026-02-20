import React from 'react';
import { Plus, GripVertical } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ i18n inteqrasiyası
import { Button } from '@/shared/ui/shared/button';
import { cx } from "@/client/features/store/lib/helpers";

const DraggableExercise = ({ exercise, onAdd }) => {
  const { t } = useTranslation(); // ✅ Hook
  
  const handleDragStart = (e) => {
    e.dataTransfer.setData("exercise", JSON.stringify(exercise));
    e.dataTransfer.effectAllowed = "copy";
  };

  // ✅ Hədəf əzələ qrupu üçün i18n key formatlaşdırılması
  const targetKey = exercise.target?.toLowerCase().replace(/\s+/g, '_') || '';

  return (
    <div 
      draggable="true"
      onDragStart={handleDragStart}
      className={cx(
        "group flex items-center gap-3 p-3 rounded-2xl border transition-all duration-200 cursor-grab active:cursor-grabbing select-none",
        "bg-white border-gray-100 shadow-sm hover:border-emerald-400 hover:shadow-md",
        "dark:bg-zinc-900 dark:border-zinc-800 dark:hover:border-accent/50 dark:hover:bg-zinc-800/50"
      )}
    >
      <div className="text-gray-300 dark:text-zinc-700 cursor-grab">
        <GripVertical size={16} />
      </div>

      <div className={cx(
        "w-12 h-12 rounded-lg overflow-hidden shrink-0 pointer-events-none border",
        "bg-gray-50 border-gray-100",
        "dark:bg-black dark:border-zinc-800"
      )}>
        <img 
            src={exercise.image} 
            alt={exercise.name} 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" 
        />
      </div>

      <div className="flex-1 min-w-0 pointer-events-none">
        <h4 className="font-bold text-sm truncate text-zinc-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-accent transition-colors">
            {exercise.name}
        </h4>
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-500">
            {/* ✅ Dinamik tərcümə */}
            {t(`builder.exercise.targets.${targetKey}`, exercise.target)}
        </p>
      </div>

      <Button 
        size="icon"
        variant="ghost"
        onClick={() => onAdd(exercise)}
        className={cx(
            "h-8 w-8 rounded-lg transition-all",
            "bg-gray-100 text-gray-500 hover:bg-emerald-100 hover:text-emerald-700",
            "dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-accent dark:hover:text-black"
        )}
      >
        <Plus size={16} />
      </Button>
    </div>
  );
};

export default DraggableExercise;