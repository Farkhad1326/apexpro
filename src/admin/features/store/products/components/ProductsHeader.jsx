import React from "react";

export default function ProductsHeader({ unitsDetected }) {
  return (
    <div className="relative border-l-[6px] border-accent pl-6 py-2 mb-8">
      {/* --- MASSIVE TACTICAL TITLE --- */}
      <h1 className="text-5xl md:text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.85] text-zinc-900 dark:text-white">
        Inventory <br className="hidden md:block lg:hidden" />
        <span className="text-zinc-300 dark:text-zinc-700">Control</span>
      </h1>

      {/* --- HUD SYSTEM META DATA --- */}
      <div className="mt-6 flex flex-wrap items-center gap-4 md:gap-6">
        
        {/* Sector Tag */}
        <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-accent flex items-center gap-2">
          <span className="w-2 h-2 rounded-none bg-accent animate-pulse shadow-[0_0_8px_#D4F458]" />
          Sector_Logistics
        </div>

        {/* Separator Line */}
        <div className="hidden md:block h-px w-12 bg-zinc-200 dark:bg-zinc-800" />

        {/* Unit Count */}
        <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-zinc-500 dark:text-zinc-400">
          Units_Detected: <span className="text-zinc-900 dark:text-white ml-1">[{unitsDetected}]</span>
        </div>

      </div>
    </div>
  );
}