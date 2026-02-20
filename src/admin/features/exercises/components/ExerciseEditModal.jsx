// src/admin/features/exercises/components/ExerciseEditModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, AlertTriangle, Save, Database, Code2 } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

function makeEmpty() {
  return {
    id: "",
    name: "",
    slug: "",
    muscleGroup: "",
    bodyPart: "",
    equipment: "",
    level: "",
    mechanics: "",
    force: "",
    secondaryMuscles: [],
    instructions: [],
    tips: [],
    image: "",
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

// Terminal-Style JSON Textarea
const TerminalTextarea = ({ label, value, onChange, heightClass = "h-[120px]" }) => (
  <div>
    <Label>{label}</Label>
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cx(
        "w-full p-4 font-mono text-xs md:text-sm leading-relaxed transition-all duration-300 rounded-none custom-scrollbar resize-none",
        "bg-zinc-900 dark:bg-[#0d0d0d] border border-zinc-800 dark:border-zinc-800/80",
        "text-green-400 dark:text-emerald-400 placeholder:text-zinc-700",
        "focus:outline-none focus:border-accent dark:focus:border-accent shadow-inner",
        heightClass
      )}
      spellCheck={false}
    />
  </div>
);

export default function ExerciseEditModal({
  open,
  mode, // "create" | "edit"
  initialValue,
  canWrite,
  onClose,
  onSave,
}) {
  const init = useMemo(() => initialValue || makeEmpty(), [initialValue]);
  const [form, setForm] = useState(init);

  const [secondaryJson, setSecondaryJson] = useState("[]");
  const [instructionsJson, setInstructionsJson] = useState("[]");
  const [tipsJson, setTipsJson] = useState("[]");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    const base = initialValue ? { ...makeEmpty(), ...initialValue } : makeEmpty();
    setForm(base);
    setSecondaryJson(JSON.stringify(base.secondaryMuscles || [], null, 2));
    setInstructionsJson(JSON.stringify(base.instructions || [], null, 2));
    setTipsJson(JSON.stringify(base.tips || [], null, 2));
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

  const onSubmit = () => {
    if (!canWrite) return;

    const sec = safeJsonParse(secondaryJson);
    const ins = safeJsonParse(instructionsJson);
    const tips = safeJsonParse(tipsJson);

    if (sec === null || !Array.isArray(sec)) return setError("Secondary Muscles JSON parse failed. Must be an array of strings.");
    if (ins === null || !Array.isArray(ins)) return setError("Instructions JSON parse failed. Must be an array of strings.");
    if (tips === null || !Array.isArray(tips)) return setError("Tips JSON parse failed. Must be an array of strings.");

    setError("");

    onSave?.({
      ...form,
      secondaryMuscles: sec,
      instructions: ins,
      tips,
    });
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
                {isEdit ? "Modify Exercise" : "Initialize Exercise"}
              </h2>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="w-1.5 h-1.5 bg-accent animate-pulse" />
                <span className="font-mono text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em]">
                  Exercise_Database
                </span>
                {isEdit && form.id && (
                  <>
                    <span className="text-zinc-300 dark:text-zinc-700 mx-1">•</span>
                    <span className="font-mono text-[9px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                      ID: {form.id}
                    </span>
                  </>
                )}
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-6">
            
            {/* LEFT COLUMN: BASIC FIELDS */}
            <div className="flex flex-col border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm">
              <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center gap-2">
                <Database size={14} className="text-accent" />
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500 dark:text-zinc-400">
                  Base Parameters
                </span>
              </div>

              <div className="p-5 space-y-5">
                <TacInput 
                  label="Name / Designation" 
                  value={form.name} 
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} 
                />
                
                <TacInput 
                  label="Slug (Optional)" 
                  value={form.slug} 
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} 
                />

                <div className="grid grid-cols-2 gap-5">
                  {[
                    ["muscleGroup", "Muscle Group"],
                    ["bodyPart", "Body Part"],
                    ["equipment", "Equipment"],
                    ["level", "Level"],
                    ["mechanics", "Mechanics"],
                    ["force", "Force Type"],
                  ].map(([key, label]) => (
                    <TacInput 
                      key={key}
                      label={label}
                      value={form[key] || ""} 
                      onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))} 
                    />
                  ))}
                </div>

                <div className="pt-2">
                  <TacInput 
                    label="Media Resource (Image URL)" 
                    value={form.image || ""} 
                    onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))} 
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: ARRAYS JSON */}
            <div className="flex flex-col border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm h-full">
              <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-between">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500 dark:text-zinc-400">
                  <Code2 size={14} className="text-accent" /> Array Payloads
                </div>
                <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500 bg-white dark:bg-zinc-950 px-2 py-0.5 border border-zinc-200 dark:border-zinc-800">
                  Array [ ]
                </div>
              </div>

              <div className="p-5 flex flex-col gap-5 flex-1 bg-zinc-100 dark:bg-zinc-950/30">
                <TerminalTextarea 
                  label="Secondary Muscles (JSON)"
                  value={secondaryJson}
                  onChange={setSecondaryJson}
                  heightClass="h-[100px]"
                />
                <TerminalTextarea 
                  label="Execution Instructions (JSON)"
                  value={instructionsJson}
                  onChange={setInstructionsJson}
                  heightClass="h-[140px]"
                />
                <TerminalTextarea 
                  label="Tactical Tips (JSON)"
                  value={tipsJson}
                  onChange={setTipsJson}
                  heightClass="h-[100px]"
                />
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
            title={!canWrite ? "Requires EXERCISES_WRITE permission" : ""}
          >
            {isEdit ? "Confirm Updates" : "Inject Protocol"} <Save size={16} />
          </button>
        </div>

      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}