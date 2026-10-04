import React from "react";
import { Search, SlidersHorizontal, Check, Flame, X } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası
import { Input } from "@/shared/ui/shadcn/input";
import { Separator } from "@/shared/ui/shadcn/separator";
import { cn } from "@/shared/lib/utils";

const normalizeText = (v) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const StoreSidebar = ({ categories, tags, filters, setFilters, className }) => {
  const { t } = useTranslation(); // ✅ Tərcümə Hook-u
  const { search, category, tag, sort } = filters;

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetAll = () => {
    setFilters((prev) => ({
      ...prev,
      search: "",
      category: "all",
      tag: "all",
      sort: "featured",
    }));
  };

  // ✅ Safety checks
  const safeCategories = (Array.isArray(categories) ? categories : []).filter(
    (c) => normalizeText(c) !== "all"
  );

  const safeTags = (Array.isArray(tags) ? tags : []).filter(
    (t) => normalizeText(t) !== "all"
  );

  const quickProducts = [
    { label: t("store.sidebar.quick_products.shaker"), value: "shaker" },
    { label: t("store.sidebar.quick_products.pre_workout"), value: "pre workout" },
    { label: t("store.sidebar.quick_products.creatine"), value: "creatine" },
    { label: t("store.sidebar.quick_products.gloves"), value: "gloves" },
    { label: t("store.sidebar.quick_products.band"), value: "band" },
  ];

  const topTags = safeTags.slice(0, 10);

  // ✅ Helpers
  const isActiveCategory = (c) => normalizeText(category) === normalizeText(c);
  const isActiveTag = (t) => normalizeText(tag) === normalizeText(t);
  const isActiveQuickSearch = (v) =>
    normalizeText(search).includes(normalizeText(v));

  const renderCategoryLabel = (c) => {
    const key = normalizeText(c);
    if (key === "equipment") return t("store.sidebar.gym_equipment");
    return c;
  };

  return (
    <aside
      className={cn(
        // ✅ CONTAINER STYLE: Light (Clean White) vs Dark (Glass Black)
        "flex flex-col w-full rounded-3xl transition-colors duration-300",
        "bg-white border border-gray-200 shadow-sm",
        "dark:bg-black/40 dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_25px_80px_rgba(0,0,0,0.65)]",
        className
      )}
    >
      {/* ================= HEADER ================= */}
      <div className="p-6 pb-4 border-b border-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gray-100 border border-gray-200 dark:bg-white/5 dark:border-white/10 flex items-center justify-center text-zinc-900 dark:text-accent">
            <SlidersHorizontal size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-black italic uppercase tracking-wider text-zinc-900 dark:text-white leading-none truncate">
              {t("store.sidebar.filters_title")}
            </h3>
            <p className="text-[11px] font-medium text-gray-500 dark:text-white/40 mt-1">
              {t("store.sidebar.filters_desc")}
            </p>
          </div>
        </div>
      </div>

      {/* ================= SEARCH & QUICK ACTIONS ================= */}
      <div className="px-6 pt-5 pb-4">
        {/* Search Input */}
        <div className="relative group mb-5">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-white/30 group-focus-within:text-zinc-900 dark:group-focus-within:text-accent transition-colors"
          />
          <Input
            value={search}
            onChange={(e) => updateFilter("search", e.target.value)}
            placeholder={t("store.sidebar.search_placeholder")}
            className={cn(
              "h-12 pl-10 rounded-xl text-sm transition-all",
              // Light: Gray bg -> White on focus
              "bg-gray-50 border-gray-200 text-zinc-900 placeholder:text-gray-400 focus-visible:bg-white focus-visible:ring-zinc-900",
              // Dark: Dark bg -> Glass on focus
              "dark:bg-[#121212] dark:border-white/5 dark:text-white dark:placeholder:text-white/20 dark:focus-visible:ring-accent dark:focus-visible:border-accent"
            )}
          />
          {search && (
            <button
              onClick={() => updateFilter("search", "")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Top Buttons Grid */}
        <div className="grid grid-cols-2 gap-2">
          {/* All Products */}
          <button
            onClick={() => updateFilter("category", "all")}
            className={cn(
              "px-3 py-2.5 rounded-xl text-xs font-bold border transition-all",
              normalizeText(category) === "all"
                ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white/10 dark:border-white/15 dark:text-white"
                : "bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-white/5 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
            )}
          >
            {t("store.sidebar.all_products")}
          </button>

          {/* Top Rated */}
          <button
            onClick={() => updateFilter("sort", "rating")}
            className={cn(
              "px-3 py-2.5 rounded-xl text-xs font-bold border transition-all",
              normalizeText(sort) === "rating"
                ? "bg-amber-100 text-amber-900 border-amber-200 dark:bg-accent/10 dark:border-accent/40 dark:text-accent"
                : "bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-white/5 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
            )}
          >
            {t("store.sidebar.top_rated")}
          </button>

          {/* Best Sellers */}
          <button
            onClick={() => updateFilter("sort", "popular")}
            className={cn(
              "col-span-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2",
              normalizeText(sort) === "popular"
                ? "bg-red-50 text-red-600 border-red-100 dark:bg-accent/10 dark:border-accent/40 dark:text-accent"
                : "bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100 dark:bg-white/5 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
            )}
          >
            <Flame size={14} className={normalizeText(sort) === "popular" ? "fill-current" : "opacity-50"} />
            {t("store.sidebar.best_sellers")}
          </button>

          {/* Reset Button */}
          <button
            onClick={resetAll}
            className="col-span-2 mt-1 px-3 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-zinc-900 dark:text-white/40 dark:hover:text-white transition-colors"
          >
            {t("store.sidebar.reset_filters")}
          </button>
        </div>
      </div>

      <Separator className="bg-gray-100 dark:bg-white/10" />

      {/* ================= CONTENT LISTS ================= */}
      <div className="px-6 py-6 pb-8 space-y-8">
        
        {/* --- QUICK CHIPS --- */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 dark:text-white/40">
            {t("store.sidebar.quick_search")}
          </label>
          <div className="flex flex-wrap gap-2">
            {quickProducts.map((q) => (
              <button
                key={q.value}
                onClick={() => updateFilter("search", q.value)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all",
                  isActiveQuickSearch(q.value)
                    ? "bg-zinc-900 text-white border-zinc-900 dark:bg-accent/10 dark:border-accent/40 dark:text-accent"
                    : "bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300 dark:bg-white/5 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                )}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <Separator className="bg-gray-100 dark:bg-white/10" />

        {/* --- CATEGORIES --- */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 dark:text-white/40">
            {t("store.sidebar.categories")}
          </label>
          <div className="flex flex-col gap-1">
            {/* All Option */}
            <button
              onClick={() => updateFilter("category", "all")}
              className={cn(
                "flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-200",
                normalizeText(category) === "all"
                  ? "bg-gray-100 text-zinc-900 font-bold dark:bg-white/10 dark:text-white"
                  : "text-gray-600 hover:bg-gray-50 dark:text-white/60 dark:hover:bg-white/5 dark:hover:text-white"
              )}
            >
              <span>{t("store.sidebar.all_products")}</span>
              {normalizeText(category) === "all" && (
                <Check size={16} className="text-zinc-900 dark:text-accent" />
              )}
            </button>

            {/* Dynamic Categories */}
            {safeCategories.map((c) => (
              <button
                key={c}
                onClick={() => updateFilter("category", c)}
                className={cn(
                  "flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all duration-200",
                  isActiveCategory(c)
                    ? "bg-gray-100 text-zinc-900 font-bold dark:bg-white/10 dark:text-white"
                    : "text-gray-600 hover:bg-gray-50 dark:text-white/60 dark:hover:bg-white/5 dark:hover:text-white"
                )}
              >
                <span className="capitalize">{renderCategoryLabel(c)}</span>
                {isActiveCategory(c) && (
                  <Check size={16} className="text-zinc-900 dark:text-accent" />
                )}
              </button>
            ))}
          </div>
        </div>

        <Separator className="bg-gray-100 dark:bg-white/10" />

        {/* --- TAGS --- */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 dark:text-white/40">
            {t("store.sidebar.popular_tags")}
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => updateFilter("tag", "all")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all",
                normalizeText(tag) === "all"
                  ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white/10 dark:border-white/15 dark:text-white"
                  : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-white/5 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
              )}
            >
              {t("store.sidebar.all")}
            </button>
            {topTags.map((t_tag) => (
              <button
                key={t_tag}
                onClick={() => updateFilter("tag", t_tag)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all",
                  isActiveTag(t_tag)
                    ? "bg-zinc-900 text-white border-zinc-900 dark:bg-accent/10 dark:border-accent/40 dark:text-accent"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-white/5 dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                )}
              >
                {t_tag}
              </button>
            ))}
          </div>
        </div>

        <Separator className="bg-gray-100 dark:bg-white/10" />

        {/* --- SORT OPTIONS --- */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 dark:text-white/40">
            {t("store.sidebar.sort_by")}
          </label>
          <div className="flex flex-col gap-1">
            {[
              { label: t("store.sidebar.sort_options.featured"), value: "featured" },
              { label: t("store.sidebar.sort_options.price_asc"), value: "price_asc" },
              { label: t("store.sidebar.sort_options.price_desc"), value: "price_desc" },
              { label: t("store.sidebar.sort_options.rating"), value: "rating" },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => updateFilter("sort", opt.value)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors w-full text-left",
                  normalizeText(sort) === normalizeText(opt.value)
                    ? "text-zinc-900 font-bold bg-gray-100 dark:text-accent dark:bg-accent/5"
                    : "text-gray-500 hover:text-zinc-900 hover:bg-gray-50 dark:text-white/50 dark:hover:text-white dark:hover:bg-white/5"
                )}
              >
                <div
                  className={cn(
                    "w-4 h-4 rounded-full border flex items-center justify-center transition-colors",
                    normalizeText(sort) === normalizeText(opt.value)
                      ? "border-zinc-900 dark:border-accent"
                      : "border-gray-300 dark:border-white/20"
                  )}
                >
                  {normalizeText(sort) === normalizeText(opt.value) && (
                    <div className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-accent" />
                  )}
                </div>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default StoreSidebar;