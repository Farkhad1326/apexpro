// src/admin/features/workouts/components/WorkoutEditModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, AlertTriangle, Save, Database, Braces, Code2 } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

function makeEmpty() {
  return {
    id: "",
    title: "",
    slug: "",
    image: "",
    thumbnail: "",
    meta: {
      days: 0,
      goal: "",
      muscle: "",
      equipment: "",
      level: "",
      author: "",
      rating: 0,
      reviews: 0,
    },
    descriptionHtml: "",
    schedule: [],
    isArchived: false,
  };
}

function safeJsonParse(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

// --- TACTICAL ATOMS ---
const Label = ({ children }) => (
  <div className="font-mono text-[9px] md:text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 font-bold mb-1.5 flex items-center gap-1.5">
    {children}
  </div>
);

const TacInput = ({ label, className = "", type = "text", ...props }) => (
  <div>
    {label ? <Label>{label}</Label> : null}
    <input
      type={type}
      className={cx(
        "w-full px-4 py-3 font-mono text-xs transition-all duration-300 rounded-none",
        "bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800",
        "text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600",
        "focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 focus:bg-white dark:focus:bg-zinc-900",
        className
      )}
      {...props}
    />
  </div>
);

export default function WorkoutEditModal({
  open,
  mode, // "create" | "edit"
  initialValue,
  canWrite,
  onClose,
  onSave,
}) {
  const init = useMemo(() => initialValue || makeEmpty(), [initialValue]);
  const [form, setForm] = useState(init);
  const [scheduleJson, setScheduleJson] = useState("[]");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const base = initialValue ? { ...makeEmpty(), ...initialValue } : makeEmpty();
    setForm(base);
    setScheduleJson(JSON.stringify(base.schedule || [], null, 2));
    setError("");
  }, [open, initialValue]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const setMeta = (key, value) => {
    setForm((p) => ({ ...p, meta: { ...(p.meta || {}), [key]: value } }));
  };

  const onSubmit = () => {
    if (!canWrite) return;

    const parsed = safeJsonParse(scheduleJson);
    if (parsed === null || !Array.isArray(parsed)) {
      setError("Schedule JSON parse failed. Must be a valid array of phases [ {...} ].");
      return;
    }

    setError("");

    const payload = {
      ...form,
      schedule: parsed,
    };

    onSave?.(payload);
  };

  const isEdit = mode === "edit";

  // ✅ DRAWER MƏZMUNUNU DƏYİŞƏNƏ YIĞIRIQ
  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-zinc-900/80 dark:bg-black/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
        aria-hidden="true" 
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-5xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200 rounded-none overflow-hidden">
        
        {/* --- HEADER --- */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-4">
            <div className="w-2 h-8 bg-accent shadow-[0_0_10px_rgba(212,244,88,0.4)]" />
            <div>
              <h2 className="text-xl md:text-2xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter leading-none">
                {isEdit ? "Modify Protocol" : "Initialize Protocol"}
              </h2>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="w-1.5 h-1.5 bg-accent animate-pulse" />
                <span className="font-mono text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em]">
                  Workout_Database
                </span>
              </div>
            </div>
          </div>

          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* --- ERROR BANNER --- */}
        {error && (
          <div className="m-6 mb-0 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 flex items-center gap-3 text-red-600 dark:text-red-400 font-mono text-xs font-bold uppercase tracking-wide">
            <AlertTriangle size={16} />
            {error}
          </div>
        )}

        {/* --- BODY (2 Columns) --- */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-6 h-full">
            
            {/* LEFT COLUMN: BASIC FIELDS */}
            <div className="flex flex-col border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm h-max">
              <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center gap-2">
                <Database size={14} className="text-accent" />
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500 dark:text-zinc-400">
                  Base Parameters
                </span>
              </div>

              <div className="p-5 space-y-5">
                <TacInput 
                  label="Title / Designation" 
                  value={form.title} 
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} 
                />
                
                <TacInput 
                  label="Slug (Optional)" 
                  value={form.slug} 
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} 
                />

                <div className="grid grid-cols-2 gap-5">
                  <TacInput 
                    type="number"
                    label="Days" 
                    value={form.meta?.days ?? 0} 
                    onChange={(e) => setMeta("days", Number(e.target.value))} 
                  />
                  <TacInput 
                    label="Difficulty Level" 
                    value={form.meta?.level || ""} 
                    onChange={(e) => setMeta("level", e.target.value)} 
                  />
                  <TacInput 
                    label="Primary Goal" 
                    value={form.meta?.goal || ""} 
                    onChange={(e) => setMeta("goal", e.target.value)} 
                  />
                  <TacInput 
                    label="Required Equip" 
                    value={form.meta?.equipment || ""} 
                    onChange={(e) => setMeta("equipment", e.target.value)} 
                  />
                  <TacInput 
                    label="Target Muscle" 
                    value={form.meta?.muscle || ""} 
                    onChange={(e) => setMeta("muscle", e.target.value)} 
                  />
                  <TacInput 
                    label="Author" 
                    value={form.meta?.author || ""} 
                    onChange={(e) => setMeta("author", e.target.value)} 
                  />
                </div>

                <div className="space-y-5 pt-2">
                  <TacInput 
                    label="Image URL" 
                    value={form.image || ""} 
                    onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))} 
                  />
                  <TacInput 
                    label="Thumbnail URL" 
                    value={form.thumbnail || ""} 
                    onChange={(e) => setForm((p) => ({ ...p, thumbnail: e.target.value }))} 
                  />
                </div>

                <div>
                  <Label>Description HTML</Label>
                  <textarea
                    value={form.descriptionHtml || ""}
                    onChange={(e) => setForm((p) => ({ ...p, descriptionHtml: e.target.value }))}
                    className={cx(
                      "w-full px-4 py-3 font-mono text-xs transition-all duration-300 rounded-none h-[140px] custom-scrollbar",
                      "bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800",
                      "text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600",
                      "focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 focus:bg-white dark:focus:bg-zinc-900"
                    )}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: SCHEDULE JSON */}
            <div className="flex flex-col border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm h-[600px] lg:h-auto min-h-[500px]">
              <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-between">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500 dark:text-zinc-400">
                  <Code2 size={14} className="text-accent" /> JSON Payload
                </div>
                <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500 bg-white dark:bg-zinc-950 px-2 py-0.5 border border-zinc-200 dark:border-zinc-800">
                  Array [ ]
                </div>
              </div>

              <div className="flex-1 p-5 flex flex-col relative group">
                <textarea
                  value={scheduleJson}
                  onChange={(e) => setScheduleJson(e.target.value)}
                  className={cx(
                    "w-full flex-1 p-4 font-mono text-xs md:text-sm leading-relaxed transition-all duration-300 rounded-none custom-scrollbar resize-none",
                    "bg-zinc-900 dark:bg-[#0d0d0d] border border-zinc-800 dark:border-zinc-800/80",
                    "text-green-400 dark:text-emerald-400 placeholder:text-zinc-700",
                    "focus:outline-none focus:border-accent dark:focus:border-accent shadow-inner"
                  )}
                  spellCheck={false}
                />
                <Braces size={64} className="absolute bottom-10 right-10 text-zinc-800 dark:text-zinc-900/50 pointer-events-none opacity-50" />
              </div>
            </div>

          </div>
        </div>

        {/* --- FOOTER --- */}
        <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex justify-end gap-4">
          <button
            onClick={onClose}
            className="px-8 py-4 font-bold uppercase text-xs tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={onSubmit}
            disabled={!canWrite}
            className={cx(
              "group px-8 py-4 font-black uppercase text-xs tracking-[0.2em] transition-all rounded-none flex items-center gap-3 disabled:opacity-50",
              canWrite 
                ? "bg-accent text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black shadow-sm"
                : "bg-zinc-200 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed"
            )}
            title={!canWrite ? "Requires WORKOUTS_WRITE permission" : ""}
          >
            {isEdit ? "Confirm Updates" : "Inject Protocol"} <Save size={16} />
          </button>
        </div>

      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}