import React from "react";
import BlogRow from "./BlogRow";

export default function BlogGrid({ rows, onSelect }) {
  const items = Array.isArray(rows) ? rows : [];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-black">
          <tr className="border-b border-zinc-800">
            <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Post
            </th>
            <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Category
            </th>
            <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Author
            </th>
            <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Status
            </th>
            <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Published
            </th>
            <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Updated
            </th>
            <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              State
            </th>
          </tr>
        </thead>

        <tbody>
          {items.length === 0 ? (
            <tr>
              <td className="px-4 py-4" colSpan={7}>
                <div className="font-mono text-[11px] text-zinc-500">No results.</div>
              </td>
            </tr>
          ) : (
            items.map((p) => <BlogRow key={p.id} post={p} onClick={onSelect} />)
          )}
        </tbody>
      </table>
    </div>
  );
}
