import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { sanitizeHtml } from "@/shared/lib/sanitizeHtml";

function fmtDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString();
}

function Badge({ children, variant = "default" }) {
  const base =
    "inline-flex items-center border px-2 py-1 font-mono text-[10px] uppercase tracking-widest";

  const cls =
    variant === "muted"
      ? "border-zinc-200 text-zinc-500 dark:border-zinc-800 dark:text-zinc-400"
      : variant === "danger"
      ? "border-red-200 text-red-700 dark:border-red-900 dark:text-red-300"
      : "border-zinc-300 text-zinc-700 dark:border-zinc-700 dark:text-zinc-200";

  return <span className={`${base} ${cls}`}>{children}</span>;
}

function Section({ title, right = null, children }) {
  return (
    <div className="border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
          {title}
        </div>
        {right}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export default function BlogDrawer({
  open,
  post,
  onClose,
  canWrite,
  onEdit,
  onArchive,
  onRestore,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isArchived = Boolean(post?.isArchived);
  const titleLine = useMemo(() => {
    const t = post?.title || "Post";
    const id = post?.id || "-";
    return `${t} • ${id}`;
  }, [post]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  // Arxa planın scroll olmasının qarşısını almaq üçün
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open || !mounted) return null;

  const drawerContent = (
    // z-index 60-dan 99999-a qaldırıldı
    <div className="fixed inset-0 z-[99999]">
      <div
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="absolute right-0 top-0 h-full w-full max-w-[820px] bg-white text-zinc-900 border-l border-zinc-200 shadow-2xl overflow-y-auto dark:bg-black dark:text-zinc-50 dark:border-zinc-800">
        <div className="px-4 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-col sm:flex-row sm:items-start items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-zinc-900 dark:text-white text-base sm:text-lg font-semibold leading-tight break-words">
                {titleLine}
              </div>

              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <Badge variant={isArchived ? "muted" : "default"}>
                  {isArchived ? "archived" : "active"}
                </Badge>

                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-600 break-all">
                  {post?.slug || "-"}
                </span>

                <Badge variant="muted">{post?.status || "draft"}</Badge>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full sm:w-auto border border-zinc-200 bg-white px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600"
            >
              Close
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <button
              onClick={onEdit}
              disabled={!canWrite}
              className={
                "w-full sm:w-auto border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
                (canWrite
                  ? "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600"
                  : "border-zinc-200 bg-white text-zinc-400 cursor-not-allowed dark:border-zinc-900 dark:bg-zinc-950 dark:text-zinc-600")
              }
              title={!canWrite ? "Requires BLOG_WRITE" : ""}
            >
              Edit
            </button>

            {isArchived ? (
              <button
                onClick={onRestore}
                disabled={!canWrite}
                className={
                  "w-full sm:w-auto border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
                  (canWrite
                    ? "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600"
                    : "border-zinc-200 bg-white text-zinc-400 cursor-not-allowed dark:border-zinc-900 dark:bg-zinc-950 dark:text-zinc-600")
                }
              >
                Restore
              </button>
            ) : (
              <button
                onClick={onArchive}
                disabled={!canWrite}
                className={
                  "w-full sm:w-auto border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
                  (canWrite
                    ? "border-red-200 bg-white text-red-700 hover:border-red-300 dark:border-red-900 dark:bg-zinc-950 dark:text-red-300 dark:hover:border-red-700"
                    : "border-zinc-200 bg-white text-zinc-400 cursor-not-allowed dark:border-zinc-900 dark:bg-zinc-950 dark:text-zinc-600")
                }
              >
                Archive
              </button>
            )}
          </div>

          <div className="mt-3 font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-700">
            updated: {fmtDate(post?.updatedAt)} • created: {fmtDate(post?.createdAt)}
          </div>
        </div>

        <div className="p-4 space-y-4">
          <Section title="META">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ["category", post?.category],
                ["author", post?.author],
                ["read time", post?.readTime],
                ["published", post?.publishedLabel || post?.publishedAt || "-"],
              ].map(([k, v]) => (
                <div key={k}>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-600">
                    {k}
                  </div>
                  <div className="text-sm text-zinc-900 dark:text-zinc-200 break-words">
                    {v || "-"}
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="COVER">
            <div className="border border-zinc-200 bg-zinc-50 overflow-hidden dark:border-zinc-800 dark:bg-black">
              {post?.imageUrl ? (
                <img
                  src={post.imageUrl}
                  alt={post.title || "cover"}
                  className="w-full h-[220px] sm:h-[260px] object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="h-[120px] flex items-center justify-center font-mono text-[11px] text-zinc-500 dark:text-zinc-600">
                  no image
                </div>
              )}
            </div>
          </Section>

          <Section title="EXCERPT">
            <div className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {post?.excerpt || "—"}
            </div>
          </Section>

          <Section title="CONTENT HTML" right={<Badge variant="muted">preview</Badge>}>
            <div className="border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-black">
              <div
                className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed space-y-3"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(post?.contentHtml || "") }}
              />
              {!post?.contentHtml ? (
                <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-600">
                  empty
                </div>
              ) : null}
            </div>
          </Section>
        </div>
      </aside>
    </div>
  );

  return createPortal(drawerContent, document.body);
}