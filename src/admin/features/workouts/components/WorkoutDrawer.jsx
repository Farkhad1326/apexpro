import React, { useEffect, useMemo } from "react";
import { createPortal } from "react-dom"; // ✅ Portal üçün
import { X, Pencil, Archive, RefreshCw, Activity, Layers, Dumbbell } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers"; // cx utiliti

// --- HELPERS ---
function stripHtml(html) {
  const s = typeof html === "string" ? html : "";
  return s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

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
      <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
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

export default function WorkoutDrawer({
  open,
  workout,
  onClose,
  canWrite,
  onArchive,
  onRestore,
  onEdit,
}) {
  const isArchived = Boolean(workout?.isArchived);
  const plainDesc = useMemo(() => stripHtml(workout?.descriptionHtml), [workout]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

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
                  Workout Protocol
                </div>
                <div className="text-xl md:text-2xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter leading-none mt-1">
                  {workout?.title || "Unknown Routine"}
                </div>
                <div className="mt-2 flex items-center gap-3 flex-wrap">
                  <Badge variant={isArchived ? "muted" : "default"}>
                    {isArchived ? "ARCHIVED" : "ACTIVE"}
                  </Badge>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                    ID: {workout?.slug || "—"}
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
                title={!canWrite ? "Requires WORKOUTS_WRITE permission" : "Edit Protocol"}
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
                  title={!canWrite ? "Requires WORKOUTS_WRITE permission" : "Restore Protocol"}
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
                  title={!canWrite ? "Requires WORKOUTS_WRITE permission" : "Archive Protocol"}
                >
                  <Archive size={14} /> Archive
                </button>
              )}
            </div>

            <div className="font-mono text-[9px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest text-right">
              <div><span className="text-zinc-300 dark:text-zinc-600">Upd:</span> {fmtDate(workout?.updatedAt)}</div>
              <div className="mt-1"><span className="text-zinc-300 dark:text-zinc-600">Cre:</span> {fmtDate(workout?.createdAt)}</div>
            </div>
          </div>
        </div>

        {/* --- BODY --- */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">
          
          {/* META INTEL */}
          <Section
            title="META INTEL"
            icon={Activity}
            right={
              <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400 font-bold bg-zinc-100 dark:bg-zinc-800 px-2 py-1 border border-zinc-200 dark:border-zinc-700">
                Duration: {workout?.meta?.days ?? "—"} Days
              </span>
            }
          >
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {[
                ["Primary Goal", workout?.meta?.goal],
                ["Diff Level", workout?.meta?.level],
                ["Target Muscle", workout?.meta?.muscle],
                ["Required Equip", workout?.meta?.equipment],
                ["Protocol Author", workout?.meta?.author],
                ["Rating / Reviews", `${workout?.meta?.rating ?? "—"} / ${workout?.meta?.reviews ?? "—"}`],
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

          {/* DESCRIPTION */}
          <Section title="PROTOCOL BRIEFING" icon={Layers} right={<Badge variant="muted">Preview</Badge>}>
            {plainDesc ? (
              <div className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed italic border-l-2 border-zinc-200 dark:border-zinc-700 pl-4 whitespace-pre-wrap">
                {plainDesc.length > 800 ? plainDesc.slice(0, 800) + "…" : plainDesc}
              </div>
            ) : (
              <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest text-center py-4 border border-dashed border-zinc-200 dark:border-zinc-800">
                [ No Briefing Data ]
              </div>
            )}
          </Section>

          {/* SCHEDULE */}
          <Section
            title="OPERATIONAL SCHEDULE"
            icon={Dumbbell}
            right={
              <Badge variant="muted">
                Phases: {Array.isArray(workout?.schedule) ? workout.schedule.length : 0}
              </Badge>
            }
          >
            {!Array.isArray(workout?.schedule) || workout.schedule.length === 0 ? (
              <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest text-center py-6 border border-dashed border-zinc-200 dark:border-zinc-800">
                [ No Operational Schedule Configured ]
              </div>
            ) : (
              <div className="space-y-6 pb-6">
                {workout.schedule.map((ph, idx) => (
                  <div key={`${ph?.phaseName || "phase"}_${idx}`} className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 shadow-sm">
                    {/* Phase Header */}
                    <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900/80 flex items-center justify-between">
                      <div className="text-sm text-zinc-900 dark:text-white font-bold uppercase tracking-tight">
                        {ph?.phaseName || `Phase // 0${idx + 1}`}
                      </div>
                      <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-500 bg-white dark:bg-zinc-950 px-2 py-1 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                        Dur: {ph?.duration || "—"}
                      </div>
                    </div>

                    {/* Phase Body (Exercises) */}
                    <div className="p-4">
                      {!Array.isArray(ph?.exercises) || ph.exercises.length === 0 ? (
                        <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest py-2">
                          [ No Action Items Assigned ]
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {ph.exercises.map((ex, eidx) => (
                            <div
                              key={`${ex?.id || "ex"}_${eidx}`}
                              className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 group hover:border-accent dark:hover:border-accent transition-colors shadow-sm relative overflow-hidden"
                            >
                              <div className="absolute left-0 top-0 bottom-0 w-1 bg-zinc-200 dark:bg-zinc-800 group-hover:bg-accent transition-colors" />
                              
                              <div className="flex items-start justify-between gap-3 ml-2">
                                <div>
                                  <div className="text-sm text-zinc-900 dark:text-white font-bold">
                                    {ex?.name || "Unknown Action"}
                                  </div>
                                  <div className="mt-1.5 font-mono text-[9px] md:text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                                    Sets: <span className="text-zinc-900 dark:text-zinc-300 font-bold">{ex?.sets ?? "—"}</span> • 
                                    Reps: <span className="text-zinc-900 dark:text-zinc-300 font-bold">{ex?.reps || "—"}</span>
                                  </div>
                                </div>
                                <div className="font-mono text-[9px] text-zinc-400 dark:text-zinc-600 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 border border-zinc-100 dark:border-zinc-800">
                                  #{ex?.id ?? eidx + 1}
                                </div>
                              </div>

                              {ex?.note ? (
                                <div className="mt-3 ml-2 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed bg-zinc-50 dark:bg-zinc-900/50 p-2 border border-dashed border-zinc-200 dark:border-zinc-800">
                                  <span className="font-mono text-[9px] uppercase font-bold text-zinc-900 dark:text-white mr-1">Note:</span>
                                  {ex.note}
                                </div>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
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

  // ✅ PORTAL İLƏ BODY-Ə GÖNDƏRİRİK (Sidebar-ın üstünə çıxır)
  return createPortal(drawerContent, document.body);
}