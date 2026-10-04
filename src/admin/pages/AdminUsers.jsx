// src/admin/pages/AdminUsers.jsx
import React, { useMemo, useState } from "react";
import { Search, Shield, User as UserIcon } from "lucide-react";

import { useAuth } from "@/client/features/auth/model/AuthContext";
import { getAllUsers, updateUserRole, ROLES } from "@/admin/features/users/services/usersService";

const cx = (...cls) => cls.filter(Boolean).join(" ");

const RoleBadge = ({ role }) => {
  const r = String(role || "").toUpperCase();
  const base =
    "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-black tracking-widest whitespace-nowrap";
  if (r === ROLES.SUPERADMIN)
    return (
      <span
        className={cx(
          base,
          "border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-white/10 dark:bg-white/10 dark:text-white"
        )}
      >
        SUPERADMIN
      </span>
    );
  if (r === ROLES.ADMIN)
    return (
      <span
        className={cx(
          base,
          "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200"
        )}
      >
        ADMIN
      </span>
    );
  return (
    <span
      className={cx(
        base,
        "border-zinc-200 bg-white text-zinc-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-white/60"
      )}
    >
      USER
    </span>
  );
};

export default function AdminUsers() {
  const { user: currentUser } = useAuth();

  const [q, setQ] = useState("");
  const [rows, setRows] = useState(() => getAllUsers());
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter((u) => {
      const hay = `${u.fullName || ""} ${u.email || ""} ${u.role || ""}`.toLowerCase();
      return hay.includes(query);
    });
  }, [q, rows]);

  const counts = useMemo(() => {
    const all = rows || [];
    const c = { total: all.length, super: 0, admin: 0, user: 0 };
    for (const u of all) {
      const r = String(u.role || "").toUpperCase();
      if (r === ROLES.SUPERADMIN) c.super += 1;
      else if (r === ROLES.ADMIN) c.admin += 1;
      else c.user += 1;
    }
    return c;
  }, [rows]);

  const refresh = () => setRows(getAllUsers());

  const onChangeRole = (target, role) => {
    try {
      setError("");
      updateUserRole({ userId: target.id, email: target.email, nextRole: role });
      refresh();
    } catch (e) {
      setError(e?.message || "Role update failed.");
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
            Users
          </div>
          <div className="mt-1 text-sm text-zinc-500 dark:text-white/60">
            Manage roles. SUPERADMIN is protected.
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-black flex-wrap">
          <span className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-zinc-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-white/70">
            Total: {counts.total}
          </span>
          <span className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-zinc-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-white/70">
            Admin: {counts.admin}
          </span>
          <span className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-zinc-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-white/70">
            Users: {counts.user}
          </span>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4 flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
        <Search size={16} className="text-zinc-400 dark:text-white/40" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, email, role..."
          className="w-full bg-transparent text-sm font-bold outline-none placeholder:text-zinc-400 dark:placeholder:text-white/30 text-zinc-900 dark:text-white"
        />
      </div>

      {error ? (
        <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
          {error}
        </div>
      ) : null}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-white/[0.03]">
        {/* Header row: mobile 2 cols, md+ 4 cols */}
        <div className="grid grid-cols-[1fr_auto] md:grid-cols-[1.2fr_1.2fr_0.6fr_1fr] gap-3 border-b border-zinc-200 px-4 py-3 text-[11px] font-black uppercase tracking-[0.25em] text-zinc-400 dark:border-white/10 dark:text-white/35">
          <div>User</div>
          <div className="hidden md:block">Email</div>
          <div className="hidden md:block">Role</div>
          <div className="text-right md:text-left">Actions</div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-4 py-8 text-sm font-bold text-zinc-500 dark:text-white/60">
            No users found.
          </div>
        ) : (
          filtered.map((u) => {
            const role = String(u.role || "").toUpperCase();
            const isCurrent = currentUser?.email && u?.email && currentUser.email === u.email;
            const isSuper = role === ROLES.SUPERADMIN;

            return (
              <div
                key={u.id || u.email}
                className="grid grid-cols-[1fr_auto] md:grid-cols-[1.2fr_1.2fr_0.6fr_1fr] gap-3 px-4 py-4 border-b border-zinc-100 last:border-b-0 dark:border-white/5"
              >
                {/* User cell */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-2xl border border-zinc-200 bg-zinc-50 flex items-center justify-center shrink-0 dark:border-white/10 dark:bg-white/5">
                    {isSuper ? <Shield size={16} /> : <UserIcon size={16} />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-zinc-900 dark:text-white truncate">
                      {u.fullName || "—"}{" "}
                      {isCurrent ? (
                        <span className="text-zinc-400 dark:text-white/40">(you)</span>
                      ) : null}
                    </div>
                    <div className="text-xs font-bold text-zinc-500 dark:text-white/55">
                      id: {u.id ?? "—"}
                    </div>

                    {/* mobile-only: show email + role under name */}
                    <div className="md:hidden mt-2 space-y-1">
                      <div className="text-xs font-bold text-zinc-700 dark:text-white/75 break-all">
                        {u.email || "—"}
                      </div>
                      <div className="flex items-center gap-2">
                        <RoleBadge role={role} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Email (md+) */}
                <div className="hidden md:block text-sm font-bold text-zinc-700 dark:text-white/75 break-all">
                  {u.email || "—"}
                </div>

                {/* Role (md+) */}
                <div className="hidden md:flex items-center">
                  <RoleBadge role={role} />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-wrap justify-end md:justify-start">
                  <button
                    type="button"
                    onClick={() => onChangeRole(u, ROLES.USER)}
                    disabled={isSuper}
                    className={cx(
                      "rounded-xl px-3 py-2 text-xs font-black border transition-colors whitespace-nowrap",
                      "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50",
                      "dark:border-white/10 dark:bg-white/[0.03] dark:text-white/75 dark:hover:bg-white/10",
                      isSuper ? "opacity-50 cursor-not-allowed" : ""
                    )}
                  >
                    Set USER
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeRole(u, ROLES.ADMIN)}
                    disabled={isSuper}
                    className={cx(
                      "rounded-xl px-3 py-2 text-xs font-black border transition-colors whitespace-nowrap",
                      "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
                      "dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/15",
                      isSuper ? "opacity-50 cursor-not-allowed" : ""
                    )}
                  >
                    Set ADMIN
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}