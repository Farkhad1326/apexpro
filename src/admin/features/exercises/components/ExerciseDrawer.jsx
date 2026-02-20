// src/admin/features/exercises/components/ExerciseDrawer.jsx
import React, { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, Pencil, Archive, RefreshCw, Activity, Layers, ListChecks, Lightbulb } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

// --- HELPERS ---
function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// --- TACTICAL COMPONENTS ---
function Badge({ children, variant = "default" }) {
  const base = "inline-flex items-center border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest font-bold transition-colors shadow-sm";
  let cls = "";
  
  if (variant === "muted") {
    cls = "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800";
  } else if (variant === "danger") {
    cls = "border-red-500/50 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10";
  } else {
    // default/active
    cls = "border-accent text-accent bg-accent/5 shadow-[0_0_8px_rgba(212,244,88,0.2)]";
  }
  
  return <span className={cx(base, cls)}>{children}</span>;
}

function Section({ title, icon: Icon, children, right = null }) {
  return (
    <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm">
      <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/50">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 font-bold flex items-center gap-2">
          {Icon ? <Icon size={14} className="text-accent" /> : <div className="w-1 h-1 bg-accent" />}
          {title}
        </div>
        {right}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function TacticalList({ items }) {
  const arr = Array.isArray(items) ? items : [];
  if (arr.length === 0) {
    return (
      <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest text-center py-4 border border-dashed border-zinc-200 dark:border-zinc-800">
        [ No Intel Available ]
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {arr.map((x, i) => (
        <li key={i} className="flex gap-3 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          <span className="text-accent text-[8px] mt-1.5">■</span>
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export default function ExerciseDrawer({
  open,
  exercise,
  onClose,
  canWrite,
  onArchive,
  onRestore,
  onEdit,
}) {
  const isArchived = Boolean(exercise?.isArchived);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const titleLine = useMemo(() => {
    return exercise?.name || "Unknown Action";
  }, [exercise]);

  if (!open) return null;

  // ✅ DRAWER MƏZMUNUNU DƏYİŞƏNƏ YIĞIRIQ (Portal üçün)
  const drawerContent = (
    <div className="fixed inset-0 z-[9999] flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-zinc-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
        aria-hidden="true" 
      />

      {/* Drawer Panel */}
      <aside className="relative h-full w-full max-w-[720px] bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right-full duration-300 ease-out">
        
        {/* --- HEADER --- */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-1.5 h-12 bg-accent shadow-[0_0_10px_rgba(212,244,88,0.4)]" />
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400 font-bold">
                  Exercise Profile
                </div>
                <div className="text-xl md:text-2xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter leading-none mt-1">
                  {titleLine}
                </div>
                <div className="mt-2 flex items-center gap-3 flex-wrap">
                  <Badge variant={isArchived ? "muted" : "default"}>
                    {isArchived ? "ARCHIVED" : "ACTIVE"}
                  </Badge>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                    ID: {exercise?.id || "—"} • {exercise?.slug || "—"}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
              title="Close Panel"
            >
              <X size={24} />
            </button>
          </div>

          {/* Controls */}
          <div className="mt-6 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={onEdit}
                disabled={!canWrite}
                className={cx(
                  "px-4 py-2 border font-mono text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-2 shadow-sm",
                  canWrite
                    ? "border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:border-accent hover:bg-accent hover:text-black"
                    : "border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/50 text-zinc-400 dark:text-zinc-600 cursor-not-allowed"
                )}
                title={!canWrite ? "Requires EXERCISES_WRITE permission" : "Edit Profile"}
              >
                <Pencil size={14} /> Edit
              </button>

              {isArchived ? (
                <button
                  onClick={onRestore}
                  disabled={!canWrite}
                  className={cx(
                    "px-4 py-2 border font-mono text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-2 shadow-sm",
                    canWrite
                      ? "border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:border-accent hover:bg-accent hover:text-black"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/50 text-zinc-400 dark:text-zinc-600 cursor-not-allowed"
                  )}
                  title={!canWrite ? "Requires EXERCISES_WRITE permission" : "Restore Profile"}
                >
                  <RefreshCw size={14} /> Restore
                </button>
              ) : (
                <button
                  onClick={onArchive}
                  disabled={!canWrite}
                  className={cx(
                    "px-4 py-2 border font-mono text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-2 shadow-sm",
                    canWrite
                      ? "border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-500 hover:text-white"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/50 text-zinc-400 dark:text-zinc-600 cursor-not-allowed"
                  )}
                  title={!canWrite ? "Requires EXERCISES_WRITE permission" : "Archive Profile"}
                >
                  <Archive size={14} /> Archive
                </button>
              )}
            </div>

            <div className="font-mono text-[9px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest text-right">
              <div><span className="text-zinc-300 dark:text-zinc-600">Upd:</span> {fmtDate(exercise?.updatedAt)}</div>
              <div className="mt-1"><span className="text-zinc-300 dark:text-zinc-600">Cre:</span> {fmtDate(exercise?.createdAt)}</div>
            </div>
          </div>
        </div>

        {/* --- BODY --- */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar">
          
          {/* FIELDS (Biomechanics Intel) */}
          <Section title="BIOMECHANICS INTEL" icon={Activity}>
            <div className="grid grid-cols-2 gap-6">
              {[
                ["Target Muscle Group", exercise?.muscleGroup],
                ["Body Part", exercise?.bodyPart],
                ["Required Equipment", exercise?.equipment],
                ["Difficulty Level", exercise?.level],
                ["Mechanics Type", exercise?.mechanics],
                ["Force Type", exercise?.force],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col">
                  <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-1">
                    {k}
                  </div>
                  <div className="text-sm text-zinc-900 dark:text-white font-bold truncate">
                    {v || "—"}
                  </div>
                </div>
              ))}
            </div>
          </Section>

          {/* SECONDARY MUSCLES */}
          <Section 
            title="SECONDARY ENGAGEMENT" 
            icon={Layers}
            right={
              <Badge variant="muted">
                Count: {Array.isArray(exercise?.secondaryMuscles) ? exercise.secondaryMuscles.length : 0}
              </Badge>
            }
          >
            <TacticalList items={exercise?.secondaryMuscles} />
          </Section>

          {/* INSTRUCTIONS */}
          <Section 
            title="EXECUTION PROTOCOL" 
            icon={ListChecks}
            right={
              <Badge variant="muted">
                Steps: {Array.isArray(exercise?.instructions) ? exercise.instructions.length : 0}
              </Badge>
            }
          >
            <TacticalList items={exercise?.instructions} />
          </Section>

          {/* TIPS */}
          <Section 
            title="TACTICAL TIPS" 
            icon={Lightbulb}
            right={
              <Badge variant="muted">
                Tips: {Array.isArray(exercise?.tips) ? exercise.tips.length : 0}
              </Badge>
            }
          >
            <TacticalList items={exercise?.tips} />
          </Section>

        </div>

        {/* --- FOOTER --- */}
        <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-3 font-bold uppercase text-xs tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            Close Panel
          </button>
        </div>
      </aside>
    </div>
  );

  // ✅ PORTAL İLƏ BODY-Ə GÖNDƏRİRİK
  return createPortal(drawerContent, document.body);
}