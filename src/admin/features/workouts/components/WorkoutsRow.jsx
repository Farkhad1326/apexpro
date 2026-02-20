// src/admin/features/workouts/components/WorkoutsRow.jsx
import React from "react";
import { Eye } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

export default function WorkoutsRow({ workout, onClick }) {
  const meta = workout?.meta || {};
  const isArchived = Boolean(workout?.isArchived);

  const updated = workout?.updatedAt ? new Date(workout.updatedAt) : null;
  const updatedText = updated && !Number.isNaN(updated.getTime()) 
    ? updated.toLocaleDateString() 
    : "—";

  return (
    <div
      onClick={() => onClick?.(workout)}
      className={cx(
        "group grid grid-cols-12 gap-4 px-6 py-5 items-center border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all cursor-pointer",
        isArchived ? "opacity-60 grayscale hover:opacity-100 hover:grayscale-0" : ""
      )}
    >
      {/* --- COL 1: Protocol Designation (Title & Slug) --- */}
      <div className="col-span-7 md:col-span-4 min-w-0 flex flex-col gap-1">
        <div className="font-black text-sm text-zinc-900 dark:text-white uppercase tracking-tight leading-none truncate group-hover:text-accent transition-colors">
          {workout?.title || "UNKNOWN PROTOCOL"}
        </div>
        <div className="font-mono text-[9px] md:text-[10px] text-zinc-500 dark:text-zinc-400 uppercase tracking-widest truncate flex items-center gap-2">
          <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 group-hover:bg-accent transition-colors rounded-none" />
          {workout?.slug || "NO_SLUG"}
        </div>
      </div>

      {/* --- COL 2: Objective & Level (Goal & Lvl) --- */}
      <div className="col-span-3 hidden md:flex flex-col min-w-0">
        <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase truncate">
          {meta.goal || "—"}
        </div>
        <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mt-0.5 truncate">
          Lvl: <span className="text-zinc-900 dark:text-zinc-400 font-bold">{meta.level || "—"}</span>
        </div>
      </div>

      {/* --- COL 3: Specs (Dur/Gear) --- */}
      <div className="col-span-2 hidden lg:flex flex-col min-w-0">
        <div className="font-mono text-xs font-black text-zinc-900 dark:text-white">
          {meta.days ?? "—"} <span className="text-[9px] font-normal text-zinc-500 tracking-widest uppercase ml-1">Days</span>
        </div>
        <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mt-0.5 truncate">
          Eq: <span className="text-zinc-900 dark:text-zinc-400 font-bold">{meta.equipment || "—"}</span>
        </div>
      </div>

      {/* --- COL 4: State / Sync --- */}
      <div className="col-span-3 md:col-span-2 hidden md:flex flex-col items-end justify-center min-w-0 text-right">
        <span
          className={cx(
            "inline-flex items-center border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest font-bold shadow-sm transition-colors",
            isArchived
              ? "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800"
              : "border-accent text-accent bg-accent/5 shadow-[0_0_8px_rgba(212,244,88,0.2)]"
          )}
        >
          {isArchived ? "Archived" : "Active"}
        </span>
        <div className="font-mono text-[9px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest mt-1.5 whitespace-nowrap">
          Upd: {updatedText}
        </div>
      </div>

      {/* --- COL 5: Ops (Actions) --- */}
      <div className="col-span-5 md:col-span-1 flex justify-end items-center">
        <button
          className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 group-hover:border-accent group-hover:bg-accent group-hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm"
          title="Inspect Protocol"
          type="button"
        >
          <Eye size={14} />
        </button>
      </div>
    </div>
  );
}