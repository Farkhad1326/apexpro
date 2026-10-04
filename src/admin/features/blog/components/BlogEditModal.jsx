import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { sanitizeHtml } from "@/shared/lib/sanitizeHtml";

function makeEmpty() {
  return {
    id: "",
    title: "",
    slug: "",
    excerpt: "",
    category: "",
    author: "",
    readTime: "",
    imageUrl: "",
    contentHtml: "",
    status: "draft", // draft|published
    publishedLabel: "",
    publishedAt: "", // ISO string optional
  };
}

export default function BlogEditModal({
  open,
  mode, // create|edit
  initialValue,
  canWrite,
  onClose,
  onSave,
}) {
  const init = useMemo(() => initialValue || makeEmpty(), [initialValue]);
  const [form, setForm] = useState(init);

  // SSR-safe mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const base = initialValue ? { ...makeEmpty(), ...initialValue } : makeEmpty();
    setForm({
      ...base,
      publishedAt: base.publishedAt || "",
      status: base.status || "draft",
    });
  }, [open, initialValue]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // ✅ Prevent background scroll while open (+ scrollbar compensation)
  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPaddingRight = body.style.paddingRight;

    const scrollbarW = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarW > 0) body.style.paddingRight = `${scrollbarW}px`;

    body.style.overflow = "hidden";

    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPaddingRight;
    };
  }, [open]);

  // ✅ Əgər modallar açıq deyilsə və ya tam mount olunmayıbsa heç nə render etmə
  if (!open || !mounted) return null;

  const set = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const setPublishedNow = () => {
    const iso = new Date().toISOString();
    set("publishedAt", iso);
    set("status", "published");
  };

  const clearPublished = () => {
    set("publishedAt", "");
    set("publishedLabel", "");
    set("status", "draft");
  };

  const submit = () => {
    if (!canWrite) return;
    onSave?.({
      ...form,
      publishedAt: form.publishedAt ? form.publishedAt : null,
    });
  };

  // ✅ RƏNG DƏYİŞİKLİYİ (Light: Emerald, Dark: Lime/Accent)
  const fieldBase =
    "mt-1 w-full border px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:focus:border-accent transition-colors";
  const inputCls =
    "bg-white text-zinc-900 border-zinc-200 dark:bg-black dark:text-zinc-200 dark:border-zinc-800";
  const textareaCls =
    "bg-white text-zinc-900 border-zinc-200 dark:bg-black dark:text-zinc-200 dark:border-zinc-800 custom-scrollbar";
  const panelCls =
    "border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950";
  const subTitleCls =
    "font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-600";
  const titleCls =
    "font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-600 dark:text-accent";

  const btnBase = "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors";
  const btnNeutral =
    "border-zinc-200 bg-white text-zinc-900 hover:border-emerald-500 hover:text-emerald-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-accent dark:hover:text-accent";
  const btnDisabled =
    "border-zinc-200 bg-white text-zinc-400 cursor-not-allowed dark:border-zinc-900 dark:bg-zinc-950 dark:text-zinc-600";

  // ✅ z-[9999] ƏLAVƏ EDİLDİ (ExerciseEditModal-da olduğu kimi)
  const modalContent = (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 isolate z-[9999]"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop (blur guaranteed) */}
      <div
        className="absolute inset-0 bg-zinc-900/80 dark:bg-black/80"
        style={{ backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-6xl bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col max-h-[95vh] overflow-hidden z-10">
        {/* Header */}
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-900/50">
          <div className={titleCls}>
            {mode === "edit" ? "EDIT BLOG POST" : "CREATE BLOG POST"}
          </div>

          <button onClick={onClose} className={`${btnBase} w-auto ${btnNeutral}`}>
            Close
          </button>
        </div>

        {/* Body (scrollable) */}
        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 overflow-y-auto custom-scrollbar">
          {/* LEFT: meta */}
          <div className={panelCls}>
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-600 dark:text-zinc-400">
                META
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <div className={subTitleCls}>title</div>
                <input
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className={`${fieldBase} ${inputCls}`}
                />
              </div>

              <div>
                <div className={subTitleCls}>slug (optional)</div>
                <input
                  value={form.slug || ""}
                  onChange={(e) => set("slug", e.target.value)}
                  className={`${fieldBase} ${inputCls}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ["category", "category"],
                  ["author", "author"],
                  ["readTime", "read time"],
                  ["imageUrl", "cover image url"],
                ].map(([key, label]) => (
                  <div key={key} className={key === "imageUrl" ? "sm:col-span-2" : ""}>
                    <div className={subTitleCls}>{label}</div>
                    <input
                      value={form[key] || ""}
                      onChange={(e) => set(key, e.target.value)}
                      className={`${fieldBase} ${inputCls}`}
                    />
                  </div>
                ))}
              </div>

              <div>
                <div className={subTitleCls}>excerpt</div>
                <textarea
                  value={form.excerpt}
                  onChange={(e) => set("excerpt", e.target.value)}
                  className={`mt-1 w-full h-[110px] border px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:focus:border-accent transition-colors ${textareaCls} resize-none`}
                />
              </div>

              <div className="border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-black">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className={subTitleCls}>status</div>

                  <select
                    value={form.status || "draft"}
                    onChange={(e) => set("status", e.target.value)}
                    className={`border px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:focus:border-accent transition-colors ${inputCls} border-zinc-200 dark:border-zinc-800`}
                  >
                    <option value="draft">draft</option>
                    <option value="published">published</option>
                  </select>

                  <button type="button" onClick={setPublishedNow} className={`${btnBase} ${btnNeutral}`}>
                    Publish now
                  </button>

                  <button type="button" onClick={clearPublished} className={`${btnBase} ${btnNeutral}`}>
                    Clear
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className={subTitleCls}>published label (optional)</div>
                    <input
                      value={form.publishedLabel || ""}
                      onChange={(e) => set("publishedLabel", e.target.value)}
                      placeholder="e.g. 03 JAN 2026"
                      className={`${fieldBase} ${inputCls}`}
                    />
                  </div>

                  <div>
                    <div className={subTitleCls}>publishedAt ISO (optional)</div>
                    <input
                      value={form.publishedAt || ""}
                      onChange={(e) => set("publishedAt", e.target.value)}
                      placeholder="2026-01-03T12:00:00.000Z"
                      className={`${fieldBase} ${inputCls}`}
                    />
                  </div>
                </div>

                {mode === "edit" ? (
                  <div className="mt-3 font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-700">
                    id: {form.id || "-"}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* RIGHT: content */}
          <div className={panelCls}>
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-600 dark:text-zinc-400">
                CONTENT HTML
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-700 mt-1">
                stored as html string
              </div>
            </div>

            <div className="p-4 space-y-3">
              <textarea
                value={form.contentHtml || ""}
                onChange={(e) => set("contentHtml", e.target.value)}
                className={`w-full h-[320px] sm:h-[420px] lg:h-[520px] border px-3 py-2 font-mono text-[12px] outline-none focus:border-emerald-500 dark:focus:border-accent transition-colors ${textareaCls} resize-none`}
                placeholder="<p>...</p>"
              />

              <div className="border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-black">
                <div className={`${subTitleCls} mb-2`}>preview</div>
                <div
                  className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed space-y-3"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(form.contentHtml || "") }}
                />
                {!form.contentHtml ? (
                  <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-600 mt-2">
                    empty
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2 bg-zinc-50 dark:bg-zinc-900/50">
          <button onClick={onClose} className={`${btnBase} ${btnNeutral}`}>
            Cancel
          </button>

          <button
            onClick={submit}
            disabled={!canWrite}
            className={`${btnBase} ${
              canWrite 
                ? "bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600 dark:bg-accent dark:text-black dark:border-accent dark:hover:bg-accent/90" 
                : btnDisabled
            }`}
            title={!canWrite ? "Requires BLOG_WRITE" : ""}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );

  // ✅ BİRBAŞA document.body-yə render edilir
  return createPortal(modalContent, document.body);
}