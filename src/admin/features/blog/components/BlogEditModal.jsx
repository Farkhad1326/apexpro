import React, { useEffect, useMemo, useState } from "react";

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

  if (!open) return null;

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
      // keep empty string -> null handling in service normalize
      publishedAt: form.publishedAt ? form.publishedAt : null,
    });
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />

      <div className="absolute left-1/2 top-1/2 w-[1100px] max-w-[96vw] -translate-x-1/2 -translate-y-1/2 border border-zinc-800 bg-black shadow-2xl">
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300">
            {mode === "edit" ? "EDIT BLOG POST" : "CREATE BLOG POST"}
          </div>

          <button
            onClick={onClose}
            className="border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300 hover:border-zinc-600"
          >
            Close
          </button>
        </div>

        <div className="p-4 grid grid-cols-2 gap-4">
          {/* LEFT: meta */}
          <div className="border border-zinc-800 bg-zinc-950">
            <div className="px-4 py-3 border-b border-zinc-800">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                META
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                  title
                </div>
                <input
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  className="mt-1 w-full bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
                />
              </div>

              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                  slug (optional)
                </div>
                <input
                  value={form.slug || ""}
                  onChange={(e) => set("slug", e.target.value)}
                  className="mt-1 w-full bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  ["category", "category"],
                  ["author", "author"],
                  ["readTime", "read time"],
                  ["imageUrl", "cover image url"],
                ].map(([key, label]) => (
                  <div key={key} className={key === "imageUrl" ? "col-span-2" : ""}>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                      {label}
                    </div>
                    <input
                      value={form[key] || ""}
                      onChange={(e) => set(key, e.target.value)}
                      className="mt-1 w-full bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
                    />
                  </div>
                ))}
              </div>

              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                  excerpt
                </div>
                <textarea
                  value={form.excerpt}
                  onChange={(e) => set("excerpt", e.target.value)}
                  className="mt-1 w-full h-[110px] bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
                />
              </div>

              <div className="border border-zinc-800 bg-black p-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                    status
                  </div>

                  <select
                    value={form.status || "draft"}
                    onChange={(e) => set("status", e.target.value)}
                    className="bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
                  >
                    <option value="draft">draft</option>
                    <option value="published">published</option>
                  </select>

                  <button
                    type="button"
                    onClick={setPublishedNow}
                    className="border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-200 hover:border-zinc-600"
                  >
                    Publish now
                  </button>

                  <button
                    type="button"
                    onClick={clearPublished}
                    className="border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-200 hover:border-zinc-600"
                  >
                    Clear
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                      published label (optional)
                    </div>
                    <input
                      value={form.publishedLabel || ""}
                      onChange={(e) => set("publishedLabel", e.target.value)}
                      placeholder="e.g. 03 JAN 2026"
                      className="mt-1 w-full bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
                    />
                  </div>

                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                      publishedAt ISO (optional)
                    </div>
                    <input
                      value={form.publishedAt || ""}
                      onChange={(e) => set("publishedAt", e.target.value)}
                      placeholder="2026-01-03T12:00:00.000Z"
                      className="mt-1 w-full bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
                    />
                  </div>
                </div>

                {mode === "edit" ? (
                  <div className="mt-3 font-mono text-[10px] uppercase tracking-widest text-zinc-700">
                    id: {form.id || "-"}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* RIGHT: content */}
          <div className="border border-zinc-800 bg-zinc-950">
            <div className="px-4 py-3 border-b border-zinc-800">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
                CONTENT HTML
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-700 mt-1">
                stored as html string
              </div>
            </div>

            <div className="p-4 space-y-3">
              <textarea
                value={form.contentHtml || ""}
                onChange={(e) => set("contentHtml", e.target.value)}
                className="w-full h-[520px] bg-black border border-zinc-800 px-3 py-2 font-mono text-[12px] text-zinc-200 outline-none focus:border-zinc-600"
                placeholder="<p>...</p>"
              />

              <div className="border border-zinc-800 bg-black p-3">
                <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600 mb-2">
                  preview
                </div>
                <div
                  className="text-sm text-zinc-200 leading-relaxed space-y-3"
                  dangerouslySetInnerHTML={{ __html: form.contentHtml || "" }}
                />
                {!form.contentHtml ? (
                  <div className="font-mono text-[11px] text-zinc-600 mt-2">empty</div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-zinc-800 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-200 hover:border-zinc-600"
          >
            Cancel
          </button>

          <button
            onClick={submit}
            disabled={!canWrite}
            className={
              "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
              (canWrite
                ? "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-600"
                : "border-zinc-900 bg-zinc-950 text-zinc-600 cursor-not-allowed")
            }
            title={!canWrite ? "Requires BLOG_WRITE" : ""}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
