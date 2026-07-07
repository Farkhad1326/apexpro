import React from "react";

function Select({ value, onChange, children }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      className="bg-white border border-zinc-200 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-400 dark:bg-black dark:border-zinc-800 dark:text-zinc-200 dark:focus:border-zinc-600"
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
  const label11 =
    "font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-600 dark:text-zinc-400";
  const label10 =
    "font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-600";

  const inputBase =
    "border px-3 py-2 text-sm outline-none focus:border-zinc-400 dark:focus:border-zinc-600";
  const inputTheme =
    "bg-white text-zinc-900 border-zinc-200 dark:bg-black dark:text-zinc-200 dark:border-zinc-800";

  const btnBase = "border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em]";
  const btnEnabled =
    "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600";
  const btnDisabled =
    "border-zinc-200 bg-white text-zinc-400 cursor-not-allowed dark:border-zinc-900 dark:bg-zinc-950 dark:text-zinc-600";

  return (
    <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {/* LEFT */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-3">
        <div className={label11}>SEARCH</div>

        <input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="title / id / category / author..."
          className={`w-full lg:w-[360px] ${inputBase} ${inputTheme}`}
        />

        <div className="flex items-center gap-2">
          <div className={label10}>status</div>
          <Select value={status || ""} onChange={onChangeStatus}>
            <option value="">all</option>
            <option value="published">published</option>
            <option value="draft">draft</option>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <div className={label10}>category</div>
          <input
            value={category || ""}
            onChange={(e) => onChangeCategory?.(e.target.value)}
            placeholder="e.g. Fitness"
            className={`w-full sm:w-[240px] lg:w-[180px] ${inputBase} ${inputTheme}`}
          />
        </div>
      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-3 flex-wrap lg:justify-end">
        <label className="flex items-center gap-2 select-none">
          <input
            type="checkbox"
            checked={Boolean(includeArchived)}
            onChange={(e) => onToggleArchived?.(e.target.checked)}
            className="accent-zinc-700 dark:accent-zinc-300"
          />
          <span className={label11}>include archived</span>
        </label>

        {onResetToSeed ? (
          <button
            onClick={onResetToSeed}
            disabled={!canWrite}
            className={`${btnBase} ${canWrite ? btnEnabled : btnDisabled}`}
          >
            Reset to seed
          </button>
        ) : null}

        {onCreate ? (
          <button
            onClick={onCreate}
            disabled={!canWrite}
            className={`${btnBase} ${canWrite ? btnEnabled : btnDisabled}`}
          >
            Create
          </button>
        ) : null}
      </div>
    </div>
  );
}