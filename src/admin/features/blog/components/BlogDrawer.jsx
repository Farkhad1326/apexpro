import React, { useEffect, useMemo } from "react";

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
      ? "border-zinc-800 text-zinc-400"
      : variant === "danger"
      ? "border-red-900 text-red-300"
      : "border-zinc-700 text-zinc-200";
  return <span className={`${base} ${cls}`}>{children}</span>;
}

function Section({ title, right = null, children }) {
  return (
    <div className="border border-zinc-800 bg-zinc-950">
      <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />

      <aside className="absolute right-0 top-0 h-full w-full max-w-[820px] bg-black border-l border-zinc-800 shadow-2xl overflow-y-auto">
        <div className="px-4 py-4 border-b border-zinc-800">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-white text-lg font-semibold leading-tight">{titleLine}</div>
              <div className="mt-1 flex items-center gap-2 flex-wrap">
                <Badge variant={isArchived ? "muted" : "default"}>
                  {isArchived ? "archived" : "active"}
                </Badge>
                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                  {post?.slug || "-"}
                </span>
                <Badge variant="muted">{post?.status || "draft"}</Badge>
              </div>
            </div>

            <button
              onClick={onClose}
              className="border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300 hover:border-zinc-600"
            >
              Close
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <button
              onClick={onEdit}
              disabled={!canWrite}
              className={
                "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
                (canWrite
                  ? "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-600"
                  : "border-zinc-900 bg-zinc-950 text-zinc-600 cursor-not-allowed")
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
                  "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
                  (canWrite
                    ? "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-600"
                    : "border-zinc-900 bg-zinc-950 text-zinc-600 cursor-not-allowed")
                }
              >
                Restore
              </button>
            ) : (
              <button
                onClick={onArchive}
                disabled={!canWrite}
                className={
                  "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
                  (canWrite
                    ? "border-red-900 bg-zinc-950 text-red-300 hover:border-red-700"
                    : "border-zinc-900 bg-zinc-950 text-zinc-600 cursor-not-allowed")
                }
              >
                Archive
              </button>
            )}
          </div>

          <div className="mt-3 font-mono text-[10px] uppercase tracking-widest text-zinc-700">
            updated: {fmtDate(post?.updatedAt)} • created: {fmtDate(post?.createdAt)}
          </div>
        </div>

        <div className="p-4 space-y-4">
          <Section title="META">
            <div className="grid grid-cols-2 gap-3">
              {[
                ["category", post?.category],
                ["author", post?.author],
                ["read time", post?.readTime],
                ["published", post?.publishedLabel || post?.publishedAt || "-"],
              ].map(([k, v]) => (
                <div key={k}>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
                    {k}
                  </div>
                  <div className="text-sm text-zinc-200">{v || "-"}</div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="COVER">
            <div className="border border-zinc-800 bg-black overflow-hidden">
              {post?.imageUrl ? (
                <img
                  src={post.imageUrl}
                  alt={post.title || "cover"}
                  className="w-full h-[260px] object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="h-[120px] flex items-center justify-center font-mono text-[11px] text-zinc-600">
                  no image
                </div>
              )}
            </div>
          </Section>

          <Section title="EXCERPT">
            <div className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {post?.excerpt || "—"}
            </div>
          </Section>

          <Section title="CONTENT HTML" right={<Badge variant="muted">preview</Badge>}>
            <div className="border border-zinc-800 bg-black p-4">
              <div
                className="text-sm text-zinc-200 leading-relaxed space-y-3"
                dangerouslySetInnerHTML={{ __html: post?.contentHtml || "" }}
              />
              {!post?.contentHtml ? (
                <div className="font-mono text-[11px] text-zinc-600">empty</div>
              ) : null}
            </div>
          </Section>
        </div>
      </aside>
    </div>
  );
}
