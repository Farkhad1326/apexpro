// src/admin/features/orders/components/OrdersGrid.jsx
import React from "react";
import { PackageX } from "lucide-react"; // Boş vəziyyət üçün ikon
import OrdersRow from "./OrdersRow";

export default function OrdersGrid({ rows = [], onOpen }) {
  return (
    <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
      
      {/* --- GRID HEADER --- */}
      <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[9px] md:text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
        <div className="col-span-5 md:col-span-4">Order Protocol</div>
        <div className="col-span-3 hidden md:block">Client Intel</div>
        <div className="col-span-2 md:col-span-2 text-right">Units</div>
        <div className="col-span-3 md:col-span-2 text-right">Total Value</div>
        <div className="col-span-2 md:col-span-1 text-right">Ops</div>
      </div>

      {/* --- GRID BODY --- */}
      <div className="flex flex-col">
        {rows.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center justify-center gap-4 bg-zinc-50/50 dark:bg-zinc-900/20 border-t border-dashed border-transparent">
            <PackageX size={32} className="text-zinc-300 dark:text-zinc-800" />
            <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
              /// No Order Logs Detected ///
            </div>
          </div>
        ) : (
          rows.map((o) => (
            <OrdersRow key={o.id} order={o} onOpen={onOpen} />
          ))
        )}
      </div>

    </div>
  );
}