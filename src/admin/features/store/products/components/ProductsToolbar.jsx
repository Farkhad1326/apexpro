import React from "react";
import { Plus, Search } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers"; // cx utiliti-ni import edirik

export default function ProductsToolbar({
  q,
  onQueryChange,
  showArchived,
  onToggleArchived,
  onCreate,
}) {
  return (
    <div className="flex flex-col md:flex-row gap-6 items-stretch md:items-center justify-between mb-6">
      
      {/* --- TACTICAL SEARCH INPUT --- */}
      <div className="relative group w-full max-w-md">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search
            size={16}
            className="text-zinc-400 dark:text-zinc-600 group-focus-within:text-accent transition-colors duration-300"
          />
        </div>

        <input
          type="text"
          placeholder="SCAN DATABASE..."
          value={q}
          onChange={(e) => onQueryChange(e.target.value)}
          className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white pl-12 pr-4 py-4 font-mono text-xs tracking-widest uppercase focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-all rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
        />
        
        {/* Scanning Animation Line (Yalnız axtarış edildikdə görünür) */}
        {q && (
          <div className="absolute bottom-0 left-0 h-px bg-accent animate-pulse w-full shadow-[0_0_10px_#D4F458]" />
        )}
      </div>

      {/* --- ACTIONS & FILTERS --- */}
      <div className="flex flex-wrap items-center gap-6 md:gap-4">
        
        {/* Mechanical Toggle Switch (Show Archived) */}
        <label className="flex items-center gap-3 cursor-pointer select-none group">
          <div
            className={cx(
              "w-10 h-5 rounded-none border relative transition-colors duration-300",
              showArchived
                ? "bg-accent border-accent shadow-[0_0_8px_rgba(212,244,88,0.4)]"
                : "bg-zinc-200 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
            )}
          >
            {/* Slider Thumb */}
            <div
              className={cx(
                "absolute top-0 bottom-0 w-4 transition-all duration-300 rounded-none",
                showArchived 
                  ? "left-[22px] bg-zinc-950" 
                  : "left-0 bg-zinc-400 dark:bg-zinc-500 group-hover:bg-zinc-500 dark:group-hover:bg-zinc-400"
              )}
            />
          </div>

          <span className="font-mono text-[10px] uppercase tracking-widest font-bold text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
            Show_Archived
          </span>

          <input
            type="checkbox"
            className="hidden"
            checked={showArchived}
            onChange={(e) => onToggleArchived(e.target.checked)}
          />
        </label>

        {/* Separator Line */}
        <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800 mx-2 hidden md:block" />

        {/* Deploy Button */}
        <button
          onClick={onCreate}
          className="group h-12 px-8 bg-accent text-black font-black uppercase tracking-[0.2em] text-xs hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black transition-all duration-300 rounded-none flex items-center gap-3 shadow-[0_0_15px_rgba(212,244,88,0.2)] hover:shadow-none"
        >
          <Plus size={16} strokeWidth={3} className="group-hover:rotate-90 transition-transform duration-300" />
          Deploy_Unit
        </button>
      </div>
    </div>
  );
}