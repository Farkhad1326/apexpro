import React from "react";

function Select({ value, onChange, children }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      className="bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
    >
      {children}
    </select>
  );
}

export default function BlogToolbar({
  q,
  onChangeQ,
  includeArchived,
  onToggleArchived,

  category,
  onChangeCategory,
  status,
  onChangeStatus,

  canWrite,
  onCreate,
  onResetToSeed,
}) {
  return (
    <div className="px-4 py-3 border-b border-zinc-800 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
          SEARCH
        </div>

        <input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="title / id / category / author..."
          className="w-[360px] max-w-full bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
        />

        <div className="flex items-center gap-2">
          <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
            status
          </div>
          <Select value={status || ""} onChange={onChangeStatus}>
            <option value="">all</option>
            <option value="published">published</option>
            <option value="draft">draft</option>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-600">
            category
          </div>
          <input
            value={category || ""}
            onChange={(e) => onChangeCategory?.(e.target.value)}
            placeholder="e.g. Fitness"
            className="w-[180px] bg-black border border-zinc-800 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-zinc-600"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap md:justify-end">
        <label className="flex items-center gap-2 select-none">
          <input
            type="checkbox"
            checked={Boolean(includeArchived)}
            onChange={(e) => onToggleArchived?.(e.target.checked)}
            className="accent-zinc-300"
          />
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
            include archived
          </span>
        </label>

        {/* Step 3-də aktiv edəcəyik */}
        {onResetToSeed ? (
          <button
            onClick={onResetToSeed}
            disabled={!canWrite}
            className={
              "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
              (canWrite
                ? "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-600"
                : "border-zinc-900 bg-zinc-950 text-zinc-600 cursor-not-allowed")
            }
          >
            Reset to seed
          </button>
        ) : null}

        {onCreate ? (
          <button
            onClick={onCreate}
            disabled={!canWrite}
            className={
              "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] " +
              (canWrite
                ? "border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-600"
                : "border-zinc-900 bg-zinc-950 text-zinc-600 cursor-not-allowed")
            }
          >
            Create
          </button>
        ) : null}
      </div>
    </div>
  );
}
