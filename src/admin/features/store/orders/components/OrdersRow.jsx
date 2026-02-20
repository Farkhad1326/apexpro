// src/admin/features/orders/components/OrdersRow.jsx
import React from "react";
import { Eye } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers"; // cx utiliti

// Taktiki Status Nişanları (Badges) üçün xüsusi dizayn funksiyası
const getStatusStyle = (s) => {
  const base = "px-2 py-0.5 border font-mono text-[9px] uppercase tracking-widest font-bold transition-colors";
  switch (s?.toLowerCase()) {
    case "paid":
      return cx(base, "border-accent text-accent bg-accent/10 shadow-[0_0_8px_rgba(212,244,88,0.2)] animate-pulse");
    case "processing":
      return cx(base, "border-blue-500/50 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10");
    case "shipped":
      return cx(base, "border-indigo-500/50 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10");
    case "delivered":
      return cx(base, "border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10");
    case "canceled":
    case "refunded":
      return cx(base, "border-red-500/50 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10");
    default:
      return cx(base, "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800");
  }
};

export default function OrdersRow({ order, onOpen }) {
  const idShort = String(order.id || "").slice(0, 10);
  const customer = order.customer?.name || order.customer?.email || "UNKNOWN_ENTITY";

  return (
    <div className="group grid grid-cols-12 gap-4 px-6 py-5 items-center border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all cursor-default">
      
      {/* --- Order ID & Status --- */}
      <div className="col-span-5 md:col-span-4">
        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 mb-1.5 md:mb-1">
          <div className="font-black text-sm text-zinc-900 dark:text-white uppercase tracking-tight leading-none group-hover:text-accent transition-colors">
            {idShort}
          </div>
          <div className="flex items-center">
            <span className={getStatusStyle(order.status)}>
              {order.status || "PENDING"}
            </span>
          </div>
        </div>
        <div className="font-mono text-[9px] md:text-[10px] text-zinc-500 uppercase tracking-widest flex items-center gap-2">
          <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-none group-hover:bg-accent transition-colors" />
          {new Date(order.createdAt || 0).toLocaleString()}
        </div>
      </div>

      {/* --- Customer (Client Intel) --- */}
      <div className="col-span-3 hidden md:flex items-center">
        <div className="font-mono text-[11px] font-bold text-zinc-600 dark:text-zinc-300 truncate group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
          {customer}
        </div>
      </div>

      {/* --- Items Count (Units) --- */}
      <div className="col-span-2 md:col-span-2 text-right flex items-center justify-end">
        <span className="font-mono text-xs font-black text-zinc-900 dark:text-white bg-zinc-100 dark:bg-zinc-900 px-2 py-1 border border-zinc-200 dark:border-zinc-800">
          x{order.itemsCount || 0}
        </span>
      </div>

      {/* --- Total Value --- */}
      <div className="col-span-3 md:col-span-2 text-right flex items-center justify-end">
        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors font-bold">
          ${Number(order.total || 0).toFixed(2)}
        </span>
      </div>

      {/* --- Actions (Ops) --- */}
      <div className="col-span-2 md:col-span-1 flex justify-end">
        <button
          onClick={() => onOpen?.(order.id)}
          className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-accent hover:bg-accent hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm hover:shadow-[0_0_15px_rgba(212,244,88,0.3)]"
          title="Inspect Protocol"
        >
          <Eye size={16} />
        </button>
      </div>
      
    </div>
  );
}