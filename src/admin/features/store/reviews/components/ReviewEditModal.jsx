// src/admin/features/reviews/components/ReviewEditModal.jsx
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom"; // ✅ Portal importu
import { X, AlertTriangle, Star, Save } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

// --------- TINY TACTICAL ATOMS (HYBRID DESIGN) ----------
const Label = ({ children }) => (
  <div className="font-mono text-[9px] md:text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 font-bold">
    {children}
  </div>
);

const TacInput = ({ label, className = "", ...props }) => (
  <div className="space-y-2">
    {label ? <Label>{label}</Label> : null}
    <input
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

const TacTextarea = ({ label, className = "", ...props }) => (
  <div className="space-y-2">
    {label ? <Label>{label}</Label> : null}
    <textarea
      className={cx(
        "w-full px-4 py-3 font-mono text-xs transition-all duration-300 rounded-none custom-scrollbar min-h-[120px]",
        "bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800",
        "text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600",
        "focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 focus:bg-white dark:focus:bg-zinc-900",
        className
      )}
      {...props}
    />
  </div>
);

const TacSelect = ({ label, className = "", children, ...props }) => (
  <div className="space-y-2">
    {label ? <Label>{label}</Label> : null}
    <select
      className={cx(
        "w-full px-4 py-3 font-mono text-xs transition-all duration-300 rounded-none appearance-none cursor-pointer",
        "bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800",
        "text-zinc-900 dark:text-white",
        "focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 focus:bg-white dark:focus:bg-zinc-900",
        className
      )}
      {...props}
    >
      {children}
    </select>
  </div>
);

const TacCheckbox = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-3 cursor-pointer group select-none">
    <div
      className={cx(
        "w-4 h-4 border flex items-center justify-center transition-all duration-200 rounded-none",
        checked
          ? "bg-accent border-accent shadow-[0_0_10px_rgba(212,244,88,0.3)]"
          : "bg-transparent border-zinc-300 dark:border-zinc-700 group-hover:border-zinc-500 dark:group-hover:border-zinc-500"
      )}
    >
      <div 
        className={cx(
          "w-2 h-2 bg-zinc-950 transition-transform duration-200",
          checked ? "scale-100" : "scale-0"
        )} 
      />
    </div>
    <span
      className={cx(
        "font-mono text-[10px] md:text-[11px] uppercase tracking-widest font-bold transition-colors",
        checked ? "text-zinc-900 dark:text-white" : "text-zinc-500 group-hover:text-zinc-800 dark:group-hover:text-zinc-300"
      )}
    >
      {label}
    </span>
    <input type="checkbox" className="hidden" checked={checked} onChange={onChange} />
  </label>
);

// --------- HELPERS ----------
const safeStr = (v) => String(v ?? "").trim();
const clampRating = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 5;
  return Math.min(5, Math.max(1, Math.round(n)));
};

const buildForm = (initial) => ({
  id: safeStr(initial?.id),
  productId: safeStr(initial?.productId),
  rating: clampRating(initial?.rating ?? 5),
  title: safeStr(initial?.title),
  comment: safeStr(initial?.comment),
  userName: safeStr(initial?.userName || initial?.customerName || initial?.name),
  verified: Boolean(initial?.verified ?? true),
  createdAt: safeStr(initial?.createdAt),
});

