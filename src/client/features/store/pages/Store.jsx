import React, { useMemo, useState, useEffect } from "react";
import { Filter, Search, ShoppingBag, ChevronDown, ArrowDownCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası

// Components
import ProductCard from "@/client/features/store/components/ProductCard";
import StoreSidebar from "@/client/features/store/components/StoreSidebar";

// Data
import { getProducts, getCategories, getTags } from "@/client/features/store/services/storeService";

// UI Components
import { Button } from "@/shared/ui/shadcn/button";

// Images
import storeHeroBgDark from "@/client/features/store/images/apexpro_store_interior.png"; 
import storeHeroBgLight from "@/client/features/store/images/apexpro_store_bright.png"; 

// Constants
const INITIAL_ITEMS = 9; 
const LOAD_STEP = 6;     

// Animation
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

const Store = () => {
  const { t } = useTranslation(); // ✅ Tərcümə Hook-u
  const categories = useMemo(() => getCategories(), []);
  const tags = useMemo(() => getTags(), []);

  const [filters, setFilters] = useState({
    search: "",
    category: "all",
    tag: "all",
    sort: "featured",
  });

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  
  // ✅ Pagination State
  const [visibleCount, setVisibleCount] = useState(INITIAL_ITEMS);

  // Filter dəyişəndə səhifəni resetlə
  useEffect(() => {
    setVisibleCount(INITIAL_ITEMS);
  }, [filters]);

  // Bütün məhsulları çək
  const allProducts = useMemo(() => getProducts(filters), [filters]);

  // ✅ Ekranda görünəcək kəsilmiş siyahı
  const visibleProducts = useMemo(() => {
    return allProducts.slice(0, visibleCount);
  }, [allProducts, visibleCount]);

  // Daha çox yükləmə funksiyası
  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + LOAD_STEP);
  };

  const resetFilters = () => {
    setFilters({ search: "", category: "all", tag: "all", sort: "featured" });
  };

  const activeFiltersCount = [
    filters.search,
    filters.category !== "all",
    filters.tag !== "all",
    filters.sort !== "featured",
  ].filter(Boolean).length;

  const progressPercentage = Math.min((visibleCount / allProducts.length) * 100, 100);

  return (
    // ✅ GAP FIX: pt-16 buradan silindi ki, Header yuxarıdakı boşluğa tam otursun
    <div className="min-h-screen bg-gray-50/50 dark:bg-background text-foreground font-sans transition-colors duration-300">
      {/* ================= HERO HEADER ================= */}
      <header className="relative w-full overflow-hidden border-b border-gray-200 dark:border-white/10">
        <div className="relative w-full h-[clamp(320px,35vw,550px)]">
          <div className="absolute inset-0 z-0">
            <img
              src={storeHeroBgLight}
              alt="Store Bright Interior"
              className="block dark:hidden w-full h-full object-cover"
            />
            <img
              src={storeHeroBgDark}
              alt="Store Dark Interior"
              className="hidden dark:block w-full h-full object-cover"
            />
            
            <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/60 to-transparent dark:from-black/90 dark:via-black/60 dark:to-transparent" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.03)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:44px_44px] opacity-30 pointer-events-none" />
          </div>

          <div className="relative z-10 h-full flex flex-col justify-center px-4 sm:px-6 lg:px-10 max-w-[1400px] mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-300 dark:border-white/20 bg-white/50 dark:bg-black/40 backdrop-blur-md w-fit mb-5 shadow-sm"
            >
              <ShoppingBag size={14} className="text-black dark:text-accent" />
              <span className="text-[11px] font-extrabold tracking-[0.2em] uppercase text-black dark:text-accent">
                {t("store.main.official_gear")}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 }}
              className="text-5xl sm:text-6xl md:text-8xl font-black italic uppercase tracking-tighter leading-[0.9]"
            >
              <span className="block text-zinc-900 dark:text-transparent dark:[-webkit-text-stroke:2px_white] drop-shadow-sm dark:drop-shadow-[0_0_12px_rgba(255,255,255,0.14)]">
                APEXPRO
              </span>
              <span className="block text-[#a3d900] dark:text-accent drop-shadow-sm dark:drop-shadow-[0_0_18px_rgba(212,244,88,0.35)]">
                {t("store.main.store_title")}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.12 }}
              className="mt-6 text-gray-700 dark:text-gray-400 max-w-xl text-base sm:text-lg font-medium leading-relaxed"
            >
              {t("store.main.hero_desc")}
            </motion.p>
          </div>
        </div>
      </header>

      {/* ================= CONTENT ================= */}
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Mobile Filter Bar */}
        <div className="lg:hidden mb-8">
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-card/60 backdrop-blur-md shadow-sm dark:shadow-[0_16px_60px_rgba(0,0,0,0.45)] overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 bg-white dark:bg-transparent"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-xl border border-gray-100 dark:border-white/10 bg-gray-100 dark:bg-muted/40 flex items-center justify-center">
                  <Filter size={18} className="text-black dark:text-accent" />
                </div>
                <div className="min-w-0 text-left">
                  <h3 className="text-sm font-black uppercase tracking-wide text-zinc-900 dark:text-white">
                    {t("store.main.filters")}
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {activeFiltersCount > 0 ? t("store.main.active_filters", { count: activeFiltersCount }) : t("store.main.refine_products")}
                  </p>
                </div>
              </div>
              <ChevronDown
                size={18}
                className={`text-gray-500 transition-transform ${
                  mobileFiltersOpen ? "rotate-180" : "rotate-0"
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {mobileFiltersOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-5 pb-5 bg-gray-50 dark:bg-transparent border-t border-gray-100 dark:border-white/5"
                >
                  <StoreSidebar
                    categories={categories}
                    tags={tags}
                    filters={filters}
                    setFilters={setFilters}
                    className="border-none shadow-none pt-4"
                  />
                  <div className="mt-4 flex items-center justify-between gap-3 pt-4 border-t border-gray-200 dark:border-white/10">
                    <p className="text-xs text-gray-500">
                      {t("store.main.found")} <span className="font-bold text-black dark:text-white">{allProducts.length}</span> {t("store.main.items")}
                    </p>
                    {activeFiltersCount > 0 && (
                      <Button
                        onClick={resetFilters}
                        size="sm"
                        className="bg-zinc-900 text-white dark:bg-accent dark:text-black font-bold hover:opacity-90"
                      >
                        {t("store.main.clear_all")}
                      </Button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ✅ Desktop Layout */}
        <div className="flex items-stretch gap-10">
          <aside className="hidden lg:block w-[280px] shrink-0">
            {/* ✅ STICKY FIX: className="h-full" silindi! İndi h-fit olacaq və sticky problemsiz işləyəcək */}
            <StoreSidebar
              categories={categories}
              tags={tags}
              filters={filters}
              setFilters={setFilters}
            />
          </aside>

          <main className="flex-1 min-w-0">
            {/* Main Product Container */}
            <div className="rounded-3xl border border-gray-200 dark:border-white/10 bg-white dark:bg-card/40 backdrop-blur-xl shadow-sm dark:shadow-[0_20px_80px_rgba(0,0,0,0.55)] overflow-hidden min-h-[500px] h-full flex flex-col">
              <div className="p-5 sm:p-8 flex-1">
                
                {/* Top Info Row */}
                <div className="flex items-center justify-between gap-4 mb-8 pb-4 border-b border-gray-100 dark:border-white/10">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {t("store.main.showing")} <span className="text-zinc-900 dark:text-white font-bold">{visibleProducts.length}</span> {t("store.main.of")} <span className="text-zinc-900 dark:text-white font-bold">{allProducts.length}</span> {t("store.main.products")}
                  </p>

                  {activeFiltersCount > 0 && (
                    <Button
                      onClick={resetFilters}
                      variant="ghost"
                      size="sm"
                      className="text-xs font-semibold text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      {t("store.main.reset_filters")}
                    </Button>
                  )}
                </div>

                {/* Products Grid */}
                <AnimatePresence mode="wait">
                  {allProducts.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center justify-center py-20 text-center"
                    >
                      <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-5">
                        <Search className="text-gray-400" size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">
                        {t("store.main.no_matches")}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mx-auto mb-6">
                        {t("store.main.adjust_filters")}
                      </p>
                      <Button
                        onClick={resetFilters}
                        className="bg-zinc-900 text-white dark:bg-accent dark:text-black font-bold"
                      >
                        {t("store.main.clear_all_filters")}
                      </Button>
                    </motion.div>
                  ) : (
                    <>
                      <motion.div
                        key={JSON.stringify(filters)} 
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
                      >
                        {visibleProducts.map((product) => (
                          <motion.div 
                            key={product.id} 
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, margin: "0px 0px -50px 0px" }}
                            variants={itemVariants}
                          >
                            <ProductCard product={product} />
                          </motion.div>
                        ))}
                      </motion.div>

                      {/* Load More Button Area */}
                      {visibleCount < allProducts.length && (
                        <div className="mt-12 flex flex-col items-center">
                          <p className="text-xs font-medium text-gray-400 dark:text-white/40 mb-3">
                            {t("store.main.viewed")} {visibleProducts.length} {t("store.main.of")} {allProducts.length} {t("store.main.products")}
                          </p>
                          
                          <div className="w-48 h-1 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden mb-6">
                            <div 
                                className="h-full bg-zinc-900 dark:bg-accent transition-all duration-500 ease-out"
                                style={{ width: `${progressPercentage}%` }}
                            />
                          </div>

                          <Button
                            onClick={handleLoadMore}
                            variant="outline"
                            className="h-12 px-8 rounded-2xl border-2 border-gray-200 dark:border-white/10 hover:border-zinc-900 dark:hover:border-accent hover:bg-transparent text-zinc-900 dark:text-white hover:text-zinc-900 dark:hover:text-accent font-bold tracking-wide transition-all"
                          >
                            {t("store.main.load_more")}
                            <ArrowDownCircle size={18} className="ml-2" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default Store;