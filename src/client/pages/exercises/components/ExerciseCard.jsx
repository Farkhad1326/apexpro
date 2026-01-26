// client/features/exercises/components/ExerciseCard.jsx

import React from 'react';
import { Activity, Target, Zap, Plus } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const ExerciseCard = ({ data, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={cx(
        "group relative flex flex-col transition-all duration-500 cursor-pointer border",
        "bg-white border-zinc-200 hover:shadow-2xl hover:-translate-y-1",
        "dark:bg-zinc-900 dark:border-zinc-800 dark:hover:border-accent"
      )}
    >
      {/* Visual Hub */}
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100 dark:bg-black">
        <img 
          src={data.image} 
          alt={data.name} 
          className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 scale-105 group-hover:scale-110 opacity-90 group-hover:opacity-100" 
        />
        
        {/* Difficulty Overlay */}
        <div className="absolute top-4 left-4">
          <span className={cx(
            "px-2 py-0.5 text-[9px] font-black uppercase tracking-widest",
            data.difficulty === "Beginner" ? "bg-emerald-500 text-white" : 
            data.difficulty === "Intermediate" ? "bg-accent text-black" : "bg-red-600 text-white"
          )}>
            {data.difficulty}
          </span>
        </div>

        {/* Action Button */}
        <div className="absolute bottom-4 right-4 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all">
          <div className="w-10 h-10 bg-accent text-black flex items-center justify-center">
            <Plus size={20} />
          </div>
        </div>
      </div>

      {/* Info Hub */}
      <div className="p-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-[10px] font-mono text-accent uppercase font-black tracking-widest">
            {data.bodyPart}
          </span>
          <div className="h-1 w-8 bg-zinc-100 dark:bg-zinc-800" />
        </div>

        <h3 className="text-xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-none mb-6">
          {data.name}
        </h3>

        {/* Tech Specs */}
        <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-5">
          <div className="flex items-center gap-2">
            <Target size={14} className="text-zinc-300 dark:text-zinc-600" />
            <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase truncate">
              {data.target}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Zap size={14} className="text-zinc-300 dark:text-zinc-600" />
            <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase">
              {data.mechanics}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExerciseCard;