import React from "react";
import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/shared/ui/shared/sidebar";
import { AppSidebar } from "@/client/components/app-sidebar";
import { Separator } from "@/shared/ui/shared/separator";

// ✅ CART
import CartSidebar from "@/client/features/store/components/CartSidebar";
import { useCart } from "@/client/features/store/model/CartContext";

export default function DashboardLayout() {
  // ✅ burada mütləq olmalıdır
  const { isCartOpen, setCartOpen } = useCart();

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex h-screen w-full bg-black overflow-hidden">
        <AppSidebar />

        <main className="flex-1 flex flex-col h-full min-w-0 overflow-y-auto relative transition-all duration-300 ease-in-out">
          {/* HEADER (Yalnız Mobile) */}
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/5 bg-black/50 backdrop-blur-md px-4 sticky top-0 z-50 md:hidden">
            <SidebarTrigger className="-ml-1 text-white hover:bg-white/10" />
            <Separator orientation="vertical" className="mr-2 h-4 bg-white/10" />
            <span className="font-semibold text-white text-sm">Dashboard</span>
          </header>

          {/* DİNAMİK CONTENT */}
          <div className="flex-1 p-4 md:p-8 text-white w-full mx-auto">
            <Outlet />
          </div>
        </main>

        {/* ✅ CART SIDEBAR (Dashboard içində də işləsin) */}
        <CartSidebar open={isCartOpen} onOpenChange={setCartOpen} />
      </div>
    </SidebarProvider>
  );
}
