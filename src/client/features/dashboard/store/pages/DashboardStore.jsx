import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cx } from "@/client/features/store/lib/helpers";
import { Button } from "@/shared/ui/shared/button";

import { getAllProducts } from "@/client/features/store/services/storeService";

import ProductCard from "@/client/features/store/components/ProductCard";
import CartIconButton from "@/client/features/store/components/CartIconButton";
import { useCart } from "@/client/features/store/model/CartContext";

export default function DashboardStore() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { openCart } = useCart();

  const products = useMemo(() => {
    try {
      return getAllProducts?.() || [];
    } catch {
      return [];
    }
  }, []);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [products]);

  const [activeCategory, setActiveCategory] = useState("All");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();

    return products.filter((p) => {
      const okCat = activeCategory === "All" ? true : p.category === activeCategory;

      const haystack = `${p.title || p.name || ""} ${p.category || ""} ${
        p.brand || ""
      }`.toLowerCase();

      const okQuery = query ? haystack.includes(query) : true;

      return okCat && okQuery;
    });
  }, [products, activeCategory, q]);

  return (
    <div className="w-full max-w-[1400px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* ✅ FIXED TOP BAR SECTION */}
      <div
        className={cx(
          // sticky xüsusiyyəti burada əlavə olundu 👇
          "sticky top-0 z-40 mb-6 transition-all duration-300", 
          "rounded-b-3xl p-4 sm:p-6 shadow-sm dark:shadow-none",
          "border-b border-zinc-200 dark:border-white/10",
          "bg-white/80 dark:bg-[#09090b]/80 backdrop-blur-xl" // Şəffaf fon və blur
        )}
      >
        {/* header + actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          
          {/* left (title) */}
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-zinc-500 dark:text-white/70">
              <ShoppingBag size={18} className="text-lime-600 dark:text-[#D4F458]" />
              <span className="text-xs font-bold tracking-widest uppercase">
                {t("dashboard.store.eyebrow")}
              </span>
            </div>

            <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-white">
              {t("dashboard.store.title")}
            </h1>
          </div>

          {/* right (search + cart) */}
          <div className="w-full lg:w-auto">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
              
              <div className="relative w-full sm:w-[360px]">
                <Search
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-white/40"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("dashboard.store.search_placeholder")}
                  className={cx(
                    "w-full h-11 rounded-2xl pl-11 pr-4 font-medium transition-colors",
                    "bg-zinc-100 dark:bg-black/30",
                    "border border-zinc-200 dark:border-white/10",
                    "text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-white/30",
                    "outline-none focus:border-lime-500 dark:focus:border-white/20"
                  )}
                />
              </div>

              <div className="flex justify-end">
                <CartIconButton onClick={() => typeof openCart === "function" && openCart()} />
              </div>

            </div>
          </div>
        </div>

        {/* ✅ categories */}
        <div
          className={cx(
            "mt-6 flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-2 no-scrollbar"
          )}
        >
          {categories.map((c) => {
            const active = c === activeCategory;
            const displayLabel = c === "All" ? t("dashboard.store.all") : c;

            return (
              <button
                key={c}
                onClick={() => setActiveCategory(c)}
                className={cx(
                  "shrink-0 px-4 py-2 rounded-full text-xs font-black border transition-all duration-300",
                  active
                    ? "bg-lime-500 dark:bg-[#D4F458] text-white dark:text-black border-lime-600 dark:border-black/20 shadow-md"
                    : "bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-white/60 border-zinc-200 dark:border-white/10 hover:bg-zinc-200 dark:hover:bg-white/10"
                )}
              >
                {displayLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* ✅ GRID CONTENT */}
      <div className="px-4 sm:px-0">
         <div className="mb-4 text-xs text-zinc-400 dark:text-white/35">
            {t("dashboard.store.showing")} <span className="text-zinc-900 dark:text-white/70 font-bold">{filtered.length}</span>{" "}
            {t("dashboard.store.of")} <span className="text-zinc-900 dark:text-white/70 font-bold">{products.length}</span> {t("dashboard.store.products")}
         </div>

         <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
            {filtered.map((p) => (
            <ProductCard key={p.id} product={p} basePath="/dashboard/store" />
            ))}
         </div>

         {filtered.length === 0 && (
            <div className="mt-12 text-center text-zinc-500 dark:text-white/45 text-sm font-medium">
            {t("dashboard.store.no_products")}
            </div>
         )}

         <div className="mt-10 flex justify-center pb-8">
            <Button
               onClick={() => navigate("/store")}
               className="rounded-full bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-white/80 hover:bg-zinc-50 dark:hover:bg-white/10"
            >
               {t("dashboard.store.open_full_store")}
            </Button>
         </div>
      </div>
      
    </div>
  );
}