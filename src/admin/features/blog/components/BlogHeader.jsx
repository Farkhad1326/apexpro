import React from "react";

export default function BlogHeader({ total, seedCount, canWrite }) {
  return (
    <div className="mb-6 flex flex-col sm:flex-row sm:items-start items-start justify-between gap-4">
      <div>
        <div className="font-black italic uppercase tracking-tighter text-2xl text-zinc-900 dark:text-white">
          Blog DB
        </div>
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-600 dark:text-zinc-500 mt-1">
          posts • search • filters • drawer • create/edit • archive/restore
        </div>
      </div>

      <div className="text-left sm:text-right">
        <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600 dark:text-zinc-600">
          total: {total ?? 0}
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-700 dark:text-zinc-700">
          seed items: {seedCount ?? 0}
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-700 dark:text-zinc-700">
          write: {canWrite ? "yes" : "no"}
        </div>
      </div>
    </div>
  );
}