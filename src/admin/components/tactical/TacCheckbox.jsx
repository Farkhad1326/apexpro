// src/admin/components/tactical/TacCheckbox.jsx
import React from "react";

export default function TacCheckbox({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group select-none">
      
      {/* TACTICAL BOX */}
      <div
        className={`w-4 h-4 border flex items-center justify-center transition-all duration-200 rounded-none ${
          checked
            ? "bg-accent border-accent shadow-[0_0_10px_rgba(212,244,88,0.3)]"
            : "bg-transparent border-zinc-300 dark:border-zinc-700 group-hover:border-zinc-500 dark:group-hover:border-zinc-500"
        }`}
      >
        {/* İçindəki marker (Dark/Light rejimdən asılı olmayaraq həmişə tünd olmalıdır ki, Lime üzərində görünsün) */}
        <div 
          className={`w-2 h-2 bg-zinc-950 transition-transform duration-200 ${
            checked ? "scale-100" : "scale-0"
          }`} 
        />
      </div>

      {/* LABEL TEXT */}
      <span
        className={`font-mono text-[10px] md:text-[11px] uppercase tracking-widest font-bold transition-colors ${
          checked 
            ? "text-zinc-900 dark:text-white" 
            : "text-zinc-500 group-hover:text-zinc-800 dark:group-hover:text-zinc-300"
        }`}
      >
        {label}
      </span>

      {/* NATIVE HIDDEN INPUT */}
      <input 
        type="checkbox" 
        className="hidden" 
        checked={checked} 
        onChange={onChange} 
      />
    </label>
  );
}