// src/admin/layouts/AdminLayout.jsx
import React from "react";
import { Outlet } from "react-router-dom";

import AdminSidebar from "@/admin/components/layout/AdminSidebar";
import AdminTopbar from "@/admin/components/layout/AdminTopbar";

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans selection:bg-accent selection:text-black overflow-hidden flex transition-colors duration-300">
      
      {/* --- SIDEBAR --- */}
      {/* Qeyd: AdminSidebar artıq öz daxilində responsive (mobil üçün) məntiqə sahibdir */}
      <AdminSidebar />

      {/* --- MAIN INTERFACE --- */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-transparent relative">
        
        {/* TOP BAR HUD */}
        <AdminTopbar />

        {/* OPERATIONAL AREA (Outlet) */}
        <div className="flex-1 overflow-y-auto bg-transparent p-0 scroll-smooth custom-scrollbar relative">
          
          {/* --- ADAPTIVE GRID BACKGROUND EFFECT --- */}
          {/* Light modda zinc-200 (#e4e4e7), Dark modda zinc-800 (#27272a) rənglərini alır */}
          <div className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-[0.15] z-0
            bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)]
            dark:bg-[linear-gradient(to_right,#27272a_1px,transparent_1px),linear-gradient(to_bottom,#27272a_1px,transparent_1px)]
            bg-[size:40px_40px]" 
          />
          
          {/* --- CONTENT CONTAINER --- */}
          <div className="min-h-full p-6 md:p-10 relative z-10 flex flex-col">
            <div className="max-w-[1600px] mx-auto w-full flex-1 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <Outlet />
            </div>
          </div>
          
        </div>
      </main>
    </div>
  );
}