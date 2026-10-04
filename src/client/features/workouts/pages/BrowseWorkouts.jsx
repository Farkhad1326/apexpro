import React, { useState, useEffect } from 'react';
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası
import { workouts } from '@/client/features/workouts/data/workouts';
import WorkoutCard from "@/client/features/workouts/components/WorkoutCard";
import FilterSidebar from '@/client/features/workouts/components/FilterSidebar';
import ProtocolRules from '@/client/components/ProtocolRules';
import { Search, ArrowUpDown, X, ChevronDown, Activity } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

// Local Images
import BuilderLightBg from "@features/workouts/images/gym_interior_bright.png";
import BuilderDarkBg from "@features/workouts/images/gym_industrial_dark.png";

// Shadcn
import { Input } from "@/shared/ui/shadcn/input";
import { Button } from "@/shared/ui/shadcn/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/shadcn/select";

const ITEMS_PER_PAGE = 6;
const levelWeights = { "Beginner": 1, "Intermediate": 2, "Advanced": 3, "All": 0 };

const BrowseWorkouts = ({ embedded = false }) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGoal, setSelectedGoal] = useState("All");
  const [sortBy, setSortBy] = useState("default");

  // Data States
  const [filteredWorkouts, setFilteredWorkouts] = useState(workouts);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  const isFilterActive = searchTerm !== "" || selectedGoal !== "All" || sortBy !== "default";

  // Sort Options i18n ilə
  const SORT_OPTIONS = [
    { label: t("workouts.browse.sort.recommended"), value: "default" },
    { label: t("workouts.browse.sort.rating"), value: "rating-desc" },
    { label: t("workouts.browse.sort.difficulty_asc"), value: "level-asc" },
    { label: t("workouts.browse.sort.difficulty_desc"), value: "level-desc" },
  ];

  // Filter Logic
  useEffect(() => {
    let result = [...workouts];

    if (searchTerm) {
      result = result.filter(w => w.title.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (selectedGoal !== "All") {
      result = result.filter(w => w.meta.goal === selectedGoal);
    }

    switch (sortBy) {
      case 'rating-desc':
        result.sort((a, b) => b.meta.rating - a.meta.rating);
        break;
      case 'level-asc':
        result.sort((a, b) => levelWeights[a.meta.level] - levelWeights[b.meta.level]);
        break;
      case 'level-desc':
        result.sort((a, b) => levelWeights[b.meta.level] - levelWeights[a.meta.level]);
        break;
      default:
        break;
    }

    setFilteredWorkouts(result);
    setVisibleCount(ITEMS_PER_PAGE);
  }, [searchTerm, selectedGoal, sortBy]);

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedGoal("All");
    setSortBy("default");
  };

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + ITEMS_PER_PAGE);
  };

  const visibleWorkouts = filteredWorkouts.slice(0, visibleCount);

  return (
    <div className={cx(
      embedded ? "w-full" : "min-h-screen relative transition-colors duration-300",
      "bg-white dark:bg-black"
    )}>

      {/* ================= HERO SECTION ================= */}
      {!embedded && (
        <section className="relative w-full h-[500px] md:h-[650px] overflow-hidden flex items-center">
          {/* Background Images */}
          <div className="absolute inset-0 z-0">
            <img
              src={BuilderLightBg}
              alt="Gym Interior"
              className="w-full h-full object-cover dark:hidden"
            />
            <img
              src={BuilderDarkBg}
              alt="Gym Industrial"
              className="w-full h-full object-cover hidden dark:block opacity-60"
            />
            {/* Gradient Overlays */}
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/40 to-transparent dark:from-black dark:via-black/40 dark:to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent dark:from-black" />
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-6 animate-in fade-in slide-in-from-left-4 duration-700">
                <div className="h-[2px] w-12 bg-emerald-600 dark:bg-accent" />
                <span className="font-black tracking-[0.3em] text-[10px] md:text-xs text-emerald-600 dark:text-accent uppercase">
                  {t("workouts.browse.protocol_db")}
                </span>
              </div>

              <h1 className="text-6xl md:text-9xl font-black italic mb-8 leading-[0.85] uppercase text-zinc-900 dark:text-white tracking-tighter animate-in fade-in slide-in-from-bottom-5 duration-1000">
                {t("workouts.browse.hero_part1")} <br />
                <span className="text-transparent [-webkit-text-stroke:1.5px_#18181b] dark:[-webkit-text-stroke:1.5px_white]">
                  {t("workouts.browse.hero_part2")}
                </span>
              </h1>

              {/* Nike-Style Floating Search */}
              {/* SEARCH COMMAND BAR (Minimal Nike/GymShark Hybrid) */}
              <div className="relative group max-w-2xl mt-12 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-200">
                {/* soft glow */}
                <div className="pointer-events-none absolute -inset-2 rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 bg-emerald-500/10 dark:bg-accent/12 blur-2xl" />

                <div className={cx(
                  "relative flex items-center rounded-2xl h-14 md:h-16",
                  "px-4 md:px-5",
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
                  <div className="flex items-center justify-center w-10">
                    <Search
                      size={18}
                      strokeWidth={3}
                      className="text-zinc-400 group-focus-within:text-emerald-600 dark:group-focus-within:text-accent transition-colors"
                    />
                  </div>

                  <Input
                    type="text"
                    placeholder={t("workouts.browse.search_placeholder")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={cx(
                      "h-full w-full border-none shadow-none focus-visible:ring-0 bg-transparent",
                      "text-[13px] md:text-[15px] font-black italic uppercase tracking-[0.18em]",
                      "placeholder:text-zinc-300 dark:placeholder:text-zinc-800",
                      "text-zinc-900 dark:text-white"
                    )}
                  />

                  {/* optional status on md+ (keeps it clean) */}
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
          </div>
        </section>
      )}

      {/* ================= MAIN CONTENT ================= */}
      {/* GAP FIX: mt-[-40px] kimi mənfi marginlər yoxdur, Hero-dan sonra təmiz məsafə var */}
      <div className={cx(embedded ? "w-full" : "container mx-auto px-4 relative z-10 py-20")}>

        <div className={cx("flex flex-col lg:flex-row items-start", embedded ? "gap-8" : "gap-16")}>

          {/* SIDEBAR - Fixed Overlap */}
          {/* SIDEBAR (Sticky) */}
          <div
            className={cx(
              "w-full lg:w-[320px] shrink-0",
              !embedded && "lg:self-start lg:sticky z-40"
            )}
            style={!embedded ? { top: "calc(var(--app-navbar-h,72px) + 16px)" } : undefined}
          >
            <FilterSidebar
              selectedGoal={selectedGoal}
              setSelectedGoal={setSelectedGoal}
              isFilterActive={isFilterActive}
              resetFilters={resetFilters}
            />
          </div>


          {/* MAIN GRID */}
          <main className="flex-1 min-w-0">

            {/* Results Info & Sort */}
            <div className="flex flex-col sm:flex-row justify-between items-end border-b-2 border-gray-100 dark:border-zinc-900 pb-8 mb-12 gap-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Activity size={14} className="text-emerald-600 dark:text-accent" />
                  <p className="font-black text-[10px] uppercase tracking-[0.3em] text-gray-400">
                    {t("workouts.browse.system_output")}
                  </p>
                </div>
                <h2 className="text-5xl font-black uppercase tracking-tighter italic text-zinc-900 dark:text-white">
                  {filteredWorkouts.length} <span className="text-xl not-italic text-gray-300 dark:text-zinc-700 font-bold ml-2">/ {t("workouts.browse.results")}</span>
                </h2>
              </div>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger
                  className={cx(
                    "group flex items-center gap-3 w-full sm:w-[240px] h-12 px-4 rounded-xl",
                    "border transition-all duration-300",
                    "font-black uppercase italic tracking-[0.22em] text-[10px]",
                    "bg-white/70 backdrop-blur-xl border-zinc-200/70 text-zinc-900",
                    "hover:border-zinc-900/50",
                    "shadow-[0_14px_40px_-30px_rgba(0,0,0,0.35)]",
                    "dark:bg-white/[0.04] dark:border-white/10 dark:text-white dark:shadow-none",
                    "dark:hover:border-accent/50",
                    sortBy !== "default" && "ring-2 ring-zinc-900/15 border-zinc-900/60 dark:ring-accent/20 dark:border-accent/60"
                  )}
                >
                  <ArrowUpDown
                    size={14}
                    className={cx(
                      "transition-opacity",
                      sortBy !== "default" ? "text-emerald-600 dark:text-accent opacity-100" : "opacity-30"
                    )}
                  />
                  <SelectValue placeholder={t("workouts.browse.sort_placeholder")} />
                  {/* micro chevron feel */}
                  <span className="ml-auto opacity-40 group-hover:opacity-70 transition-opacity">▾</span>
                </SelectTrigger>

                <SelectContent className="bg-white/95 dark:bg-zinc-950/80 backdrop-blur-xl border border-zinc-200/70 dark:border-white/10 rounded-xl shadow-2xl p-1">
                  {SORT_OPTIONS.map(opt => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-[10px] font-black uppercase tracking-widest cursor-pointer rounded-lg py-3 px-3 focus:bg-zinc-900 focus:text-white dark:focus:bg-accent dark:focus:text-black"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Workout Grid */}
            {filteredWorkouts.length > 0 ? (
              <div className="space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {visibleWorkouts.map(program => (
                    <WorkoutCard key={program.id} data={program} />
                  ))}
                </div>

                {/* Load More - Gymshark Button Style */}
                {visibleCount < filteredWorkouts.length && (
                  <div className="pt-12 flex justify-center">
                    <Button
                      onClick={handleLoadMore}
                      className={cx(
                        "group relative h-12 px-10 rounded-xl overflow-hidden",
                        "font-black uppercase italic tracking-[0.28em] text-[11px]",
                        "transition-all duration-300 active:scale-[0.98]",
                        "border border-white/10 dark:border-black/10",
                        "bg-zinc-900 text-white hover:bg-zinc-950",
                        "shadow-[0_18px_50px_-34px_rgba(0,0,0,0.75)]",
                        "dark:bg-accent dark:text-black dark:hover:bg-[#ccff00]",
                        "dark:shadow-[0_18px_50px_-34px_rgba(204,255,0,0.35)]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/25 dark:focus-visible:ring-accent/25"
                      )}
                    >
                      {/* subtle top shine */}
                      <span className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-b from-white/12 to-transparent dark:from-black/10" />
                      {/* micro underline (Nike vibe) */}
                      <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-2 h-px w-8 opacity-0 group-hover:opacity-100 group-hover:w-14 transition-all duration-300 bg-white/55 dark:bg-black/40" />

                      <span className="relative flex items-center gap-3">
                        {t("workouts.browse.load_more")}
                        <ChevronDown size={16} className="opacity-80 group-hover:translate-y-0.5 transition-transform duration-300" />
                      </span>
                    </Button>

                  </div>
                )}
              </div>
            ) : (
              /* Empty State - Tech Style */
              <div className={cx(
                "py-32 text-center border-4 border-dashed rounded-[3rem] transition-colors",
                "border-gray-100 bg-gray-50/50",
                "dark:border-zinc-900 dark:bg-zinc-950/50"
              )}>
                <h3 className="text-4xl font-black uppercase italic mb-4 text-gray-200 dark:text-zinc-800 tracking-tighter">
                  {t("workouts.browse.no_results_title")}
                </h3>
                <p className="text-gray-400 dark:text-zinc-600 mb-12 max-w-xs mx-auto text-xs font-black uppercase tracking-widest">
                  {t("workouts.browse.no_results_desc")}
                </p>
                <Button
                  onClick={resetFilters}
                  className="px-12 h-14 rounded-2xl font-black uppercase italic tracking-widest transition-all bg-zinc-900 text-white dark:bg-white dark:text-black hover:scale-105"
                >
                  {t("workouts.browse.reset_system")}
                </Button>
              </div>
            )}
          </main>
        </div>

        {!embedded && (
          <div className="mt-32">
            <ProtocolRules />
          </div>
        )}

      </div>
    </div>
  );
};

export default BrowseWorkouts;