// src/admin/features/exercises/components/ExercisesHeader.jsx
import React from "react";
import { cx } from "@/client/features/store/lib/helpers";

export default function ExercisesHeader({ total = 0, seedCount = 0, canWrite = false }) {
  return (
    <div className="relative border-l-[6px] border-accent pl-6 py-2 mb-8">
      {/* --- MASSIVE TACTICAL TITLE --- */}
      <h1 className="text-5xl md:text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.85] text-zinc-900 dark:text-white">
        Exercises <br className="hidden md:block lg:hidden" />
        <span className="text-zinc-300 dark:text-zinc-700">Database</span>
      </h1>

      {/* --- HUD SYSTEM META DATA --- */}
      <div className="mt-6 flex flex-wrap items-center gap-4 md:gap-6">
        
        {/* Sector Tag */}
        <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-accent flex items-center gap-2">
          <span className="w-2 h-2 rounded-none bg-accent animate-pulse shadow-[0_0_8px_rgba(212,244,88,0.4)]" />
          Sector_Biomechanics
        </div>

        {/* Separator Line */}
        <div className="hidden md:block h-px w-12 bg-zinc-200 dark:bg-zinc-800" />

        {/* Total Records */}
        <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-zinc-500 dark:text-zinc-400">
          Active_Movements: <span className="text-zinc-900 dark:text-white ml-1">[{total}]</span>
        </div>

        {/* Seed Nodes */}
        <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-zinc-500 dark:text-zinc-400">
          Seed_Nodes: <span className="text-zinc-900 dark:text-white ml-1">[{seedCount}]</span>
        </div>

        {/* Access Clearance (Write Permission) */}
        <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold flex items-center gap-2">
          <span className="text-zinc-500 dark:text-zinc-400">Clearance:</span>
          <span 
            className={cx(
              "px-1.5 py-0.5 border shadow-sm",
              canWrite 
                ? "border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10" 
                : "border-red-500/50 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10"
            )}
          >
            {canWrite ? "GRANTED (WRITE)" : "RESTRICTED (READ-ONLY)"}
          </span>
        </div>

      </div>
    </div>
  );
}