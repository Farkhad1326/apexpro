// client/features/workouts/pages/WorkoutDetail.jsx

import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { workouts } from '@/client/features/workouts/data/workouts.js';
import { 
  ArrowLeft, Clock, Dumbbell, ShieldCheck, 
  ChevronDown, ChevronUp, Flame, Info, CheckCircle2, 
  Target, Zap, Activity
} from 'lucide-react';

import { cx } from "@/client/features/store/lib/helpers";

// Shadcn UI
import { Button } from "@/shared/ui/shared/button";
import { Badge } from "@/shared/ui/shared/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/shared/ui/shared/dialog";

// Custom Components
import ProtocolRules from '../../../components/ProtocolRules.jsx';

const WorkoutDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [activePhase, setActivePhase] = useState(0); 
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);

  const workout = workouts.find(w => w.id === parseInt(id));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!workout) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black flex flex-col items-center justify-center px-4">
        <h1 className="text-3xl md:text-5xl font-black italic mb-4 text-[#D4F458] tracking-tighter uppercase">
          ERROR_404: PROTOCOL_OFFLINE
        </h1>
        <Button 
          variant="ghost" 
          onClick={() => navigate('/workouts')} 
          className="uppercase text-xs font-black tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
        >
          <ArrowLeft size={16} className="mr-2" /> Back to Terminal
        </Button>
      </div>
    );
  }

  const { title, image, meta, description, schedule } = workout;

  const handleConfirmJoin = () => {
    setIsJoinModalOpen(false);
    alert(`Protocol "${title}" synchronization complete. Deployment started.`);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black text-zinc-900 dark:text-white transition-colors duration-300">
      
      {/* --- 1. HERO SECTION --- */}
      <div className="relative h-[85vh] w-full overflow-hidden">
        <div className="absolute inset-0">
          <img src={image} alt={title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-white/30 dark:bg-black/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-50 via-gray-50/20 dark:from-black dark:via-black/90 to-transparent" />
        </div>

        <div className="absolute inset-0 container mx-auto px-4 flex flex-col justify-end pb-20 z-10">
          <Link to="/workouts" className="inline-flex items-center text-zinc-800 dark:text-zinc-400 hover:text-[#D4F458] mb-8 transition-all w-fit group font-mono text-[10px] tracking-[0.3em] uppercase font-black">
            <ArrowLeft size={16} className="mr-2 group-hover:-translate-x-1 transition-transform" /> OPERATIONAL / PROTOCOLS
          </Link>

          <div className="max-w-6xl animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <div className="flex items-center gap-3 mb-4">
              <Badge className="bg-[#D4F458] text-black px-4 py-1 text-[11px] font-black uppercase tracking-[0.2em] border-none rounded-none italic">
                {meta.goal}
              </Badge>
              <Badge variant="outline" className="border-zinc-400 dark:border-zinc-800 bg-white/20 backdrop-blur-md text-zinc-900 dark:text-zinc-300 px-4 py-1 text-[11px] font-black uppercase tracking-[0.2em] rounded-none">
                LVL: {meta.level}
              </Badge>
            </div>

            {/* Title size optimized to prevent stat bar overflow */}
            <h1 className="text-5xl md:text-7xl lg:text-[8.5rem] font-black italic mb-10 leading-[0.8] tracking-tighter uppercase text-zinc-900 dark:text-white drop-shadow-xl">
              {title}
            </h1>
            
            {/* Rapid Stats Bar - Layout Fixed */}
            <div className={cx(
                "flex flex-wrap md:inline-flex items-center gap-2 p-2 border rounded-none",
                "bg-white/90 border-gray-200 shadow-xl shadow-gray-300/20",
                "dark:bg-zinc-900/80 dark:border-white/5 dark:backdrop-blur-xl"
            )}>
              <div className="flex items-center gap-4 px-6 md:px-10 py-3 border-r border-zinc-200 dark:border-white/10 last:border-none">
                <Clock className="text-[#D4F458]" size={28} />
                <div>
                  <p className="text-zinc-400 dark:text-zinc-500 text-[9px] font-black uppercase tracking-widest">Frequency</p>
                  <p className="text-sm md:text-base font-black text-zinc-900 dark:text-zinc-100">{meta.days} Days / Week</p>
                </div>
              </div>
              <div className="flex items-center gap-4 px-6 md:px-10 py-3 border-r border-zinc-200 dark:border-white/10 last:border-none">
                <Dumbbell className="text-[#D4F458]" size={28} />
                <div>
                  <p className="text-zinc-400 dark:text-zinc-500 text-[9px] font-black uppercase tracking-widest">Equipment</p>
                  <p className="text-sm md:text-base font-black text-zinc-900 dark:text-zinc-100">{meta.equipment}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 -mt-10 relative z-20 grid lg:grid-cols-3 gap-12 lg:gap-24">
        
        {/* --- 2. MAIN CONTENT --- */}
        <div className="lg:col-span-2 space-y-24">
          <section>
            <h3 className="text-2xl font-black italic mb-8 flex items-center gap-4 tracking-tighter uppercase text-zinc-900 dark:text-white">
              <span className="h-6 w-1.5 bg-[#D4F458] inline-block"></span>
              Mission_Objective
            </h3>
            <div 
              className={cx(
                  "prose prose-zinc dark:prose-invert max-w-none leading-relaxed font-medium border-l-[6px] pl-10 text-xl italic",
                  "text-zinc-600 dark:text-zinc-400 border-[#D4F458]/40 dark:border-zinc-800"
              )}
              dangerouslySetInnerHTML={{ __html: description }} 
            />
          </section>

          <section>
            <h3 className="text-2xl font-black italic mb-10 flex items-center gap-4 tracking-tighter uppercase text-zinc-900 dark:text-white">
              <span className="h-6 w-1.5 bg-[#D4F458] inline-block"></span>
              Protocol_Steps
            </h3>
            <div className="space-y-4">
              {schedule.map((phase, index) => {
                const isSelected = activePhase === index;
                return (
                  <div key={index} className={cx(
                      "border transition-all duration-500 rounded-none overflow-hidden",
                      isSelected 
                        ? "bg-white dark:bg-zinc-900 border-[#D4F458] shadow-2xl" 
                        : "bg-white/60 dark:bg-transparent border-zinc-200 dark:border-zinc-800 hover:border-[#D4F458]/50"
                    )}>
                    <button onClick={() => setActivePhase(isSelected ? null : index)} className="w-full flex items-center justify-between p-10">
                      <div className="flex items-center gap-10">
                        <span className={cx("text-4xl font-black italic transition-colors", isSelected ? "text-[#D4F458]" : "text-zinc-200 dark:text-zinc-800")}>0{index + 1}</span>
                        <div className="text-left">
                          <h4 className={cx("text-xl font-black uppercase tracking-widest transition-colors", isSelected ? "text-zinc-900 dark:text-white" : "text-zinc-500")}>{phase.phaseName}</h4>
                          <div className="flex items-center gap-6 mt-2">
                            <span className="text-[11px] font-black font-mono text-[#D4F458] uppercase tracking-[0.2em]">{phase.duration}</span>
                            <span className="text-[11px] text-zinc-400 font-mono font-bold uppercase tracking-[0.2em]">{phase.exercises.length} Units</span>
                          </div>
                        </div>
                      </div>
                      <div className={cx("h-10 w-10 rounded-none flex items-center justify-center border transition-all", isSelected ? "bg-[#D4F458] text-black border-transparent" : "border-zinc-200 dark:border-zinc-800 text-zinc-400")}>
                        {isSelected ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </button>

                    {isSelected && (
                      <div className="border-t border-zinc-100 dark:border-zinc-800 p-8 space-y-4 bg-gray-50/50 dark:bg-black/40">
                        {phase.exercises.map((ex) => (
                          <div key={ex.id} className="flex flex-col md:flex-row gap-8 p-6 rounded-none border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 hover:bg-white dark:hover:bg-zinc-900/50 transition-all group">
                            <div className="w-24 h-24 rounded-none bg-zinc-200 dark:bg-zinc-950 overflow-hidden shrink-0 border-2 border-white dark:border-zinc-800 shadow-lg">
                              <img src={ex.image} alt={ex.name} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700" />
                            </div>
                            <div className="flex-grow flex flex-col justify-center min-w-0">
                              <h5 className="font-black text-base text-zinc-900 dark:text-white truncate tracking-tight uppercase italic">{ex.name}</h5>
                              {ex.note && <p className="text-xs text-zinc-500 mt-2 font-medium italic">{ex.note}</p>}
                            </div>
                            <div className="shrink-0 flex items-center gap-12 border-t md:border-t-0 md:border-l border-zinc-200 dark:border-zinc-800 pt-6 md:pt-0 md:pl-12">
                              <div className="text-center">
                                <span className="block text-[10px] text-zinc-400 uppercase font-black tracking-widest mb-1">Sets</span>
                                <span className="block text-2xl font-mono font-black text-zinc-400">{ex.sets}</span>
                              </div>
                              <div className="text-center">
                                <span className="block text-[10px] text-zinc-400 uppercase font-black tracking-widest mb-1">Reps</span>
                                <span className="block text-2xl font-mono font-black text-[#D4F458]">{ex.reps}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* --- 3. SIDEBAR --- */}
        <div className="lg:col-span-1">
          <div className="sticky top-32 space-y-8">
            <div className="rounded-none p-10 relative overflow-hidden group border bg-zinc-950 border-zinc-800 shadow-2xl">
              <div className="absolute top-0 right-0 w-40 h-40 bg-[#D4F458]/10 blur-[80px] pointer-events-none transition-all group-hover:bg-[#D4F458]/20" />
              <h4 className="text-2xl font-black italic text-white mb-4 uppercase tracking-tighter flex items-center gap-2">
                <Zap size={22} className="text-[#D4F458]" /> Initialize_Protocol
              </h4>
              <p className="text-zinc-500 text-xs mb-10 leading-relaxed font-bold uppercase tracking-widest">Sync protocol data with your training terminal log.</p>
              <Button onClick={() => setIsJoinModalOpen(true)} className="w-full h-16 font-black uppercase tracking-[0.3em] transition-all duration-500 rounded-none text-sm bg-[#D4F458] text-black hover:bg-white">
                Initiate Program
              </Button>
              <div className="mt-8 flex items-center justify-center gap-4 text-[10px] font-black text-zinc-700 tracking-[0.3em]">
                <Activity className="text-[#D4F458] animate-pulse" size={16} /> CORE_SYNC_READY
              </div>
            </div>

            <div className="rounded-none p-10 border transition-all bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800">
              <h5 className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.4em] mb-10 flex items-center gap-2"><Target size={14} /> Metadata_Specs</h5>
              <div className="space-y-8 text-xs uppercase tracking-widest font-black italic">
                <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-5">
                  <span className="text-zinc-400">Intensity</span>
                  <span className="text-zinc-900 dark:text-zinc-300 flex items-center gap-2"><Flame size={16} className="text-orange-500" /> High</span>
                </div>
                <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-5">
                  <span className="text-zinc-400">Target</span>
                  <span className="text-zinc-900 dark:text-zinc-300">{meta.muscle || "Full_Body"}</span>
                </div>
                <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-5">
                  <span className="text-zinc-400">Level</span>
                  <span className="text-zinc-900 dark:text-zinc-300">{meta.level}</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-zinc-400">Rating</span>
                  <span className="text-[#D4F458] font-mono">SYS_VERIFIED // {meta.rating}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="mt-32"><ProtocolRules /></div>

      <Dialog open={isJoinModalOpen} onOpenChange={setIsJoinModalOpen}>
        <DialogContent className="bg-white dark:bg-zinc-950 border-none max-w-xl rounded-none p-0 overflow-hidden shadow-2xl">
          <DialogHeader className="p-10 border-b dark:border-white/5 bg-gray-50 dark:bg-zinc-900/50 text-left">
            <DialogTitle className="text-3xl font-black italic text-zinc-900 dark:text-white uppercase tracking-tighter flex items-center gap-4">
              <ShieldCheck className="text-[#D4F458]" size={36} /> Confirm Sync
            </DialogTitle>
          </DialogHeader>
          <div className="p-10">
            <div className="space-y-10">
              <DialogDescription className="text-zinc-600 dark:text-zinc-400 text-lg leading-relaxed font-bold italic">
                Initiate the <span className="text-zinc-900 dark:text-white underline decoration-[#D4F458] decoration-[3px] underline-offset-8 uppercase">{title}</span> protocol deployment?
              </DialogDescription>
              <div className="bg-zinc-100 dark:bg-white/5 p-8 rounded-none border-l-[6px] border-[#D4F458]">
                <ul className="text-xs text-zinc-500 space-y-4 font-mono uppercase font-black italic">
                  <li className="flex justify-between"><span>Gear:</span> <span>{meta.equipment}</span></li>
                  <li className="flex justify-between"><span>Exp:</span> <span>{meta.level}</span></li>
                  <li className="flex justify-between"><span>Load:</span> <span>{meta.days} Days / Wk</span></li>
                </ul>
              </div>
              <DialogFooter className="flex flex-col sm:flex-row gap-6">
                <DialogClose asChild><Button variant="ghost" className="flex-1 h-16 font-black uppercase tracking-[0.2em] text-zinc-400 rounded-none">Abort</Button></DialogClose>
                <Button onClick={handleConfirmJoin} className="flex-1 h-16 font-black uppercase tracking-[0.2em] bg-[#D4F458] text-black hover:scale-[1.05] transition-all rounded-none">Confirm</Button>
              </DialogFooter>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkoutDetail;