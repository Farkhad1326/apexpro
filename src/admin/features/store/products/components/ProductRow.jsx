import React from "react";
import { Pencil, Archive, RotateCcw } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers"; // cx utiliti-ni import edirik

export default function ProductRow({ p, onEdit, onArchiveToggle }) {
  return (
    <div
      className={cx(
        "group grid grid-cols-12 gap-4 px-6 py-5 items-center border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all",
        p.isArchived ? "opacity-50 grayscale hover:opacity-100 transition-opacity" : ""
      )}
    >
      {/* --- Product ID & Name --- */}
      <div className="col-span-6 md:col-span-5 flex items-center gap-4">
        {/* TACTICAL IMAGE CONTAINER */}
        <div className="relative w-12 h-12 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden flex-shrink-0">
          {p.images?.[0] ? (
            <img
              src={p.images[0]}
              alt={p.name}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-zinc-400 dark:text-zinc-600 text-[9px] font-mono">
              N/A
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-tight leading-none group-hover:text-accent transition-colors truncate">
              {p.name}
            </div>

            {p.isArchived && (
              <span className="bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 text-[9px] px-1.5 py-0.5 font-mono uppercase tracking-widest border border-zinc-300 dark:border-zinc-700">
                Offline
              </span>
            )}
          </div>

          <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-wider truncate">
            ID: {String(p.id).slice(0, 8)} • {p.slug}
          </div>
        </div>
      </div>

      {/* --- Category (Class) --- */}
      <div className="col-span-2 hidden md:flex items-center">
        <span className="font-mono text-[10px] uppercase border border-zinc-200 dark:border-zinc-800 px-2 py-1 text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-950 shadow-sm">
          {p.category || "UNCLASSIFIED"}
        </span>
      </div>

      {/* --- Stock (Inventory) --- */}
      <div className="col-span-2 text-right">
        <span 
          className={cx(
            "font-mono text-xs font-bold",
            p.stock < 10 ? "text-red-500 dark:text-red-400 animate-pulse" : "text-zinc-900 dark:text-white"
          )}
        >
          {p.stock}
        </span>
      </div>

      {/* --- Price --- */}
      <div className="col-span-2 text-right">
        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
          ${Number(p.price).toFixed(2)}
        </span>
      </div>

      {/* --- Actions --- */}
      <div className="col-span-2 md:col-span-1 flex justify-end gap-2">
        {/* Modify Button */}
        <button
          onClick={onEdit}
          className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-accent hover:bg-accent hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none"
          title="Modify Protocol"
        >
          <Pencil size={14} />
        </button>

        {/* Deploy/Archive Button */}
        <button
          onClick={onArchiveToggle}
          className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-red-500 hover:bg-red-500 hover:text-white bg-white dark:bg-zinc-950 transition-all rounded-none"
          title={p.isArchived ? "Re-Deploy Unit" : "Retire Unit"}
        >
          {p.isArchived ? <RotateCcw size={14} /> : <Archive size={14} />}
        </button>
      </div>
    </div>
  );
}