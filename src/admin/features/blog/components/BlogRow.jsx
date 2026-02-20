import React from "react";

function fmtDateShort(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString();
}

function Badge({ children, muted = false }) {
  return (
    <span
      className={
        "inline-flex items-center border px-2 py-1 font-mono text-[10px] uppercase tracking-widest " +
        (muted ? "border-zinc-800 text-zinc-400" : "border-zinc-700 text-zinc-200")
      }
    >
      {children}
    </span>
  );
}

export default function BlogRow({ post, onClick }) {
  const isArchived = Boolean(post?.isArchived);
  const updated = fmtDateShort(post?.updatedAt);
  const pub = post?.publishedLabel || (post?.publishedAt ? fmtDateShort(post.publishedAt) : "-");
  const status = post?.status || "draft";

  const img = post?.imageUrl || "";

  return (
    <tr
      onClick={() => onClick?.(post)}
      className="border-b border-zinc-900 hover:bg-zinc-950 cursor-pointer"
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative w-14 h-10 border border-zinc-800 bg-black overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center font-mono text-[9px] uppercase tracking-widest text-zinc-700">
              img
            </div>
            {img ? (
              <img
                src={img}
                alt={post?.title || "post"}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : null}
          </div>

          <div>
            <div className="text-sm text-zinc-200">{post?.title || "-"}</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600 mt-1">
              {post?.id || "-"} • {post?.slug || "-"}
            </div>
          </div>
        </div>
      </td>

      <td className="px-4 py-3 text-sm text-zinc-300">{post?.category || "-"}</td>
      <td className="px-4 py-3 text-sm text-zinc-300">{post?.author || "-"}</td>
      <td className="px-4 py-3 text-sm text-zinc-300">{status}</td>
      <td className="px-4 py-3 text-sm text-zinc-300">{pub}</td>
      <td className="px-4 py-3 text-sm text-zinc-400">{updated}</td>

      <td className="px-4 py-3">
        <Badge muted={isArchived}>{isArchived ? "archived" : "active"}</Badge>
      </td>
    </tr>
  );
}
