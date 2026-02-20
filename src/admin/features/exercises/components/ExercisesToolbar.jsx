// src/admin/features/exercises/components/ExercisesToolbar.jsx
import React from "react";
import { Search, DatabaseBackup, Plus, Archive } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

export default function ExercisesToolbar({
  q,
  onChangeQ,
  includeArchived,
  onToggleArchived,
  canWrite,
  onCreate,
  onResetToSeed,
}) {
  return (
    <div className="flex flex-col xl:flex-row gap-6 items-stretch xl:items-center justify-between mb-8">
      
      {/* --- TACTICAL SEARCH --- */}
      <div className="relative group w-full xl:max-w-md">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search
            size={16}
            className="text-zinc-400 dark:text-zinc-600 group-focus-within:text-accent transition-colors duration-300"
          />
        </div>
        <input
          value={q || ""}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="SCAN DATABASE (NAME / MUSCLE / GEAR)..."
          className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white pl-12 pr-4 py-4 font-mono text-xs tracking-widest uppercase focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-all rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600 shadow-sm"
        />
        {/* Scanning Animation Line */}
        {q && (
          <div className="absolute bottom-0 left-0 h-px bg-accent animate-pulse w-full shadow-[0_0_10px_rgba(212,244,88,0.5)]" />
        )}
      </div>

      {/* --- HUD CONTROLS & ACTIONS --- */}
      <div className="flex flex-wrap items-center gap-4 justify-start xl:justify-end">
        
        {/* Custom Tactical Checkbox */}
        <label 
          className="flex items-center gap-3 cursor-pointer group select-none border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 h-[50px] shadow-sm hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
        >
          <div
            className={cx(
              "w-4 h-4 border flex items-center justify-center transition-all duration-200 rounded-none",
              includeArchived
                ? "bg-accent border-accent shadow-[0_0_10px_rgba(212,244,88,0.3)]"
                : "bg-transparent border-zinc-300 dark:border-zinc-700 group-hover:border-zinc-500"
            )}
          >
            <div 
              className={cx(
                "w-2 h-2 bg-zinc-950 transition-transform duration-200",
                includeArchived ? "scale-100" : "scale-0"
              )} 
            />
          </div>
          <span
            className={cx(
              "font-mono text-[10px] uppercase tracking-widest font-bold transition-colors flex items-center gap-2",
              includeArchived ? "text-zinc-900 dark:text-white" : "text-zinc-500 group-hover:text-zinc-800 dark:group-hover:text-zinc-300"
            )}
          >
            <Archive size={14} className={includeArchived ? "text-accent" : "text-zinc-400"} />
            Show_Archived
          </span>
          <input
            type="checkbox"
            className="hidden"
            checked={Boolean(includeArchived)}
            onChange={(e) => onToggleArchived?.(e.target.checked)}
          />
        </label>

        {/* Reset / Restore Seed Button */}
        <button
          onClick={onResetToSeed}
          disabled={!canWrite}
          className={cx(
            "group h-[50px] px-6 border transition-all duration-300 rounded-none flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest shadow-sm",
            canWrite
              ? "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
              : "border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/50 text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-70"
          )}
          title={!canWrite ? "Requires EXERCISES_WRITE Clearance" : "Restore LocalStorage to Factory Seed"}
        >
          <DatabaseBackup size={14} className={canWrite ? "group-hover:rotate-180 transition-transform duration-500" : ""} />
          Restore_Seed
        </button>

        {/* Create / Initiate Button */}
        <button
          onClick={onCreate}
          disabled={!canWrite}
          className={cx(
            "h-[50px] px-8 border transition-all duration-300 rounded-none flex items-center gap-3 font-black uppercase tracking-[0.2em] text-[10px] shadow-sm",
            canWrite
              ? "border-accent bg-accent text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black hover:shadow-[0_0_15px_rgba(212,244,88,0.4)]"
              : "border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/50 text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-70"
          )}
          title={!canWrite ? "Requires EXERCISES_WRITE Clearance" : "Initialize a New Exercise Protocol"}
        >
          Initiate_Protocol <Plus size={16} />
        </button>

      </div>
    </div>
  );
}