// src/admin/components/layout/AdminSidebar.jsx
import React, { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Shield,
  LayoutGrid,
  Store,
  ClipboardList,
  MessageSquare,
  Dumbbell,
  FileText,
  HelpCircle,
  Users,
  LogOut,
  Menu,
  X,
  Settings
} from "lucide-react";

import { useAuth } from "@/client/features/auth/model/AuthContext";
import { can, PERMS } from "@/app/guards/permissions";
import { cx } from "@/client/features/store/lib/helpers";

// ✅ Orders count (real)
import { listOrders } from "@/admin/features/store/orders/services/ordersService";

// --- 1. TACTICAL NAV ITEM (DARK & LIGHT MODE AWARE) ---
const NavItem = ({ to, icon: Icon, label, end, badge, onClick }) => {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cx(
          "group relative flex items-center justify-between px-6 py-4 transition-all duration-200 border-l-4",
          isActive
            ? "border-accent bg-zinc-100 dark:bg-zinc-900/80 text-zinc-900 dark:text-white"
            : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 hover:border-zinc-300 dark:hover:border-zinc-800"
        )
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex items-center gap-4">
            {Icon && (
              <Icon
                size={18}
                className={cx(
                  "transition-transform duration-300",
                  isActive
                    ? "text-accent scale-110"
                    : "text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white group-hover:scale-110"
                )}
              />
            )}
            <span
              className={cx(
                "font-mono text-[10px] md:text-[11px] uppercase tracking-[0.2em] font-bold transition-colors",
                isActive ? "text-zinc-900 dark:text-white" : ""
              )}
            >
              {label}
            </span>
          </div>

          {/* Active Indicator / Badge */}
          {badge !== null && badge !== undefined && badge !== "" && (
            <span className="font-mono text-[9px] font-black bg-accent text-black px-2 py-0.5 shadow-[0_0_10px_rgba(212,244,88,0.3)]">
              {badge}
            </span>
          )}

          {/* Tactical Marker on Active (Right edge glow) */}
          {isActive && (
            <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-accent shadow-[0_0_15px_rgba(212,244,88,0.5)]" />
          )}
        </>
      )}
    </NavLink>
  );
};

// --- 2. HUD SECTION HEADER ---
const NavSection = ({ title }) => (
  <div className="px-6 mt-8 mb-4 flex items-center gap-3">
    <div className="h-[2px] w-4 bg-accent/50" />
    <span className="font-black italic uppercase text-[10px] tracking-widest text-zinc-400 dark:text-zinc-500">
      {title}
    </span>
  </div>
);

