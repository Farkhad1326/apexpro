// src/admin/features/orders/components/OrdersToolbar.jsx
import React from "react";
import { Search, RefreshCcw, Filter } from "lucide-react";
import { ORDER_STATUSES } from "@/admin/features/store/orders/services/ordersService";

export default function OrdersToolbar({ q, onQ, status, onStatus, onRefresh }) {
  return (
    <div className="flex flex-col md:flex-row gap-6 items-stretch md:items-center justify-between mb-6">
      
      {/* --- TACTICAL SEARCH INPUT --- */}
      <div className="relative group w-full max-w-md">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search 
            size={16} 
            className="text-zinc-400 dark:text-zinc-600 group-focus-within:text-accent transition-colors duration-300" 
          />
        </div>
        
        <input
          type="text"
          placeholder="SCAN ORDER LOGS..."
          value={q}
          onChange={(e) => onQ(e.target.value)}
          className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white pl-12 pr-4 py-4 font-mono text-xs tracking-widest uppercase focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-all rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
        />

        {/* Scanning Animation Line (Yalnız axtarış edildikdə görünür) */}
        {q && (
          <div className="absolute bottom-0 left-0 h-px bg-accent animate-pulse w-full shadow-[0_0_10px_rgba(212,244,88,0.5)]" />
        )}
      </div>

      {/* --- ACTIONS & FILTERS --- */}
      <div className="flex flex-wrap items-center gap-4">
        
        {/* Zirehli Status Filtri */}
        <div className="flex items-center border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 relative group">
          <div className="pl-4 pr-3 py-3.5 flex items-center gap-2 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
             <Filter size={14} className="text-zinc-400 dark:text-zinc-500 group-focus-within:text-accent transition-colors" />
             <span className="font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500 dark:text-zinc-400 hidden sm:block">
               Condition
             </span>
          </div>
          
          <select
            value={status}
            onChange={(e) => onStatus(e.target.value)}
            className="bg-transparent text-zinc-900 dark:text-white pl-4 pr-10 py-3.5 font-mono text-xs font-bold uppercase tracking-widest focus:outline-none transition-colors rounded-none cursor-pointer appearance-none z-10"
          >
            <option value="all">ALL_STATUSES</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          
          {/* Custom Dropdown Oxu */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none z-0">
             <div className="w-2 h-2 border-b-2 border-r-2 border-zinc-400 dark:border-zinc-600 transform rotate-45 group-hover:border-accent transition-colors" />
          </div>
        </div>

        {/* Sync/Refresh Düyməsi */}
        <button
          onClick={onRefresh}
          className="group h-[46px] px-6 border border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:border-accent hover:text-black dark:hover:text-black hover:bg-accent bg-white dark:bg-zinc-950 transition-all duration-300 rounded-none flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] shadow-sm hover:shadow-[0_0_15px_rgba(212,244,88,0.3)]"
          title="Sync Database"
        >
          <RefreshCcw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
          <span className="hidden sm:block">Sync_Data</span>
        </button>

      </div>
    </div>
  );
}