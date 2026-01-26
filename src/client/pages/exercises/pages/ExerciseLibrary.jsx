// client/features/exercises/pages/ExerciseLibrary.jsx

import React, { useState, useMemo, useEffect } from 'react';
import { exercises } from '../data/exercises';
import ExerciseCard from '../components/ExerciseCard';
import ExerciseFilters from '../components/ExerciseFilters';
import ExerciseModal from '../components/ExerciseModal';
import { Search, LayoutGrid, Info, ChevronDown } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";
import { Input } from "@/shared/ui/shared/input";
import { Button } from "@/shared/ui/shared/button";

// Local Background Images
import HeaderLightBg from "../images/gym_apex-light.png";
import HeaderDarkBg from "../images/gym_apex-dark.png";

const INITIAL_VISIBLE_COUNT = 12;

const ExerciseLibrary = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [filters, setFilters] = useState({
    bodyPart: "All",
    equipment: "All",
    mechanics: "All"
  });

  // Reset pagination when search or filters change
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [searchTerm, filters]);

  const stats = useMemo(() => ({
    total: exercises.length,
    filtered: 0 
  }), []);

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

  // Paginated Results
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
    <div className="min-h-screen bg-background transition-colors duration-500 pb-20">
      
      {/* --- 1. HERO HEADER SECTION (LEFT ALIGNED) --- */}
      <div className="relative h-[60vh] md:h-[70vh] w-full overflow-hidden flex items-center justify-start">
        {/* Background Images Layer */}
        <div className="absolute inset-0 z-0">
          <img 
            src={HeaderLightBg} 
            alt="APEXPRO Light" 
            className="w-full h-full object-cover dark:hidden animate-slow-zoom" 
          />
          <img 
            src={HeaderDarkBg} 
            alt="APEXPRO Dark" 
            className="w-full h-full object-cover hidden dark:block animate-slow-zoom opacity-60" 
          />
          {/* Overlays */}
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        </div>

        {/* Branding & Title (Left Side) */}
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl text-left">
             <span className="font-mono text-[10px] md:text-xs font-black tracking-[0.5em] text-accent mb-6 uppercase block animate-in fade-in slide-in-from-left-4">
                /// TACTICAL_EXERCISE_DATABASE_V1
             </span>
             <h1 className="text-7xl md:text-[10rem] font-black italic tracking-tighter leading-none uppercase text-zinc-900 dark:text-white drop-shadow-2xl animate-in fade-in slide-in-from-left-6">
                APEX<span className="text-accent">PRO</span>
             </h1>
             <div className="mt-8 flex items-center gap-4 animate-in fade-in slide-in-from-left-8 duration-1000">
                <div className="h-[2px] w-12 bg-accent" />
                <p className="text-zinc-700 dark:text-white text-xs md:text-sm font-black uppercase tracking-[0.3em] italic">
                   The Standard of Physical Excellence
                </p>
             </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 -mt-24 relative z-20">
        
        {/* --- 2. SEARCH COMMAND BAR --- */}
        <div className="max-w-4xl mb-20">
           <div className="group relative">
              <div className="absolute -inset-1 bg-accent/20 rounded-none blur opacity-25 group-focus-within:opacity-100 transition duration-1000"></div>
              <div className="relative flex items-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-1">
                 <div className="pl-6 pr-4">
                    <Search className="text-zinc-400 group-focus-within:text-accent transition-colors" size={24} />
                 </div>
                 <Input 
                   placeholder="IDENTIFY MOVEMENT PATTERN (e.g. BENCH PRESS)..." 
                   className="h-16 border-none shadow-none focus-visible:ring-0 text-xl font-black italic uppercase placeholder:text-zinc-300 dark:placeholder:text-zinc-700 bg-transparent"
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                 />
                 <div className="pr-6 hidden md:block border-l border-zinc-100 dark:border-zinc-800 ml-4 pl-6">
                    <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-600 font-bold tracking-widest uppercase">Sync_Stable</span>
                 </div>
              </div>
           </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-16">
          
          {/* --- 3. TACTICAL SIDEBAR (FILTERS) --- */}
          <div className="lg:w-1/4">
            <ExerciseFilters 
              filters={filters}
              setFilters={setFilters}
              stats={{ ...stats, filtered: filteredExercises.length }}
              isFilterActive={isFilterActive}
              resetFilters={resetFilters}
            />
          </div>

          {/* --- 4. EXERCISE GRID (THE UNITS) --- */}
          <main className="lg:w-3/4">
            <div className="flex items-center justify-between mb-10 border-b border-zinc-100 dark:border-zinc-900 pb-6">
               <div className="flex items-center gap-4">
                  <LayoutGrid size={18} className="text-accent" />
                  <h2 className="text-2xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white">
                     Detected_Units <span className="text-accent ml-2">[{filteredExercises.length}]</span>
                  </h2>
               </div>
               <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  <span className="text-accent animate-pulse">•</span> Live_DB_Synchronization
               </div>
            </div>

            {visibleExercises.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                  {visibleExercises.map(ex => (
                    <ExerciseCard 
                      key={ex.id} 
                      data={ex} 
                      onClick={() => setSelectedExercise(ex)} 
                    />
                  ))}
                </div>

                {/* LOAD MORE ACTION */}
                {visibleCount < filteredExercises.length && (
                  <div className="mt-16 flex justify-center">
                    <Button 
                      onClick={handleLoadMore}
                      className="group relative h-14 px-12 bg-zinc-900 dark:bg-zinc-800 text-white font-black uppercase text-xs tracking-[0.2em] rounded-none hover:bg-accent hover:text-black transition-all"
                    >
                      <ChevronDown className="mr-2 group-hover:translate-y-1 transition-transform" size={18} />
                      Load More Tactical Units
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-accent opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="py-32 text-center border-2 border-dashed border-zinc-200 dark:border-zinc-900 rounded-none bg-zinc-50/50 dark:bg-zinc-900/10">
                <Info size={40} className="mx-auto text-zinc-300 dark:text-zinc-800 mb-6" />
                <h3 className="text-3xl font-black text-zinc-300 dark:text-zinc-800 uppercase italic mb-2 tracking-tighter">Zero Units Detected</h3>
                <p className="text-zinc-400 dark:text-zinc-600 text-[10px] font-black uppercase tracking-[0.3em]">No movements found. Reset parameters to re-sync.</p>
                <Button 
                   onClick={resetFilters}
                   className="mt-8 px-8 py-3 bg-zinc-900 dark:bg-accent text-white dark:text-black font-black uppercase text-[10px] tracking-widest hover:scale-105 transition-transform rounded-none"
                >
                   Reset Search Command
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