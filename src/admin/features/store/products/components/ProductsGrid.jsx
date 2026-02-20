import React from "react";
import { AlertTriangle, Database } from "lucide-react";
import ProductRow from "./ProductRow";

export default function ProductsGrid({ rows, error, onEdit, onArchiveToggle }) {
  return (
    <div className="space-y-4">
      {/* --- ERROR BANNER (HUD ALERT) --- */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 flex items-center gap-3 text-red-600 dark:text-red-400 font-mono text-xs uppercase tracking-wide font-bold">
          <AlertTriangle size={16} className="animate-pulse" />
          <span>{error}</span>
        </div>
      )}

      {/* --- DATA GRID CONTAINER --- */}
      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
        
        {/* Grid Header (Column Names) */}
        <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[9px] md:text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
          <div className="col-span-6 md:col-span-5">Unit Identification</div>
          <div className="col-span-2 hidden md:block">Class</div>
          <div className="col-span-2 text-right">Stock</div>
          <div className="col-span-2 text-right">Cost</div>
          <div className="col-span-2 md:col-span-1 text-right">Ops</div>
        </div>

        {/* Grid Body (Rows or Empty State) */}
        <div className="flex flex-col">
          {rows.length === 0 ? (
            <div className="p-20 text-center flex flex-col items-center justify-center gap-4 bg-zinc-50/50 dark:bg-zinc-900/20 border-t border-dashed border-transparent">
              <Database size={32} className="text-zinc-300 dark:text-zinc-800" />
              <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
                /// No Data Found In Sector ///
              </div>
            </div>
          ) : (
            rows.map((p) => (
              <ProductRow
                key={p.id}
                p={p}
                onEdit={() => onEdit(p)}
                onArchiveToggle={() => onArchiveToggle(p)}
              />
            ))
          )}
        </div>
        
      </div>
    </div>
  );
}