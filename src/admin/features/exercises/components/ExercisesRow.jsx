// src/admin/features/exercises/components/ExercisesRow.jsx
import React from "react";
import { Eye, Image as ImageIcon } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

function fmtDateShort(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString();
}

export default function ExercisesRow({ exercise, onClick }) {
  const updatedText = fmtDateShort(exercise?.updatedAt);
  const isArchived = Boolean(exercise?.isArchived);

  // Thumbnail source logic
  const imageSrc =
    exercise?.image ||
    exercise?.thumbnail ||
    exercise?.media?.image ||
    exercise?.gifUrl ||
    "";

  return (
    <div
      onClick={() => onClick?.(exercise)}
      className={cx(
        "group grid grid-cols-12 gap-4 px-6 py-4 items-center border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all cursor-pointer",
        isArchived ? "opacity-60 grayscale hover:opacity-100 hover:grayscale-0" : ""
      )}
    >
      {/* --- COL 1: Designation (Image + Title + Slug) --- */}
      <div className="col-span-7 md:col-span-4 min-w-0 flex items-center gap-4">
        
        {/* Tactical Thumbnail */}
        <div className="relative shrink-0 w-12 h-12 border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-black overflow-hidden group-hover:border-accent dark:group-hover:border-accent transition-colors">
          <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-700 bg-zinc-50 dark:bg-zinc-950">
            <ImageIcon size={14} className="mb-0.5 opacity-50" />
            <span className="font-mono text-[8px] uppercase tracking-widest">IMG</span>
          </div>

          {imageSrc && (
            <img
              src={imageSrc}
              alt={exercise?.name || "exercise_intel"}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal opacity-90 group-hover:opacity-100 transition-opacity"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
        </div>

        {/* Text Details */}
        <div className="flex flex-col min-w-0">
          <div className="font-black text-sm text-zinc-900 dark:text-white uppercase tracking-tight leading-none truncate group-hover:text-accent transition-colors">
            {exercise?.name || "UNKNOWN PROTOCOL"}
          </div>
          <div className="font-mono text-[9px] md:text-[10px] text-zinc-500 dark:text-zinc-400 uppercase tracking-widest truncate flex items-center gap-1.5 mt-1">
            <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 group-hover:bg-accent transition-colors rounded-none" />
            ID: {exercise?.id || "—"}
          </div>
        </div>
      </div>

      {/* --- COL 2: Biomechanics (Muscle Group & Body Part) --- */}
      <div className="col-span-3 hidden md:flex flex-col min-w-0">
        <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase truncate">
          {exercise?.muscleGroup || "—"}
        </div>
        <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mt-0.5 truncate flex items-center gap-1">
          <span className="text-zinc-400 dark:text-zinc-600">Part:</span>
          <span className="text-zinc-900 dark:text-zinc-400 font-bold">{exercise?.bodyPart || "—"}</span>
        </div>
      </div>

      {/* --- COL 3: Specs (Level & Equipment) --- */}
      <div className="col-span-2 hidden lg:flex flex-col min-w-0">
        <div className="font-mono text-[10px] font-bold text-zinc-900 dark:text-white uppercase truncate flex items-center gap-1">
          <span className="text-zinc-400 dark:text-zinc-600 font-normal">Lvl:</span> {exercise?.level || "—"}
        </div>
        <div className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mt-0.5 truncate flex items-center gap-1">
          <span className="text-zinc-400 dark:text-zinc-600">Eq:</span>
          <span className="text-zinc-900 dark:text-zinc-400 font-bold">{exercise?.equipment || "—"}</span>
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