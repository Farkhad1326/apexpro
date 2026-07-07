import React from "react";
import BlogRow from "./BlogRow";

export default function BlogGrid({ rows, onSelect }) {
  const items = Array.isArray(rows) ? rows : [];

  const thCls =
    "px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600 dark:text-zinc-500 whitespace-nowrap";

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-zinc-50 dark:bg-black sticky top-0 z-10">
          <tr className="border-b border-zinc-200 dark:border-zinc-800">
            <th className={thCls}>Post</th>
            <th className={thCls}>Category</th>
            <th className={thCls}>Author</th>
            <th className={thCls}>Status</th>
            <th className={thCls}>Published</th>
            <th className={thCls}>Updated</th>
            <th className={thCls}>State</th>
          </tr>
        </thead>

        <tbody>
          {items.length === 0 ? (
            <tr>
              <td className="px-4 py-4" colSpan={7}>
                <div className="font-mono text-[11px] text-zinc-600 dark:text-zinc-500">
                  No results.
                </div>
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