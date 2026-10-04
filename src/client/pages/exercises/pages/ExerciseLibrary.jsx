import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next'; // ✅ i18n
import { exercises } from '@/client/pages/exercises/data/exercises';
import ExerciseCard from '@/client/pages/exercises/components/ExerciseCard';
import ExerciseFilters from '@/client/pages/exercises/components/ExerciseFilters';
import ExerciseModal from '@/client/pages/exercises/components/ExerciseModal';
import { Search, LayoutGrid, Info, ChevronDown, Activity } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";
import { Input } from "@/shared/ui/shadcn/input";
import { Button } from "@/shared/ui/shadcn/button";

// Local Background Images
import HeaderLightBg from "@/client/pages/exercises/images/gym_apex-light.png";
import HeaderDarkBg from "@/client/pages/exercises/images/gym_apex-dark.png";

const INITIAL_VISIBLE_COUNT = 12;

const ExerciseLibrary = () => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [filters, setFilters] = useState({
    bodyPart: "All",
    equipment: "All",
    mechanics: "All"
  });

  useEffect(() => {
    setTimeout(() => {
      setVisibleCount(INITIAL_VISIBLE_COUNT);
    }, 0);
  }, [searchTerm, filters]);

  // Professional Filtering Logic
  const filteredExercises = useMemo(() => {
    return exercises.filter(ex => {
      const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesBodyPart = filters.bodyPart === "All" || ex.bodyPart === filters.bodyPart;
      const matchesEquipment = filters.equipment === "All" || ex.equipment.includes(filters.equipment);
      const matchesMechanics = filters.mechanics === "All" || ex.mechanics === filters.mechanics;

      return matchesSearch && matchesBodyPart && matchesEquipment && matchesMechanics;
    });
  }, [searchTerm, filters]);

  const stats = useMemo(() => ({
    total: exercises.length,
    filtered: filteredExercises.length
  }), [filteredExercises.length]);

  const visibleExercises = filteredExercises.slice(0, visibleCount);
  const isFilterActive = searchTerm !== "" || filters.bodyPart !== "All" || filters.equipment !== "All" || filters.mechanics !== "All";

  const resetFilters = () => {
    setSearchTerm("");
    setFilters({ bodyPart: "All", equipment: "All", mechanics: "All" });
  };

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + INITIAL_VISIBLE_COUNT);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] transition-colors duration-500 pb-20">

      {/* ================= 1. DYNAMIC HERO SECTION ================= */}
      <section className="relative h-[65vh] md:h-[75vh] w-full flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={HeaderLightBg}
            alt="APEXPRO Light"
            className="w-full h-full object-cover dark:hidden animate-pulse duration-[10s]"
          />
          <img
            src={HeaderDarkBg}
            alt="APEXPRO Dark"
            className="w-full h-full object-cover hidden dark:block opacity-40 scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/60 to-transparent dark:from-[#09090b] dark:via-[#09090b]/80 dark:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-[#09090b] via-transparent to-transparent" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="max-w-5xl">
            <span className="font-mono text-[10px] sm:text-[11px] md:text-xs font-black tracking-[0.6em] text-emerald-600 dark:text-accent mb-6 block uppercase animate-in fade-in slide-in-from-left-8">
               /// {t("exercises.library.hero_tag")}
            </span>

            {/* responsive-only: prevent overflow on small screens, keep same style */}
            <h1 className="text-5xl sm:text-7xl md:text-[8.5rem] lg:text-[11rem] font-black italic tracking-tighter leading-[0.8] uppercase text-zinc-900 dark:text-white mb-8 animate-in fade-in slide-in-from-left-10 duration-700">
              APEX<span className="text-emerald-600 dark:text-accent">PRO</span>
            </h1>

            <div className="flex items-center gap-4 sm:gap-6 animate-in fade-in slide-in-from-left-12 duration-1000">
              <div className="h-[3px] w-12 sm:w-16 bg-zinc-900 dark:bg-accent" />
              <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm md:text-lg font-black uppercase tracking-[0.4em] italic">
                {t("exercises.library.hero_sub")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* responsive-only: negative margin scales by breakpoints */}
      <div className="container mx-auto px-4 sm:px-6 -mt-16 sm:-mt-20 md:-mt-24 relative z-20">

        {/* ================= 2. SEARCH COMMAND BAR ================= */}
        <div className="max-w-4xl mb-16 sm:mb-20 md:mb-24">
          <div className="group relative">
            {/* soft glow */}
            <div className="pointer-events-none absolute -inset-2 rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 bg-emerald-500/10 dark:bg-accent/12 blur-2xl" />

            <div className={cx(
              "relative flex items-center rounded-2xl h-14 md:h-16",
              "px-3 sm:px-4 md:px-5",
              "border transition-all duration-300",
              // light
              "bg-white/70 backdrop-blur-xl border-zinc-200/70",
              "shadow-[0_18px_50px_-40px_rgba(0,0,0,0.35)]",
              // dark
              "dark:bg-white/[0.04] dark:border-white/10 dark:shadow-none",
              // focus ring
              "group-focus-within:border-emerald-500/40 dark:group-focus-within:border-accent/45",
              "group-focus-within:ring-2 group-focus-within:ring-emerald-500/10 dark:group-focus-within:ring-accent/15"
            )}>
              {/* left icon */}
              <div className="flex items-center justify-center w-9 sm:w-10">
                <Search
                  size={18}
                  strokeWidth={3}
                  className="text-zinc-400 group-focus-within:text-emerald-600 dark:group-focus-within:text-accent transition-colors"
                />
              </div>

              <Input
                placeholder={t("exercises.library.search_placeholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={cx(
                  "h-full border-none shadow-none focus-visible:ring-0 bg-transparent",
                  "text-[12px] sm:text-[13px] md:text-[15px] font-black italic uppercase tracking-[0.18em]",
                  "placeholder:text-zinc-200 dark:placeholder:text-zinc-800",
                  "text-zinc-900 dark:text-white"
                )}
              />

              {/* right status */}
              <div className="hidden md:flex items-center gap-3 pl-4 pr-2 border-l border-zinc-200/60 dark:border-white/10">
                <Activity size={16} className="text-emerald-600 dark:text-accent opacity-90" />
                <span className="text-[10px] font-black tracking-[0.22em] uppercase italic text-zinc-400 dark:text-zinc-600">
                  SYNC_STABLE
                </span>
              </div>

              {/* subtle underline (Nike vibe) */}
              <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-2 h-px w-8 opacity-0 group-focus-within:opacity-100 group-focus-within:w-14 transition-all duration-300 bg-emerald-500/35 dark:bg-accent/35" />
            </div>
          </div>
        </div>

        {/* ================= 3. CONTENT LAYOUT ================= */}
        <div className="flex flex-col lg:flex-row gap-12 md:gap-16 lg:gap-20">

          {/* SIDEBAR */}
          <div
            className="lg:w-1/4 relative lg:self-start lg:sticky z-40"
            style={{ top: "calc(var(--app-navbar-h,72px) + 16px)" }}
          >
            <ExerciseFilters
              filters={filters}
              setFilters={setFilters}
              stats={stats}
              isFilterActive={isFilterActive}
              resetFilters={resetFilters}
            />
          </div>

          {/* MAIN GRID */}
          <main className="lg:w-3/4">
            {/* responsive-only: prevent header overflow on small screens */}
            <div className="flex flex-col sm:flex-row sm:items-end items-start justify-between gap-6 sm:gap-0 mb-10 sm:mb-12 border-b-2 border-zinc-50 dark:border-zinc-900 pb-6 sm:pb-8">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <LayoutGrid size={20} className="text-emerald-600 dark:text-accent" />
                  <h2 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-none">
                    {t("exercises.library.detected_units")}
                  </h2>
                </div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">
                  <span className="text-emerald-500 dark:text-accent animate-pulse mr-2">●</span>
                  {t("exercises.library.live_sync")}
                </p>
              </div>

              <div className="text-4xl sm:text-5xl font-black italic text-zinc-100 dark:text-zinc-900 tracking-tighter">
                {filteredExercises.length.toString().padStart(3, '0')}
              </div>
            </div>

            {visibleExercises.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8 lg:gap-10">
                  {visibleExercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="animate-in fade-in slide-in-from-bottom-8 duration-700"
                      style={{ transitionDelay: `${idx * 50}ms` }}
                    >
                      <ExerciseCard
                        data={ex}
                        onClick={() => setSelectedExercise(ex)}
                      />
                    </div>
                  ))}
                </div>

                {/* LOAD MORE */}
                {visibleCount < filteredExercises.length && (
                  <div className="mt-12 sm:mt-16 flex justify-center">
                    <Button
                      onClick={handleLoadMore}
                      className={cx(
                        "group relative h-12 px-6 sm:px-10 rounded-xl overflow-hidden",
                        "w-full sm:w-auto",
                        "font-black uppercase italic tracking-[0.28em] text-[11px]",
                        "transition-all duration-300 active:scale-[0.98]",
                        "border border-white/10 dark:border-black/10",
                        // keep same colors
                        "bg-zinc-900 text-white hover:bg-zinc-950",
                        "dark:bg-accent dark:text-black dark:hover:bg-[#ccff00]",
                        // premium shadow
                        "shadow-[0_18px_50px_-34px_rgba(0,0,0,0.75)]",
                        "dark:shadow-[0_18px_50px_-34px_rgba(204,255,0,0.35)]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/25 dark:focus-visible:ring-accent/25"
                      )}
                    >
                      {/* subtle top shine */}
                      <span className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-b from-white/12 to-transparent dark:from-black/10" />
                      {/* micro underline */}
                      <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-2 h-px w-8 opacity-0 group-hover:opacity-100 group-hover:w-14 transition-all duration-300 bg-white/55 dark:bg-black/40" />

                      <span className="relative flex items-center justify-center gap-3">
                        {t("exercises.library.load_more")}
                        <ChevronDown size={16} className="opacity-80 group-hover:translate-y-0.5 transition-transform duration-300" />
                      </span>
                    </Button>
                  </div>
                )}

              </>
            ) : (
              <div className="py-24 sm:py-32 md:py-40 text-center rounded-[3rem] border-4 border-dashed border-zinc-100 dark:border-zinc-900 bg-zinc-50/30 dark:bg-white/[0.01]">
                <Info size={44} className="sm:hidden mx-auto text-zinc-200 dark:text-zinc-800 mb-8" />
                <Info size={60} className="hidden sm:block mx-auto text-zinc-200 dark:text-zinc-800 mb-8" />
                <h3 className="text-2xl sm:text-4xl font-black text-zinc-300 dark:text-zinc-700 uppercase italic mb-4 tracking-tighter">
                  {t("exercises.library.empty_title")}
                </h3>
                <p className="text-zinc-400 dark:text-zinc-500 text-xs font-black uppercase tracking-[0.3em] mb-12">
                  {t("exercises.library.empty_sub")}
                </p>
                <Button
                  onClick={resetFilters}
                  className="w-full sm:w-auto px-10 h-14 bg-zinc-900 dark:bg-white text-white dark:text-black font-black uppercase text-xs tracking-widest hover:bg-emerald-600 dark:hover:bg-accent transition-colors rounded-xl"
                >
                  {t("exercises.library.reset_btn")}
                </Button>
              </div>
            )}
          </main>
        </div>
      </div>

      <ExerciseModal
        exercise={selectedExercise}
        isOpen={!!selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />
    </div>
  );
};

export default ExerciseLibrary;