export default function AdminSidebar() {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  // ✅ Real orders count
  const [ordersCount, setOrdersCount] = useState(0);

  useEffect(() => {
    const readCount = () => {
      try {
        const all = listOrders?.();
        const count = Array.isArray(all) ? all.length : 0;
        setOrdersCount(count);
      } catch {
        setOrdersCount(0);
      }
    };

    readCount();

    // Update when:
    // 1) localStorage changes in another tab
    const onStorage = (e) => {
      // optional: if key is provided, react only to orders key; but keep it safe
      // if (!e?.key || e.key === "apexpro.store.orders.v1") readCount();
      readCount();
    };

    // 2) user returns to tab (common after creating orders elsewhere)
    const onFocus = () => readCount();

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const role = user?.role || "USER";
  const showUsers = can(user, PERMS.USERS_MANAGE);
  const showBlog = can(user, PERMS.BLOG_READ);
  const showFaq = can(user, PERMS.FAQ_READ);

  const toggleSidebar = () => setIsOpen(!isOpen);

  // ✅ Badge string (show nothing when 0)
  const ordersBadge = useMemo(() => {
    const n = Number(ordersCount) || 0;
    return n > 0 ? String(n) : null;
  }, [ordersCount]);

  return (
    <>
      {/* --- MOBILE HEADER & TOGGLE BUTTON --- */}
      <div className="lg:hidden fixed top-0 left-0 w-full h-16 bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-900 z-50 flex items-center justify-between px-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-accent flex items-center justify-center text-black">
            <Shield size={16} strokeWidth={2.5} />
          </div>
          <div className="font-black italic uppercase tracking-tighter text-xl text-zinc-900 dark:text-white leading-none">
            APEX<span className="text-zinc-400">PRO</span>
          </div>
        </div>
        <button
          onClick={toggleSidebar}
          className="text-zinc-900 dark:text-white p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* --- OVERLAY FOR MOBILE --- */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-zinc-900/60 dark:bg-black/80 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={toggleSidebar}
        />
      )}

      {/* --- ACTUAL SIDEBAR (COMMAND NAV) --- */}
      <aside
        className={cx(
          "fixed lg:static top-0 left-0 h-screen w-[280px] bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-900 flex flex-col z-50 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* LOGO SECTOR */}
        <div className="h-20 flex-shrink-0 flex items-center px-6 border-b border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-zinc-950 pt-16 lg:pt-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent flex items-center justify-center text-black shadow-[0_0_15px_rgba(212,244,88,0.2)]">
              <Shield size={22} strokeWidth={2.5} />
            </div>
            <div className="leading-none">
              <div className="font-black italic uppercase tracking-tighter text-2xl text-zinc-900 dark:text-white">
                APEX<span className="text-zinc-400">PRO</span>
              </div>
              <div className="font-mono text-[9px] font-bold text-accent tracking-[0.2em] uppercase mt-0.5">
                Command Center
              </div>
            </div>
          </div>
        </div>

        {/* NAVIGATION STREAM */}
        <div className="flex-1 overflow-y-auto no-scrollbar py-4">
          <NavSection title="Main" />
          <NavItem to="/admin/overview" end icon={LayoutGrid} label="Overview" onClick={() => setIsOpen(false)} />

          <NavSection title="Store Management" />
          <NavItem to="/admin/store/products" icon={Store} label="Store • Products" onClick={() => setIsOpen(false)} />

          {/* ✅ Real badge here */}
          <NavItem
            to="/admin/store/orders"
            icon={ClipboardList}
            label="Store • Orders"
            onClick={() => setIsOpen(false)}
            badge={ordersBadge}
          />

          <NavItem to="/admin/store/reviews" icon={MessageSquare} label="Store • Reviews" onClick={() => setIsOpen(false)} />

          <NavSection title="Database" />
          <NavItem to="/admin/exercises" icon={Dumbbell} label="Exercises DB" onClick={() => setIsOpen(false)} />
          <NavItem to="/admin/workouts" icon={Dumbbell} label="Workouts DB" onClick={() => setIsOpen(false)} />

          {(showBlog || showFaq) && (
            <>
              <NavSection title="Content" />
              {showBlog && <NavItem to="/admin/blog" icon={FileText} label="Intel Hub" onClick={() => setIsOpen(false)} />}
              {showFaq && <NavItem to="/admin/faq" icon={HelpCircle} label="System FAQ" onClick={() => setIsOpen(false)} />}
            </>
          )}

          {showUsers && (
            <>
              <NavSection title="System Controls" />
              <NavItem to="/admin/users" icon={Users} label="Operatives (Users)" onClick={() => setIsOpen(false)} />
              <NavItem to="/admin/settings" icon={Settings} label="Configuration" onClick={() => setIsOpen(false)} />
            </>
          )}
        </div>

        {/* SYSTEM STATUS FOOTER */}
        <div className="flex-shrink-0 border-t border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-zinc-950">
          <div className="p-6 space-y-5">
            {/* User Info HUD */}
            <div className="flex items-center justify-between bg-white dark:bg-zinc-900/50 p-3 border border-zinc-200 dark:border-zinc-800">
              <div>
                <div className="font-mono text-[9px] text-zinc-400 uppercase tracking-widest">
                  ID: {user?.email?.split("@")[0] || "ADMIN_01"}
                </div>
                <div className="font-black text-[11px] text-accent uppercase mt-0.5">
                  ROLE: {role}
                </div>
              </div>
              <div className="h-1.5 w-1.5 rounded-none bg-accent animate-pulse shadow-[0_0_8px_#D4F458]" />
            </div>

            {/* Logout Button */}
            <button
              onClick={logout}
              className="group w-full h-12 flex items-center justify-center gap-3 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-red-500 hover:border-red-500 hover:text-white dark:hover:bg-red-600 dark:hover:border-red-600 transition-all font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-600 dark:text-zinc-400 rounded-none"
            >
              <LogOut size={14} className="group-hover:-translate-x-1 transition-transform" />
              Terminate_Session
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}