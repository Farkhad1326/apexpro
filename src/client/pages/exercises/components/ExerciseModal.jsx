// client/pages/exercises/components/ExerciseModal.jsx

import React from 'react';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose 
} from "@/shared/ui/shared/dialog";
import { 
  Info, ListChecks, Lightbulb, Target, 
  Activity, X, ChevronRight, ShieldCheck 
} from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const ExerciseModal = ({ exercise, isOpen, onClose }) => {
  if (!exercise) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl bg-white dark:bg-zinc-950 border-none p-0 overflow-hidden rounded-none shadow-[0_0_50px_rgba(0,0,0,0.3)] dark:shadow-[0_0_50px_rgba(212,244,88,0.1)]">
        
        {/* Close Button Override */}
        <DialogClose className="absolute right-6 top-6 z-50 text-zinc-400 hover:text-accent transition-colors">
          <X size={24} />
        </DialogClose>

        <div className="grid md:grid-cols-12 h-full max-h-[90vh] overflow-y-auto no-scrollbar">
          
          {/* --- LEFT SIDE: TACTICAL VISUALS (5 Cols) --- */}
          <div className="md:col-span-5 bg-zinc-50 dark:bg-black p-8 md:p-12 border-r border-zinc-100 dark:border-zinc-900 flex flex-col justify-between">
            <div>
              <div className="font-mono text-[10px] text-accent font-black tracking-[0.3em] mb-8 uppercase">
                // UNIT_VISUALIZATION_LINK
              </div>
              
              <div className="relative aspect-square w-full overflow-hidden border-2 border-white dark:border-zinc-800 shadow-2xl mb-12 group">
                <img 
                  src={exercise.image} 
                  alt={exercise.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              
              {/* Core Specs Grid */}
              <div className="grid grid-cols-1 gap-6">
                <div className="flex items-center gap-5">
                  <div className="h-12 w-12 bg-white dark:bg-zinc-900 flex items-center justify-center text-accent shadow-lg">
                    <Target size={22} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Primary_Target</p>
                    <p className="text-base font-black text-zinc-900 dark:text-zinc-100 uppercase italic tracking-tighter leading-none mt-1">{exercise.target}</p>
                  </div>
                </div>

                <div className="flex items-start gap-5">
                  <div className="h-12 w-12 bg-white dark:bg-zinc-900 flex items-center justify-center text-accent shadow-lg shrink-0">
                    <Activity size={22} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Synergist_Groups</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {exercise.secondaryMuscles.map(m => (
                        <span key={m} className="text-[9px] border border-zinc-200 dark:border-zinc-800 px-2 py-1 text-zinc-500 font-bold uppercase italic">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-zinc-200 dark:border-zinc-900 flex items-center justify-between">
               <span className="font-mono text-[9px] text-zinc-400 uppercase tracking-widest">Status: Ready_for_Execution</span>
               <ShieldCheck size={16} className="text-accent opacity-50" />
            </div>
          </div>

          {/* --- RIGHT SIDE: OPERATIONAL DATA (7 Cols) --- */}
          <div className="md:col-span-7 p-8 md:p-16 bg-white dark:bg-zinc-950">
            <div className="mb-12">
              <span className="bg-accent text-black px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] mb-4 inline-block italic">
                {exercise.difficulty} Level
              </span>
              <h2 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-[0.85]">
                {exercise.name}
              </h2>
            </div>

            <div className="space-y-12">
              {/* Instructions Section */}
              <div>
                <h5 className="flex items-center gap-3 text-sm font-black uppercase tracking-[0.2em] text-zinc-900 dark:text-white mb-6">
                  <ListChecks size={20} className="text-accent" /> Deployment_Steps
                </h5>
                <div className="space-y-6">
                  {exercise.instructions.map((step, idx) => (
                    <div key={idx} className="flex gap-6 group">
                      <div className="flex flex-col items-center">
                        <span className="font-mono text-xs font-black text-accent group-hover:scale-125 transition-transform duration-300">
                          {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </span>
                        <div className="w-[1px] h-full bg-zinc-100 dark:bg-zinc-800 mt-2" />
                      </div>
                      <p className="text-sm md:text-base font-bold text-zinc-500 dark:text-zinc-400 leading-relaxed uppercase tracking-tight pb-2 transition-colors group-hover:text-zinc-900 dark:group-hover:text-zinc-200">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tactical Tips (The Highlight) */}
              <div className="relative p-8 bg-zinc-50 dark:bg-white/[0.02] border-l-[6px] border-accent overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 blur-3xl pointer-events-none" />
                <h5 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.3em] text-accent mb-4">
                  <Lightbulb size={16} /> Tactical_Intelligence
                </h5>
                <ul className="space-y-3">
                  {exercise.tips.map((tip, idx) => (
                    <li key={idx} className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 font-black italic leading-relaxed uppercase flex items-start gap-3">
                      <ChevronRight size={14} className="mt-0.5 shrink-0 text-accent/50" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExerciseModal;