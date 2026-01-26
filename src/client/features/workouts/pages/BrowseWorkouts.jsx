// client/features/workouts/pages/BrowseWorkouts.jsx

import React, { useState, useEffect } from 'react';
import { workouts } from '@/client/features/workouts/data/workouts';
import WorkoutCard from "@/client/features/workouts/components/WorkoutCard";
import FilterSidebar from '@/client/features/workouts/components/FilterSidebar';
import ProtocolRules from '../../../components/ProtocolRules';
import { Search, ArrowUpDown, X, ChevronDown } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

// Local Images
import BuilderLightBg from "@features/workouts/images/gym_interior_bright.png";
import BuilderDarkBg from "@features/workouts/images/gym_industrial_dark.png";


// Shadcn
import { Input } from "@/shared/ui/shared/input";
import { Button } from "@/shared/ui/shared/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/shared/select";

const SORT_OPTIONS = [
  { label: "Recommended", value: "default" },
  { label: "Rating: High to Low", value: "rating-desc" },
  { label: "Difficulty: Easy to Hard", value: "level-asc" },
  { label: "Difficulty: Hard to Easy", value: "level-desc" },
];

const ITEMS_PER_PAGE = 6;
const levelWeights = { "Beginner": 1, "Intermediate": 2, "Advanced": 3, "All": 0 };

