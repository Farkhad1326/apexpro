import React from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose 
} from "@/shared/ui/shared/dialog";
// ✅ BADGE KOMPONENTİNİ BURADA İMPORT ETDİK
import { Badge } from "@/shared/ui/shared/badge"; 
import { 
  Info, ListChecks, Lightbulb, Target, 
  Activity, X, ChevronRight, ShieldCheck 
} from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const ExerciseModal = ({ exercise, isOpen, onClose }) => {
  const { t } = useTranslation();
  if (!exercise) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl bg-white dark:bg-zinc-950 border-none p-0 overflow-hidden rounded-none shadow-2xl focus:outline-none">
        
        {/* --- NIKE STYLE CUSTOM CLOSE BUTTON --- */}
        <div className="absolute right-6 top-6 z-50">
          <button 
            onClick={onClose}
            className="group flex items-center justify-center h-12 w-12 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500 hover:bg-zinc-900 hover:text-white dark:hover:bg-accent dark:hover:text-black transition-all duration-300 cursor-pointer"
          >
            <X size={20} strokeWidth={3} className="group-hover:rotate-90 transition-transform" />
          </button>
        </div>

        <div className="grid md:grid-cols-12 h-full max-h-[90vh] overflow-y-auto no-scrollbar">
          
          {/* --- LEFT SIDE: TACTICAL VISUALS --- */}
          <div className="md:col-span-5 bg-zinc-50 dark:bg-black p-8 md:p-12 border-r border-zinc-100 dark:border-zinc-900 flex flex-col justify-between">
            <div>
              <div className="font-mono text-[10px] text-emerald-600 dark:text-accent font-black tracking-[0.3em] mb-8 uppercase">
                // {t("exercises.modal.visual_link")}
              </div>
              
              <div className="relative aspect-square w-full overflow-hidden border-4 border-white dark:border-zinc-900 shadow-2xl mb-12 group">
                <img 
                  src={exercise.image} 
                  alt={exercise.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 grayscale group-hover:grayscale-0" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              
              <div className="grid grid-cols-1 gap-8">
                <div className="flex items-center gap-5">
                  <div className="h-12 w-12 bg-white dark:bg-zinc-900 flex items-center justify-center text-emerald-600 dark:text-accent shadow-lg border border-zinc-100 dark:border-zinc-800">
                    <Target size={22} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{t("exercises.modal.primary_target")}</p>
                    <p className="text-lg font-black text-zinc-900 dark:text-zinc-100 uppercase italic tracking-tighter leading-none mt-1">
                      {t(`builder.exercise.targets.${exercise.target?.toLowerCase().replace(/\s+/g, '_')}`, exercise.target)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-5">
                  <div className="h-12 w-12 bg-white dark:bg-zinc-900 flex items-center justify-center text-emerald-600 dark:text-accent shadow-lg shrink-0 border border-zinc-100 dark:border-zinc-800">
                    <Activity size={22} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{t("exercises.modal.synergists")}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {exercise.secondaryMuscles?.map(m => (
                        <span key={m} className="text-[9px] border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-zinc-500 font-black uppercase italic tracking-tighter">
                          {t(`builder.exercise.targets.${m.toLowerCase().replace(/\s+/g, '_')}`, m)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-zinc-200 dark:border-zinc-900 flex items-center justify-between">
               <span className="font-mono text-[9px] text-zinc-400 uppercase tracking-widest italic">{t("exercises.modal.status_ready")}</span>
               <ShieldCheck size={16} className="text-emerald-600 dark:text-accent opacity-50" />
            </div>
          </div>

          {/* --- RIGHT SIDE: OPERATIONAL DATA --- */}
          <div className="md:col-span-7 p-8 md:p-16 bg-white dark:bg-zinc-950">
            <div className="mb-12">
              {/* ✅ ARTIQ BURADA XƏTA VERMƏYƏCƏK */}
              <Badge className="bg-emerald-600 dark:bg-accent text-white dark:text-black px-4 py-1 text-[10px] font-black uppercase tracking-[0.2em] mb-6 inline-block italic rounded-none border-none">
                {exercise.difficulty} {t("exercises.modal.level")}
              </Badge>
              <h2 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-[0.85]">
                {exercise.name}
              </h2>
            </div>

            <div className="space-y-16">
              {/* Instructions Section */}
              <div>
                <h5 className="flex items-center gap-3 text-sm font-black uppercase tracking-[0.2em] text-zinc-900 dark:text-white mb-8">
                  <ListChecks size={20} className="text-emerald-600 dark:text-accent" /> {t("exercises.modal.steps_title")}
                </h5>
                <div className="space-y-8">
                  {exercise.instructions?.map((step, idx) => (
                    <div key={idx} className="flex gap-8 group">
                      <div className="flex flex-col items-center">
                        <span className="font-black italic text-xl text-zinc-200 dark:text-zinc-800 group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors duration-300">
                          {(idx + 1).toString().padStart(2, '0')}
                        </span>
                        <div className="w-[2px] h-full bg-zinc-50 dark:bg-zinc-900 mt-2" />
                      </div>
                      <p className="text-sm md:text-base font-bold text-zinc-500 dark:text-zinc-400 leading-relaxed uppercase tracking-tight pb-4 transition-colors group-hover:text-zinc-900 dark:group-hover:text-zinc-200">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tactical Tips */}
              <div className="relative p-10 bg-zinc-50 dark:bg-white/[0.02] border-l-8 border-emerald-600 dark:border-accent overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 blur-3xl pointer-events-none" />
                <h5 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-emerald-600 dark:text-accent mb-6">
                  <Lightbulb size={16} /> {t("exercises.modal.tips_title")}
                </h5>
                <ul className="space-y-4">
                  {exercise.tips?.map((tip, idx) => (
                    <li key={idx} className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 font-black italic leading-relaxed uppercase flex items-start gap-4">
                      <ChevronRight size={16} className="mt-0.5 shrink-0 text-emerald-600 dark:text-accent opacity-50" />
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