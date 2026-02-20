import React from "react";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SidebarProvider, SidebarTrigger } from "@/shared/ui/shared/sidebar";
import { AppSidebar } from "@/client/components/app-sidebar";
import { Separator } from "@/shared/ui/shared/separator";

// ✅ CART
import CartSidebar from "@/client/features/store/components/CartSidebar";
import { useCart } from "@/client/features/store/model/CartContext";

export default function DashboardLayout() {
  const { t } = useTranslation();
  // ✅ burada mütləq olmalıdır
  const { isCartOpen, setCartOpen } = useCart();

  return (
    <SidebarProvider defaultOpen={true}>
      {/* ƏSAS KONTEYNER: Light/Dark arxa plan rəngi burada təyin olunur */}
      <div className="flex h-screen w-full bg-zinc-50 dark:bg-[#0a0a0a] overflow-hidden transition-colors duration-300">
        
        <AppSidebar />

        <main className="flex-1 flex flex-col h-full min-w-0 overflow-y-auto relative transition-all duration-300 ease-in-out">
          
          {/* HEADER (Yalnız Mobile) - Taktiki və Hibrid */}
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-200 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md px-4 sticky top-0 z-50 md:hidden transition-colors duration-300">
            <SidebarTrigger className="-ml-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-white dark:hover:bg-zinc-900 transition-colors" />
            
            <Separator orientation="vertical" className="h-4 w-px bg-zinc-300 dark:bg-zinc-700" />
            
            {/* Taktiki Mobil Başlıq */}
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-900 dark:text-white flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-accent animate-pulse shadow-[0_0_5px_rgba(212,244,88,0.5)]" />
              COMMAND CENTER
            </span>
          </header>

          {/* DİNAMİK CONTENT */}
          <div className="flex-1 p-4 md:p-8 text-zinc-900 dark:text-zinc-100 w-full mx-auto">
            <Outlet />
          </div>
        </main>

        {/* ✅ CART SIDEBAR (Dashboard içində də işləsin) */}
        <CartSidebar open={isCartOpen} onOpenChange={setCartOpen} />
      </div>
    </SidebarProvider>
  );
}