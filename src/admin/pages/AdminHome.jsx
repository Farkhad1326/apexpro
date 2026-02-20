// src/admin/pages/AdminHome.jsx
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  ClipboardList,
  MessageSquare,
  DollarSign,
  RefreshCw,
  ArrowUpRight,
  Dumbbell,
  Activity,
  Database
} from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

// --- STORAGE KEYS ---
const LS_PRODUCTS = "apexpro.store.products.v1";
const LS_ORDERS = "apexpro.store.orders.v1";
const LS_REVIEWS = "apexpro.store.reviews.v1";
const LS_WORKOUTS = "apexpro.workouts.v1"; // Təxmini adlandırma
const LS_EXERCISES = "apexpro.exercises.v1"; // Təxmini adlandırma

// --- UTILS ---
const safeStr = (v) => String(v ?? "").trim();

function readArrayLS(key) {
  try {
    const raw = window?.localStorage?.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function moneyFromOrder(order) {
  const cents = Number(order?.money?.totalCents) || Number(order?.totalCents) || 0;
  if (cents) return cents / 100;
  const dollars = Number(order?.money?.total) || Number(order?.total) || 0;
  return Number.isFinite(dollars) ? dollars : 0;
}

function orderStatus(order) {
  return safeStr(order?.fulfillment?.status || order?.status || "unfulfilled").toLowerCase();
}

function reviewVisibility(review) {
  if (typeof review?.visibility === "string") return review.visibility.toLowerCase();
  if (typeof review?.isHidden === "boolean") return review.isHidden ? "hidden" : "public";
  if (typeof review?.status === "string") return review.status.toLowerCase();
  return "public";
}

function customerName(order) {
  const direct = safeStr(order?.customer?.name);
  if (direct) return direct;
  const ship = safeStr(order?.shippingAddress?.fullName) || safeStr(order?.shippingAddress?.name);
  if (ship) return ship;
  const bill = safeStr(order?.billingAddress?.fullName) || safeStr(order?.billingAddress?.name);
  if (bill) return bill;
  const email = safeStr(order?.customer?.email) || safeStr(order?.email);
  return email || "UNKNOWN_ENTITY";
}

function shortId(id) {
  const s = safeStr(id);
  if (!s) return "—";
  if (s.length <= 8) return s;
  return s.slice(0, 8);
}

function fmtUSD(n) {
  const v = Number(n || 0);
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(v);
  } catch {
    return `$${v.toFixed(2)}`;
  }
}

// --- TACTICAL COMPONENTS ---
function StatCard({ icon: Icon, label, value, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left group w-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-accent dark:hover:border-accent hover:shadow-[0_0_15px_rgba(212,244,88,0.15)] transition-all duration-300 p-5 rounded-none flex flex-col justify-between min-h-[140px]"
    >
      <div className="flex items-start justify-between gap-4 w-full">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400 font-bold">
            {label}
          </div>
          <div className="mt-2 text-3xl md:text-4xl font-black italic uppercase tracking-tight text-zinc-900 dark:text-white group-hover:text-accent transition-colors">
            {value}
          </div>
        </div>
        <div className="shrink-0 w-10 h-10 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-400 dark:text-zinc-500 group-hover:text-black group-hover:bg-accent group-hover:border-accent transition-all duration-300 rounded-none shadow-sm">
          <Icon size={18} />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between w-full">
        {hint && (
          <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-400 dark:text-zinc-600 truncate mr-4">
            {hint}
          </div>
        )}
        <div className="flex items-center gap-1.5 text-zinc-400 dark:text-zinc-500 group-hover:text-accent font-mono text-[9px] uppercase tracking-widest transition-colors font-bold">
          Access <ArrowUpRight size={14} />
        </div>
      </div>
    </button>
  );
}

function Panel({ title, icon: Icon, right, children }) {
  return (
    <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm flex flex-col">
      <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center justify-between gap-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400 font-bold flex items-center gap-2">
          {Icon ? <Icon size={14} className="text-accent" /> : <div className="w-1 h-1 bg-accent" />}
          {title}
        </div>
        {right}
      </div>
      <div className="p-6 flex-1 flex flex-col">{children}</div>
    </div>
  );
}

// --- MAIN DASHBOARD ---
export default function AdminHome() {
  const navigate = useNavigate();
  const [refresh, setRefresh] = useState(0);

  const data = useMemo(() => {
    void refresh;

    const products = readArrayLS(LS_PRODUCTS);
    const orders = readArrayLS(LS_ORDERS);
    const reviews = readArrayLS(LS_REVIEWS);
    const workouts = readArrayLS(LS_WORKOUTS);
    const exercises = readArrayLS(LS_EXERCISES);

    const activeProducts = products.filter((p) => !p?.isArchived);
    const activeWorkouts = workouts.filter((w) => !w?.isArchived);
    const activeExercises = exercises.filter((e) => !e?.isArchived);

    const openOrders = orders.filter((o) => {
      const s = orderStatus(o);
      return s === "unfulfilled" || s === "processing";
    });

    const pendingReviews = reviews.filter((r) => {
      const v = reviewVisibility(r);
      return v === "hidden" || v === "pending" || v === "unapproved";
    });

    // 30 days revenue
    const now = Date.now();
    const days30 = 30 * 24 * 60 * 60 * 1000;
    const revenue30 = orders.reduce((acc, o) => {
      const created = new Date(o?.createdAt || o?.created_at || 0).getTime();
      if (!created || now - created > days30) return acc;

      const pay = safeStr(o?.payment?.status || o?.paymentStatus || "").toLowerCase();
      const isCountable = pay ? pay === "paid" : true;
      if (!isCountable) return acc;

      return acc + moneyFromOrder(o);
    }, 0);

    const latestOrders = [...orders]
      .sort((a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime())
      .slice(0, 5);

    const latestReviews = [...reviews]
      .sort((a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime())
      .slice(0, 5);

    return {
      products, orders, reviews, workouts, exercises,
      activeProducts, openOrders, pendingReviews, revenue30,
      activeWorkouts, activeExercises,
      latestOrders, latestReviews,
    };
  }, [refresh]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 transition-colors">
      
      {/* --- HERO HEADER --- */}
      <div className="relative border-l-[6px] border-accent pl-6 py-2">
        <h1 className="text-5xl md:text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.85] text-zinc-900 dark:text-white">
          Command <span className="text-zinc-300 dark:text-zinc-700">Center</span>
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-4 md:gap-6">
          <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-accent flex items-center gap-2">
            <span className="w-2 h-2 rounded-none bg-accent animate-pulse shadow-[0_0_8px_rgba(212,244,88,0.4)]" />
            Sector_HQ
          </div>
          <div className="hidden md:block h-px w-12 bg-zinc-200 dark:bg-zinc-800" />
          <button
            type="button"
            onClick={() => setRefresh((x) => x + 1)}
            className="group font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors flex items-center gap-2"
            title="Sync Local Storage Data"
          >
            <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
            Sync_Snapshot
          </button>
        </div>
      </div>

      {/* --- OPERATIONAL METRICS (KPI) --- */}
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-400 font-bold mb-4 flex items-center gap-2">
          <Activity size={12} className="text-accent" /> Operational Metrics
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
          <StatCard icon={DollarSign} label="Revenue (30d)" value={fmtUSD(data.revenue30)} hint="Local Calculation" onClick={() => navigate("/admin/store/orders")} />
          <StatCard icon={ClipboardList} label="Open Orders" value={data.openOrders.length} hint={`Total: ${data.orders.length}`} onClick={() => navigate("/admin/store/orders")} />
          <StatCard icon={Boxes} label="Active Products" value={data.activeProducts.length} hint={`Total: ${data.products.length}`} onClick={() => navigate("/admin/store/products")} />
          <StatCard icon={MessageSquare} label="Pending Reviews" value={data.pendingReviews.length} hint={`Total: ${data.reviews.length}`} onClick={() => navigate("/admin/store/reviews")} />
          <StatCard icon={Dumbbell} label="Active Workouts" value={data.activeWorkouts.length} hint={`Total: ${data.workouts.length}`} onClick={() => navigate("/admin/workouts")} />
          <StatCard icon={Activity} label="Active Exercises" value={data.activeExercises.length} hint={`Total: ${data.exercises.length}`} onClick={() => navigate("/admin/exercises")} />
        </div>
      </div>

      {/* --- RECENT INTEL PANELS --- */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* LATEST ORDERS */}
        <Panel
          title="Recent Orders Intel"
          icon={ClipboardList}
          right={
            <button onClick={() => navigate("/admin/store/orders")} className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 hover:text-accent dark:hover:text-accent transition-colors flex items-center gap-1">
              View All <ArrowUpRight size={12} />
            </button>
          }
        >
          {data.latestOrders.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-10 border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 text-center">
              <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
                [ No Order Logs Detected ]
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {data.latestOrders.map((o) => {
                const id = safeStr(o?.id);
                const num = safeStr(o?.orderNumber || o?.number || shortId(id));
                const who = customerName(o);
                const total = fmtUSD(moneyFromOrder(o));
                const st = orderStatus(o);

                return (
                  <div key={id || num} className="group flex items-center justify-between gap-4 border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-zinc-900/40 p-4 hover:border-accent dark:hover:border-accent transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        <div className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-tight truncate group-hover:text-accent transition-colors">
                          {num}
                        </div>
                        <span className={cx(
                          "px-1.5 py-0.5 border font-mono text-[8px] uppercase tracking-widest font-bold",
                          st === "unfulfilled" || st === "processing" ? "border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10" : "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900"
                        )}>
                          {st}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400 truncate flex items-center gap-1.5">
                        <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 group-hover:bg-accent transition-colors" /> {who}
                      </div>
                    </div>
                    <div className="font-mono text-sm font-black text-zinc-900 dark:text-white group-hover:text-accent transition-colors">{total}</div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        {/* LATEST REVIEWS */}
        <Panel
          title="Recent Review Intel"
          icon={MessageSquare}
          right={
            <button onClick={() => navigate("/admin/store/reviews")} className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 hover:text-accent dark:hover:text-accent transition-colors flex items-center gap-1">
              View All <ArrowUpRight size={12} />
            </button>
          }
        >
          {data.latestReviews.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-10 border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 text-center">
              <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
                [ No Review Logs Detected ]
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {data.latestReviews.map((r, idx) => {
                const id = safeStr(r?.id) || `r_${idx}`;
                const vis = reviewVisibility(r);
                const rating = Number(r?.rating ?? r?.stars ?? 0) || 0;
                const author = safeStr(r?.author?.name || r?.name || r?.customerName || r?.email || "—");
                const product = safeStr(r?.productTitle || r?.titleSnapshot || r?.product?.title || r?.productName || "Unknown Unit");

                return (
                  <div key={id} className="group flex items-center justify-between gap-4 border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-zinc-900/40 p-4 hover:border-accent dark:hover:border-accent transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        <div className="font-bold text-sm text-zinc-900 dark:text-white uppercase tracking-tight truncate group-hover:text-accent transition-colors">
                          {product}
                        </div>
                        <span className={cx(
                          "px-1.5 py-0.5 border font-mono text-[8px] uppercase tracking-widest font-bold",
                          vis === "hidden" || vis === "pending" ? "border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10" : "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900"
                        )}>
                          {vis}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[9px] md:text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400 truncate flex items-center gap-1.5">
                         <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 group-hover:bg-accent transition-colors" />
                         {author} <span className="text-zinc-300 dark:text-zinc-700 mx-1">|</span> RATING: {rating}/5
                      </div>
                    </div>
                    <div className="font-mono text-[9px] font-bold text-zinc-400 dark:text-zinc-600 bg-white dark:bg-zinc-950 px-1.5 py-0.5 border border-zinc-200 dark:border-zinc-800">
                      #{shortId(id)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>

      {/* --- STORAGE HEALTH (DATABASE) --- */}
      <Panel title="Database Integrity (Local Storage)" icon={Database}>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: "Products DB", key: LS_PRODUCTS, count: data.products.length },
            { label: "Orders DB", key: LS_ORDERS, count: data.orders.length },
            { label: "Reviews DB", key: LS_REVIEWS, count: data.reviews.length },
            { label: "Workouts DB", key: LS_WORKOUTS, count: data.workouts.length },
            { label: "Exercises DB", key: LS_EXERCISES, count: data.exercises.length },
          ].map((db) => (
            <div key={db.key} className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4 hover:border-accent dark:hover:border-accent transition-colors group">
              <div className="font-mono text-[8px] md:text-[9px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500 font-bold truncate">
                {db.key}
              </div>
              <div className="mt-1 text-sm font-bold text-zinc-600 dark:text-zinc-300 uppercase tracking-tight">
                {db.label}
              </div>
              <div className="mt-4 text-xl md:text-2xl font-black italic text-zinc-900 dark:text-white group-hover:text-accent transition-colors">
                {db.count} <span className="text-[10px] font-mono font-normal text-zinc-400 dark:text-zinc-600 not-italic uppercase tracking-widest">Logs</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 font-mono text-[9px] md:text-[10px] uppercase tracking-[0.2em] font-bold text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-900/50 p-3 flex items-center justify-center gap-2">
           <Activity size={14} className="animate-pulse" />
           This dashboard reads localStorage directly to prevent service import/export drift.
        </div>
      </Panel>
      
    </div>
  );
}