export default function ReviewEditModal({
  open,
  initial,
  productOptions = [],
  onClose,
  onSaved,
  onSave,
}) {
  const isEdit = Boolean(initial?.id);

  const [form, setForm] = useState(() => buildForm(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(buildForm(initial));
    setError("");
    setSaving(false);
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const hasProducts = useMemo(() => Array.isArray(productOptions) && productOptions.length > 0, [productOptions]);

  if (!open) return null;

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e?.preventDefault?.();
    setError("");

    const payload = {
      id: form.id || undefined,
      productId: safeStr(form.productId),
      rating: clampRating(form.rating),
      title: safeStr(form.title),
      comment: safeStr(form.comment),
      userName: safeStr(form.userName),
      verified: Boolean(form.verified),
      createdAt: form.createdAt || undefined,
    };

    if (!payload.productId) return setError("Product is required.");
    if (!payload.userName) return setError("Customer name is required.");
    if (!payload.comment) return setError("Comment is required.");

    try {
      setSaving(true);
      const saved = onSave ? await Promise.resolve(onSave(payload)) : payload;
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      setError(err?.message || "Failed to save review.");
    } finally {
      setSaving(false);
    }
  };

  // ✅ MODAL CONTENT (Teleport ediləcək hissə)
  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 md:p-6">
      
      {/* Backdrop */}
      <div className="absolute inset-0 bg-zinc-900/80 dark:bg-black/80 backdrop-blur-sm transition-opacity" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative w-full max-w-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200 rounded-none overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-4">
            <div className="w-2 h-8 bg-accent shadow-[0_0_10px_rgba(212,244,88,0.4)]" />
            <div>
              <h2 className="text-xl md:text-2xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter leading-none">
                {isEdit ? "Modify Review" : "Inject Review"}
              </h2>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="w-1.5 h-1.5 bg-accent animate-pulse" />
                <span className="font-mono text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em]">
                  Store_Reviews • LocalStorage
                </span>
              </div>
            </div>
          </div>

          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="m-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 flex items-center gap-3 text-red-600 dark:text-red-400 font-mono text-xs font-bold uppercase tracking-wide">
            <AlertTriangle size={16} />
            {error}
          </div>
        )}

        {/* Body */}
        <form onSubmit={submit} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-10 custom-scrollbar">
          
          {/* Target Product */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="h-px w-8 bg-accent" />
              <span className="font-black italic text-zinc-900 dark:text-white uppercase text-lg tracking-tighter">Target Product</span>
            </div>

            {hasProducts ? (
              <TacSelect label="Product" value={form.productId} onChange={(e) => set("productId", e.target.value)}>
                <option value="" className="bg-white dark:bg-zinc-950 text-zinc-500">
                  Select product...
                </option>
                {productOptions.map((p) => {
                  const id = String(p?.id ?? "");
                  const title = String(p?.title ?? p?.name ?? p?.slug ?? id);
                  return (
                    <option key={id} value={id} className="bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white">
                      {title}
                    </option>
                  );
                })}
              </TacSelect>
            ) : (
              <TacInput label="Product ID" value={form.productId} onChange={(e) => set("productId", e.target.value)} placeholder="Paste productId..." />
            )}
          </div>

          {/* Customer + Rating */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="h-px w-8 bg-accent" />
              <span className="font-black italic text-zinc-900 dark:text-white uppercase text-lg tracking-tighter">Customer & Rating</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TacInput label="Customer Name" value={form.userName} onChange={(e) => set("userName", e.target.value)} placeholder="e.g. Farhad Askarov" />

              {/* Taktiki Rating Seçimi */}
              <div className="space-y-2">
                <Label>Rating Level</Label>
                <div className="flex items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 px-4 py-3 transition-colors">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = n <= Number(form.rating || 0);
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => set("rating", n)}
                          className={cx(
                            "p-1 transition-all duration-300",
                            active 
                              ? "text-accent drop-shadow-[0_0_5px_rgba(212,244,88,0.5)] scale-110" 
                              : "text-zinc-300 dark:text-zinc-600 hover:text-zinc-400 dark:hover:text-zinc-500 hover:scale-110"
                          )}
                          aria-label={`Set rating ${n}`}
                        >
                          <Star size={18} fill={active ? "currentColor" : "none"} strokeWidth={active ? 0 : 2} />
                        </button>
                      );
                    })}
                  </div>
                  <div className="font-mono text-xs font-black text-zinc-900 dark:text-white bg-zinc-200 dark:bg-zinc-900 px-2 py-0.5 border border-zinc-300 dark:border-zinc-800">
                    {clampRating(form.rating)}/5
                  </div>
                </div>
              </div>
            </div>

            {/* Checkbox & Date */}
            <div className="flex flex-wrap items-center justify-between gap-6 pt-2 bg-zinc-50 dark:bg-zinc-900/30 p-4 border border-zinc-200 dark:border-zinc-800">
              <TacCheckbox label="Verified Purchase" checked={form.verified} onChange={(e) => set("verified", e.target.checked)} />
              {form.createdAt ? (
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  Log_Created: <span className="text-zinc-900 dark:text-zinc-300 ml-1">{form.createdAt}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Review Content */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="h-px w-8 bg-accent" />
              <span className="font-black italic text-zinc-900 dark:text-white uppercase text-lg tracking-tighter">Review Intel</span>
            </div>

            <TacInput label="Intel Subject (Title)" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Short title (optional)" />
            <TacTextarea label="Intel Body (Comment)" value={form.comment} onChange={(e) => set("comment", e.target.value)} placeholder="Write the review comment..." />
          </div>
        </form>

        {/* Footer */}
        <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex justify-end gap-4">
          <button type="button" onClick={onClose} className="px-8 py-4 font-bold uppercase text-xs tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
            Cancel
          </button>

          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="group px-8 py-4 bg-accent text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black font-black uppercase text-xs tracking-[0.2em] transition-all rounded-none flex items-center gap-3 disabled:opacity-50"
          >
            {saving ? "Saving..." : <>{isEdit ? "Confirm Updates" : "Save Review"} <Save size={16} /></>}
          </button>
        </div>
      </div>
    </div>
  );

  // ✅ Portal vasitəsilə <body> daxilinə çıxarırıq (Sidebar-ın üstünə)
  return createPortal(modalContent, document.body);
}