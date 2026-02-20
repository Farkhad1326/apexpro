// src/admin/components/tactical/TacTextarea.jsx
import React from "react";

export default function TacTextarea({ label, className = "", ...props }) {
  return (
    <div className="space-y-2">
      {/* TACTICAL LABEL */}
      {label && (
        <div className="font-mono text-[9px] md:text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 font-bold">
          {label}
        </div>
      )}
      
      {/* HUD TEXTAREA FIELD */}
      <textarea
        className={`
          w-full px-4 py-3 font-mono text-xs transition-all duration-300 rounded-none 
          min-h-[100px] resize-y custom-scrollbar
          bg-zinc-50 dark:bg-zinc-900/50 
          border border-zinc-200 dark:border-zinc-800 
          text-zinc-900 dark:text-white 
          placeholder:text-zinc-400 dark:placeholder:text-zinc-600
          focus:outline-none focus:border-accent dark:focus:border-accent 
          focus:ring-1 focus:ring-accent/50 focus:bg-white dark:focus:bg-zinc-900
          ${className}
        `}
        {...props}
      />
    </div>
  );
}