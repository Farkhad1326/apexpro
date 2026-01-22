import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ShoppingBag } from "lucide-react";

import { cx } from "@/client/features/store/lib/helpers";
import { Button } from "@/shared/ui/shared/button";

import { getAllProducts } from "@/client/features/store/model/storeService";

import ProductCard from "@/client/features/store/components/ProductCard";
import CartIconButton from "@/client/features/store/components/CartIconButton";
import { useCart } from "@/client/features/store/model/CartContext";

export default function DashboardStore() {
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
    <div className="w-full max-w-[1400px] mx-auto">
      {/* ✅ TOP BAR */}
      <div
        className={cx(
          "rounded-3xl p-4 sm:p-6",
          "border border-white/10 bg-white/[0.03]",
          "backdrop-blur-xl"
        )}
      >
        {/* header + actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          {/* left (title) */}
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-white/70">
              <ShoppingBag size={18} className="text-accent" />
              <span className="text-xs font-bold tracking-widest uppercase">
                Dashboard Store
              </span>
            </div>

            <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight">
              Store & Plans
            </h1>

            <p className="mt-1 text-sm text-white/45">
              Quick shop inside your dashboard. No need to leave the app.
            </p>

            {/* results text */}
            <p className="mt-3 text-xs text-white/35">
              Showing <span className="text-white/70 font-bold">{filtered.length}</span>{" "}
              of <span className="text-white/70 font-bold">{products.length}</span> products
            </p>
          </div>

          {/* right (search + cart) */}
          <div className="w-full lg:w-auto">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
              {/* search */}
              <div className="relative w-full sm:w-[360px]">
                <Search
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search products..."
                  className={cx(
                    "w-full h-11 rounded-2xl pl-11 pr-4",
                    "bg-black/30 border border-white/10",
                    "text-white placeholder:text-white/30",
                    "outline-none focus:border-white/20"
                  )}
                />
              </div>

              {/* cart */}
              <div className="flex justify-end">
                <CartIconButton onClick={() => typeof openCart === "function" && openCart()} />
              </div>
            </div>
          </div>
        </div>

        {/* ✅ categories (mobile scroll) */}
        <div
          className={cx(
            "mt-5",
            "flex items-center gap-2",
            "overflow-x-auto whitespace-nowrap",
            "pb-2 [-ms-overflow-style:none] [scrollbar-width:none]",
            "[&::-webkit-scrollbar]:hidden"
          )}
        >
          {categories.map((c) => {
            const active = c === activeCategory;

            return (
              <button
                key={c}
                onClick={() => setActiveCategory(c)}
                className={cx(
                  "shrink-0 px-4 py-2 rounded-full text-xs font-black",
                  "border transition-all",
                  active
                    ? "bg-accent text-black border-black/20 shadow-[0_0_14px_rgba(212,244,88,0.22)]"
                    : "bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white"
                )}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* ✅ GRID */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
        {filtered.map((p) => (
          <ProductCard key={p.id} product={p} basePath="/dashboard/store" />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-6 text-center text-white/45 text-sm">
          No products found.
        </div>
      )}

      {/* ✅ OPTIONAL: go to full store */}
      <div className="mt-8 flex justify-center">
        <Button
          onClick={() => navigate("/store")}
          className="rounded-full bg-white/5 border border-white/10 text-white/80 hover:bg-white/10"
        >
          Open Full Store Page
        </Button>
      </div>
    </div>
  );
}
