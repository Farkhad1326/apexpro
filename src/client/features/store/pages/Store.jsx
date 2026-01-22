// client/features/store/pages/Store.jsx

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X, Sparkles } from "lucide-react";

import ProductCard from "../components/ProductCard";
import {
  getProducts,
  getCategories,
  getTags,
} from "../model/storeService";

import { cx } from "../lib/helpers";

// shadcn/ui (səndə hazırdır)
import { Button } from "@/shared/ui/shared/button";
import { Input } from "@/shared/ui/shared/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/shared/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/shared/ui/shared/sheet";
import { Separator } from "@/shared/ui/shared/separator";
import { Badge } from "@/shared/ui/shared/badge";

const Store = () => {
  // -----------------------------
  // Filters / Controls
  // -----------------------------
  const categories = useMemo(() => getCategories(), []);
  const tags = useMemo(() => getTags(), []);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [tag, setTag] = useState("all");
  const [sort, setSort] = useState("featured");

  const [filtersOpen, setFiltersOpen] = useState(false);

  /**
   * useMemo burada vacibdir:
   * - typing edəndə lazımsız re-render + sort/filter hesablamalarını azaldır
   * - UI daha “smooth” olur
   */
  const products = useMemo(() => {
    return getProducts({ search, category, tag, sort });
  }, [search, category, tag, sort]);

  const hasActiveFilters =
    search.trim() !== "" || category !== "all" || tag !== "all" || sort !== "featured";

  const resetFilters = () => {
    setSearch("");
    setCategory("all");
    setTag("all");
    setSort("featured");
  };

  // Quick categories row (UX: 1 kliklə filtr)
  const quickCategories = useMemo(() => {
    const list = categories.filter((c) => c !== "all");
    return list.slice(0, 8);
  }, [categories]);

  return (
    <section className="relative min-h-screen pt-24 pb-12 sm:pt-28 sm:pb-16 text-white overflow-hidden">
      {/* ================= BACKGROUND ================= */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -left-20 sm:-top-40 sm:-left-40 h-[300px] w-[300px] sm:h-[500px] sm:w-[500px] rounded-full bg-accent/15 blur-[60px] sm:blur-[90px]" />
        <div className="absolute top-10 -right-20 sm:top-20 sm:-right-52 h-[300px] w-[300px] sm:h-[520px] sm:w-[520px] rounded-full bg-white/5 blur-[80px] sm:blur-[110px]" />

        {/* soft grid texture */}
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:18px_18px]" />
      </div>

      <div className="container relative z-10 px-4 sm:px-6 lg:px-8">
        {/* ================= HEADER ================= */}
        <div className="max-w-3xl mx-auto md:mx-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 sm:px-4 sm:py-2 backdrop-blur-xl">
            <Sparkles size={14} className="text-accent sm:w-4 sm:h-4" />
            <span className="text-[10px] sm:text-xs font-black tracking-widest uppercase text-white/70">
              Premium Performance Store
            </span>
          </div>

          <h1 className="mt-4 sm:mt-5 text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter leading-tight">
            Apex<span className="text-accent">Pro</span> Store
          </h1>

          <p className="mt-3 text-white/55 text-sm sm:text-base leading-relaxed max-w-xl">
            Supplements, gear and premium essentials — built for athletes who
            treat performance like a lifestyle.
          </p>
        </div>

        {/* ================= FILTER BAR ================= */}
        <div
          className={cx(
            "mt-8 sm:mt-10 rounded-3xl border border-white/10 bg-white/[0.04]",
            "backdrop-blur-xl shadow-[0_0_30px_rgba(0,0,0,0.35)]"
          )}
        >
          <div className="p-3 sm:p-5">
            <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
              {/* Search */}
              <div className="relative flex-1 w-full">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white/35"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products..."
                  className={cx(
                    "h-11 sm:h-12 pl-11 pr-10 rounded-2xl w-full",
                    "bg-black/30 border border-white/10",
                    "text-white placeholder:text-white/35 text-sm sm:text-base",
                    "focus-visible:ring-0 focus-visible:ring-offset-0"
                  )}
                />

                {/* clear search */}
                {search.trim() !== "" && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className={cx(
                      "absolute right-3 sm:right-4 top-1/2 -translate-y-1/2",
                      "h-7 w-7 sm:h-8 sm:w-8 rounded-full",
                      "flex items-center justify-center",
                      "bg-white/5 hover:bg-white/10 border border-white/10",
                      "transition-all active:scale-95"
                    )}
                    aria-label="Clear search"
                  >
                    <X size={14} className="text-white/70 sm:w-4 sm:h-4" />
                  </button>
                )}
              </div>

              {/* Desktop filters - (Hidden on mobile/tablet vertical, visible on large screens) */}
              {/* Note: switched to hidden lg:flex to prevent crowding on small tablets */}
              <div className="hidden lg:flex items-center gap-2 xl:gap-3">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger
                    className={cx(
                      "h-12 w-[160px] xl:w-[180px] rounded-2xl",
                      "bg-black/30 border border-white/10",
                      "text-white"
                    )}
                  >
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f0f11] border-white/10 text-white">
                    {categories.map((c) => (
                      <SelectItem key={c} value={String(c)}>
                        {c === "all" ? "All categories" : c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={tag} onValueChange={setTag}>
                  <SelectTrigger
                    className={cx(
                      "h-12 w-[140px] xl:w-[160px] rounded-2xl",
                      "bg-black/30 border border-white/10",
                      "text-white"
                    )}
                  >
                    <SelectValue placeholder="Tag" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f0f11] border-white/10 text-white">
                    {tags.map((t) => (
                      <SelectItem key={t} value={String(t)}>
                        {t === "all" ? "All tags" : t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sort} onValueChange={setSort}>
                  <SelectTrigger
                    className={cx(
                      "h-12 w-[150px] xl:w-[160px] rounded-2xl",
                      "bg-black/30 border border-white/10",
                      "text-white"
                    )}
                  >
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f0f11] border-white/10 text-white">
                    <SelectItem value="featured">Featured</SelectItem>
                    <SelectItem value="popular">Most Popular</SelectItem>
                    <SelectItem value="rating">Top Rated</SelectItem>
                    <SelectItem value="price_asc">Price: Low to High</SelectItem>
                    <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  </SelectContent>
                </Select>

                {/* Reset */}
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={resetFilters}
                    className={cx(
                      "h-12 rounded-2xl px-3 xl:px-4",
                      "bg-white/5 hover:bg-white/10",
                      "border border-white/10",
                      "text-white/80 hover:text-white"
                    )}
                  >
                    Reset
                  </Button>
                )}
              </div>

              {/* Mobile/Tablet filter button (Sheet) - Shows until lg */}
              <div className="lg:hidden">
                <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                  <SheetTrigger asChild>
                    <Button
                      type="button"
                      className={cx(
                        "w-full h-11 sm:h-12 rounded-2xl",
                        "bg-white/5 hover:bg-white/10",
                        "border border-white/10",
                        "text-white font-extrabold",
                        "active:scale-[0.99] transition-all"
                      )}
                    >
                      <SlidersHorizontal size={18} className="mr-2 text-accent" />
                      Filters
                    </Button>
                  </SheetTrigger>

                  <SheetContent
                    side="right"
                    className="w-full sm:max-w-[420px] bg-[#08080c] border-l border-white/10 text-white z-[60]"
                  >
                    <SheetHeader>
                      <SheetTitle className="text-xl font-black tracking-tight text-left">
                        Filters
                      </SheetTitle>
                    </SheetHeader>

                    <div className="mt-6 space-y-5">
                      <div className="space-y-2">
                        <p className="text-xs font-black uppercase tracking-widest text-white/50">
                          Category
                        </p>
                        <Select value={category} onValueChange={setCategory}>
                          <SelectTrigger className="h-12 rounded-2xl bg-black/30 border-white/10 text-white w-full">
                            <SelectValue placeholder="Category" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#0f0f11] border-white/10 text-white">
                            {categories.map((c) => (
                              <SelectItem key={c} value={String(c)}>
                                {c === "all" ? "All categories" : c}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-black uppercase tracking-widest text-white/50">
                          Tag
                        </p>
                        <Select value={tag} onValueChange={setTag}>
                          <SelectTrigger className="h-12 rounded-2xl bg-black/30 border-white/10 text-white w-full">
                            <SelectValue placeholder="Tag" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#0f0f11] border-white/10 text-white">
                            {tags.map((t) => (
                              <SelectItem key={t} value={String(t)}>
                                {t === "all" ? "All tags" : t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-black uppercase tracking-widest text-white/50">
                          Sort
                        </p>
                        <Select value={sort} onValueChange={setSort}>
                          <SelectTrigger className="h-12 rounded-2xl bg-black/30 border-white/10 text-white w-full">
                            <SelectValue placeholder="Sort" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#0f0f11] border-white/10 text-white">
                            <SelectItem value="featured">Featured</SelectItem>
                            <SelectItem value="popular">Most Popular</SelectItem>
                            <SelectItem value="rating">Top Rated</SelectItem>
                            <SelectItem value="price_asc">Price: Low to High</SelectItem>
                            <SelectItem value="price_desc">Price: High to Low</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <Separator className="bg-white/10" />

                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <Button
                          type="button"
                          onClick={() => setFiltersOpen(false)}
                          className={cx(
                            "h-12 rounded-2xl",
                            "bg-accent text-black font-black",
                            "hover:bg-[#c9e82e]",
                            "shadow-[0_0_18px_rgba(212,244,88,0.25)]",
                            "active:scale-[0.99] transition-all"
                          )}
                        >
                          Apply
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          onClick={resetFilters}
                          className={cx(
                            "h-12 rounded-2xl",
                            "bg-white/5 hover:bg-white/10",
                            "border border-white/10",
                            "text-white/80 hover:text-white"
                          )}
                        >
                          Reset
                        </Button>
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>

            {/* Quick categories (scroll row) */}
            {quickCategories.length > 0 && (
              <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-white/35 whitespace-nowrap mr-1">
                  Quick:
                </span>

                <button
                  type="button"
                  onClick={() => setCategory("all")}
                  className={cx(
                    "shrink-0 rounded-full px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-extrabold",
                    "border border-white/10 bg-white/5 text-white/70",
                    "transition-colors duration-200",
                    category === "all" ? "ring-2 ring-accent/40 text-white" : "hover:bg-white/10"
                  )}
                >
                  All
                </button>

                {quickCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(String(c))}
                    className={cx(
                      "shrink-0 rounded-full px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-extrabold",
                      "border border-white/10 bg-white/5 text-white/70",
                      "transition-colors duration-200",
                      category === c
                        ? "ring-2 ring-accent/40 text-white"
                        : "hover:bg-white/10"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {/* Active filters chips */}
            {hasActiveFilters && (
              <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-2">
                {search.trim() !== "" && (
                  <Badge className="bg-white/5 border border-white/10 text-white/80 rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-medium">
                    Search: <span className="ml-1 text-white">{search}</span>
                  </Badge>
                )}
                {category !== "all" && (
                  <Badge className="bg-white/5 border border-white/10 text-white/80 rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-medium">
                    Category: <span className="ml-1 text-white">{category}</span>
                  </Badge>
                )}
                {tag !== "all" && (
                  <Badge className="bg-white/5 border border-white/10 text-white/80 rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-medium">
                    Tag: <span className="ml-1 text-white">{tag}</span>
                  </Badge>
                )}
                {sort !== "featured" && (
                  <Badge className="bg-white/5 border border-white/10 text-white/80 rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-medium">
                    Sort: <span className="ml-1 text-white">{sort}</span>
                  </Badge>
                )}

                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-1 text-[10px] sm:text-xs font-black text-accent hover:text-[#c9e82e] transition-colors"
                >
                  Reset all
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ================= RESULTS HEADER ================= */}
        <div className="mt-6 sm:mt-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm text-white/45">
              Showing{" "}
              <span className="text-white font-black">{products.length}</span>{" "}
              products
            </p>
          </div>
        </div>

        {/* ================= PRODUCTS GRID ================= */}
        {products.length === 0 ? (
          <div
            className={cx(
              "mt-8 rounded-3xl border border-white/10 bg-white/[0.04]",
              "backdrop-blur-xl p-8 sm:p-10 text-center"
            )}
          >
            <div className="mx-auto mb-4 h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <Search className="text-accent w-6 h-6 sm:w-[26px] sm:h-[26px]" />
            </div>

            <h3 className="text-lg sm:text-xl font-black tracking-tight">
              No products found
            </h3>
            <p className="mt-2 text-sm text-white/55">
              Try a different search or reset your filters.
            </p>

            <Button
              onClick={resetFilters}
              className={cx(
                "mt-6 rounded-full px-6",
                "bg-accent text-black font-black",
                "hover:bg-[#c9e82e]",
                "shadow-[0_0_20px_rgba(212,244,88,0.25)]",
                "active:scale-95 transition-all"
              )}
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <div className="mt-6 sm:mt-8 grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Store;