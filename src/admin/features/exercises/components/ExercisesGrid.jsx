// src/admin/features/exercises/components/ExercisesGrid.jsx
import React from "react";
import { Activity } from "lucide-react";
import ExercisesRow from "./ExercisesRow";

export default function ExercisesGrid({ rows, onSelect }) {
  const items = Array.isArray(rows) ? rows : [];

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
      
      {/* --- GRID HEADER (12 Columns System) --- */}
      <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[9px] md:text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
        
        {/* Mobil: 7 sütun, Planşet/Desktop: 4 sütun */}
        <div className="col-span-7 md:col-span-4">Exercise Designation</div>
        
        {/* Yalnız Planşet və Desktopda görünür */}
        <div className="col-span-3 hidden md:block">Biomechanics (Target/Part)</div>
        
        {/* Yalnız Desktopda görünür */}
        <div className="col-span-2 hidden lg:block">Specs (Lvl/Eq)</div>
        
        {/* Planşet və Desktopda sağa yaslı */}
        <div className="col-span-3 md:col-span-2 hidden md:block text-right">State / Sync</div>
        
        {/* Mobil: 5 sütun, Desktop: 1 sütun */}
        <div className="col-span-5 md:col-span-1 flex justify-end items-center gap-1">
          <div className="w-1 h-1 bg-accent" /> Ops
        </div>

      </div>

      {/* --- GRID BODY --- */}
      <div className="flex flex-col">
        {items.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center justify-center gap-4 bg-zinc-50/50 dark:bg-zinc-900/20 border-t border-dashed border-transparent">
            <Activity size={32} className="text-zinc-300 dark:text-zinc-800" />
            <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
              /// No Exercise Protocols Detected ///
            </div>
          </div>
        ) : (
          items.map((ex) => (
            <ExercisesRow key={ex.id} exercise={ex} onClick={onSelect} />
          ))
        )}
      </div>
      
    </div>
  );
}