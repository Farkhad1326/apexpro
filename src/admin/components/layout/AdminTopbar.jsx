// src/admin/components/layout/AdminTopbar.jsx
import React from "react";
import { useLocation } from "react-router-dom";
import { Terminal, ShieldCheck } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

export default function AdminTopbar() {
  const location = useLocation();

  // URL-i parçalayıb təmizləyirik (məs: /admin/store/products -> ['admin', 'store', 'products'])
  const pathSegments = location.pathname.split("/").filter(Boolean);

  return (
    <header className="h-16 md:h-20 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md z-40 sticky top-0 flex items-center justify-between px-4 md:px-8 transition-colors duration-300">
      
      {/* --- LEFT: BREADCRUMBS (TERMINAL PATH) --- */}
      <div className="flex items-center gap-2 md:gap-3 font-mono text-[9px] md:text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 overflow-hidden whitespace-nowrap">
        <Terminal size={14} className="text-accent flex-shrink-0" />
        
        <span className="hidden md:inline text-zinc-400 dark:text-zinc-600 flex-shrink-0">
          ROOT_DIR //
        </span>

        <div className="flex items-center gap-2 truncate">
          {pathSegments.map((segment, index) => {
            const isLast = index === pathSegments.length - 1;
            // "store-products" kimi linkləri "STORE_PRODUCTS" formasına salır
            const formattedSegment = segment.replace(/-/g, "_"); 

            return (
              <React.Fragment key={index}>
                <span 
                  className={cx(
                    "transition-colors",
                    isLast 
                      ? "text-zinc-900 dark:text-white font-black drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]" 
                      : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 cursor-default"
                  )}
                >
                  {formattedSegment}
                </span>
                {!isLast && (
                  <span className="text-zinc-300 dark:text-zinc-700">/</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* --- RIGHT: SYSTEM HUD & STATUS --- */}
      <div className="flex items-center gap-4 md:gap-6 flex-shrink-0">
        
        {/* Connection Status (Hidden on mobile) */}
        <div className="hidden lg:flex items-center gap-2 text-zinc-400 dark:text-zinc-500">
          <ShieldCheck size={14} className="text-zinc-300 dark:text-zinc-600" />
          <div className="flex flex-col">
            <span className="font-mono text-[8px] uppercase tracking-widest font-bold">
              Secure_Uplink
            </span>
            <span className="font-mono text-[7px] uppercase tracking-[0.2em]">
              Ping: 12ms // Latency: Low
            </span>
          </div>
        </div>

        {/* Separator */}
        <div className="hidden lg:block h-6 w-px bg-zinc-200 dark:bg-zinc-800" />

        {/* Live System Indicator */}
        <div className="flex items-center gap-3 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 px-3 md:px-4 py-1.5 md:py-2 rounded-none transition-colors">
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full bg-accent opacity-75"></span>
            <span className="relative inline-flex rounded-none h-2 w-2 bg-accent shadow-[0_0_8px_#D4F458]"></span>
          </div>
          <span className="font-mono text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-zinc-900 dark:text-white">
            System_Online
          </span>
        </div>

      </div>
    </header>
  );
}