const BrowseWorkouts = ({ embedded = false }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGoal, setSelectedGoal] = useState("All");
  const [sortBy, setSortBy] = useState("default");
  
  // Data States
  const [filteredWorkouts, setFilteredWorkouts] = useState(workouts);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  const isFilterActive = searchTerm !== "" || selectedGoal !== "All" || sortBy !== "default";

  // Filter Logic
  useEffect(() => {
    let result = [...workouts];

    if (searchTerm) {
      result = result.filter(w => w.title.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (selectedGoal !== "All") {
      result = result.filter(w => w.meta.goal.includes(selectedGoal));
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
      embedded ? "w-full" : "min-h-screen relative overflow-hidden transition-colors duration-300",
      "bg-gray-50 dark:bg-black selection:bg-emerald-500/30 selection:text-emerald-900 dark:selection:bg-accent/30 dark:selection:text-accent"
    )}>
      
      {/* --- HERO BACKGROUND IMAGES (LOCAL) --- */}
      {!embedded && (
        <div className="absolute top-0 left-0 w-full h-[750px] z-0 overflow-hidden pointer-events-none">
           
           {/* Light Mode Local Background */}
           <img 
             src={BuilderLightBg} 
             alt="Bright Gym"
             className="w-full h-full object-cover opacity-95 dark:hidden" 
           />

           {/* Dark Mode Local Background */}
           <img 
             src={BuilderDarkBg} 
             alt="Dark Neon Gym"
             className="w-full h-full object-cover opacity-40 hidden dark:block grayscale-[20%]" 
           />

           {/* GRADIENT OVERLAY */}
           <div className={cx(
             "absolute inset-0 bg-gradient-to-b",
             "from-gray-50/40 via-gray-50/80 to-gray-50", 
             "dark:from-black/30 dark:via-black/70 dark:to-black"
           )} />
        </div>
      )}

      {/* --- Dark Mode Glows --- */}
      {!embedded && (
        <div className="hidden dark:block pointer-events-none absolute inset-0 z-0">
           <div className="absolute top-0 right-0 h-[600px] w-[600px] rounded-full bg-purple-500/10 blur-[120px]" />
           <div className="absolute top-40 -left-20 h-[500px] w-[500px] rounded-full bg-accent/5 blur-[100px]" />
        </div>
      )}

      <div className={cx(embedded ? "w-full" : "container mx-auto px-4 relative z-10")}>
        
        <div className={cx(embedded ? "pt-4 pb-8" : "pt-24 pb-12", "max-w-4xl relative")}>
          {!embedded && (
            <>
              <h4 className="font-black tracking-[0.25em] uppercase mb-4 text-xs md:text-sm text-emerald-600 dark:text-accent animate-in fade-in slide-in-from-left-4 duration-700">
                /// PROTOCOL_DATABASE_V1.0
              </h4>
              <h1 className="text-5xl md:text-7xl font-black italic mb-8 leading-[0.9] uppercase text-zinc-900 dark:text-white animate-in fade-in slide-in-from-bottom-5 duration-1000">
                Forge Your <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-neon-green dark:to-emerald-400">
                  Legacy
                </span>
              </h1>
            </>
          )}

          {/* Search Bar */}
          <div className="relative group max-w-2xl animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-100">
            <div className="hidden dark:block absolute -inset-0.5 bg-gradient-to-r from-neon-green to-emerald-500 rounded-2xl transition duration-500 opacity-20 group-hover:opacity-40 blur"></div>
            
            <div className={cx(
              "relative flex items-center rounded-2xl p-1 transition-all",
              "bg-white/70 backdrop-blur-xl border border-gray-200 shadow-sm",
              "dark:bg-zinc-900/80 dark:backdrop-blur-xl dark:border-zinc-800"
            )}>
              <div className="pl-4 pr-2 text-gray-400 dark:text-zinc-500">
                <Search size={22} />
              </div>
              <Input
                type="text"
                placeholder="Find your next protocol..."
                className={cx(
                  "w-full px-2 py-4 text-lg font-bold border-none shadow-none focus-visible:ring-0 h-auto",
                  "bg-transparent text-zinc-900 placeholder:text-gray-400",
                  "dark:text-white dark:placeholder:text-zinc-600"
                )}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm("")} 
                  className="px-4 text-gray-400 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className={cx("flex flex-col lg:flex-row pt-4 mb-20", embedded ? "gap-8" : "gap-12")}>
          
          <div className="lg:w-1/4">
            <FilterSidebar 
              selectedGoal={selectedGoal}
              setSelectedGoal={setSelectedGoal}
              isFilterActive={isFilterActive}
              resetFilters={resetFilters}
            />
          </div>

          <main className="lg:w-3/4">
            
            <div className="flex flex-col sm:flex-row justify-between items-end border-b border-gray-200 dark:border-zinc-800 pb-6 mb-8 gap-4">
              <div>
                <p className="font-mono text-[10px] mb-1 uppercase tracking-[0.2em] text-gray-500 dark:text-zinc-500">
                    System_Output
                </p>
                <p className="text-4xl font-black uppercase tracking-tighter italic text-zinc-900 dark:text-white">
                  {filteredWorkouts.length} <span className="text-lg not-italic text-gray-400 dark:text-zinc-600 font-medium">Results</span>
                </p>
              </div>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger 
                  className={cx(
                    "flex items-center gap-3 px-6 py-6 rounded-2xl w-[250px] h-auto transition-all font-bold",
                    "bg-white border-gray-200 text-zinc-700 hover:border-gray-300",
                    "dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-700",
                    sortBy !== 'default' && "border-emerald-500 ring-1 ring-emerald-500 dark:border-accent dark:ring-accent"
                  )}
                >
                  <ArrowUpDown size={16} className={sortBy !== 'default' ? "text-emerald-600 dark:text-accent" : "opacity-50"} />
                  <SelectValue placeholder="Sort Parameters" className="uppercase tracking-widest" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800 rounded-xl">
                  {SORT_OPTIONS.map(opt => (
                    <SelectItem 
                      key={opt.value} 
                      value={opt.value}
                      className="text-xs font-black uppercase focus:bg-gray-100 dark:focus:bg-zinc-800 py-3"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {filteredWorkouts.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-10">
                  {visibleWorkouts.map(program => (
                    <WorkoutCard key={program.id} data={program} />
                  ))}
                </div>

                {visibleCount < filteredWorkouts.length && (
                  <div className="mt-16 flex justify-center">
                    <Button
                      onClick={handleLoadMore}
                      className={cx(
                        "h-14 px-12 rounded-2xl font-black uppercase tracking-[0.1em] text-xs transition-all shadow-xl active:scale-95 group",
                        "bg-zinc-900 text-white hover:bg-zinc-800",
                        "dark:bg-zinc-900 dark:text-white dark:border dark:border-zinc-800 dark:hover:bg-accent dark:hover:text-black"
                      )}
                    >
                      Initialize Next Protocols
                      <ChevronDown size={18} className="ml-2 group-hover:translate-y-1 transition-transform" />
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className={cx(
                  "py-24 text-center border-2 border-dashed rounded-[2.5rem]",
                  "border-gray-200 bg-gray-50/50",
                  "dark:border-zinc-800 dark:bg-zinc-950"
              )}>
                <h3 className="text-3xl font-black uppercase italic mb-2 text-zinc-300 dark:text-zinc-700">
                    404_DATABASE_EMPTY
                </h3>
                <p className="text-gray-500 dark:text-zinc-500 mb-10 max-w-xs mx-auto text-sm font-medium">
                    No protocols found with current filter parameters.
                </p>
                <Button 
                  onClick={resetFilters}
                  className={cx(
                      "px-10 h-14 rounded-2xl font-black uppercase tracking-widest transition-all",
                      "bg-zinc-900 text-white hover:shadow-2xl",
                      "dark:bg-accent dark:text-black dark:shadow-[0_0_20px_rgba(212,244,88,0.2)]"
                  )}
                >
                  Reset System
                </Button>
              </div>
            )}
          </main>
        </div>

        {!embedded && <ProtocolRules />}

      </div>
    </div>
  );
};

export default BrowseWorkouts;