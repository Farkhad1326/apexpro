import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { workouts } from '@/shared/data/workouts/workouts.js';
import {
  ArrowLeft, Clock, Dumbbell, ShieldCheck,
  ChevronDown, ChevronUp, Flame, CheckCircle2,
  Target, Zap, Activity, Info
} from 'lucide-react';

import { cx } from "@/shared/lib/helpers";
import { sanitizeHtml } from "@/shared/lib/sanitizeHtml";

// Shadcn UI
import { Button } from "@/shared/ui/shadcn/button";
import { Badge } from "@/shared/ui/shadcn/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/shared/ui/shadcn/dialog";

// Custom Components
import ProtocolRules from '@/client/components/ProtocolRules.jsx';

const WorkoutDetail = () => {
  const { t } = useTranslation();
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
      <div className="min-h-screen bg-white dark:bg-black flex flex-col items-center justify-center px-4">
        <h1 className="text-3xl md:text-5xl font-black italic mb-4 text-zinc-900 dark:text-accent tracking-tighter uppercase">
          {t("workouts.detail.error_404")}
        </h1>
        <Button
          variant="ghost"
          onClick={() => navigate('/workouts')}
          className="uppercase text-xs font-black tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
        >
          <ArrowLeft size={16} className="mr-2" /> {t("workouts.detail.back_to_terminal")}
        </Button>
      </div>
    );
  }

  const { title, image, meta, description, schedule } = workout;
  const levelKey = meta.level?.trim().toLowerCase() || 'beginner';
  const rawGoalKey = meta.goal?.trim().toLowerCase().replace(/\s+/g, '_') || '';
  const goalKey = rawGoalKey === 'muscle_gain' ? 'building_muscle' : rawGoalKey;
  const rawEquipmentKey = meta.equipment?.trim().toLowerCase().replace(/\s+/g, '_') || '';
  const equipmentKey =
    rawEquipmentKey === 'bodyweight_only'
      ? 'bodyweight'
      : rawEquipmentKey === 'none'
      ? 'no_equipment'
      : rawEquipmentKey === 'dumbbell'
      ? 'dumbbells'
      : rawEquipmentKey;

  const handleConfirmJoin = () => {
    setIsJoinModalOpen(false);
    // Real mühitdə burada RoutineContext-ə əlavə ediləcək
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black text-zinc-900 dark:text-white transition-colors duration-300">

      {/* ================= 1. NIKE STYLE HERO ================= */}
      <section className="relative h-[70vh] md:h-[85vh] w-full overflow-hidden flex flex-col justify-end">
        <div className="absolute inset-0 z-0">
          <img src={image} alt={title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent dark:from-black dark:via-black/60 dark:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-transparent to-transparent dark:from-black/80 dark:via-transparent dark:to-transparent" />
        </div>

        <div className="container mx-auto px-4 relative z-10 pb-12">
          <Link to="/workouts" className="inline-flex items-center text-zinc-900 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-accent mb-8 transition-all w-fit group font-black text-[10px] tracking-[0.3em] uppercase">
            <ArrowLeft size={16} className="mr-2 group-hover:-translate-x-2 transition-transform" />
            {t("workouts.detail.breadcrumb")}
          </Link>

          <div className="max-w-5xl">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <Badge className="bg-zinc-900 text-white dark:bg-accent dark:text-black px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] italic rounded-none">
                {t(`workouts.card.goals.${goalKey}`, meta.goal)}
              </Badge>
              <div className="h-6 w-[1px] bg-zinc-300 dark:bg-zinc-800" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">
                LEVEL: <span className="text-zinc-900 dark:text-white">{t(`workouts.card.levels.${levelKey}`, meta.level)}</span>
              </span>
            </div>

            <h1 className="text-5xl md:text-8xl lg:text-9xl font-black italic mb-10 leading-[0.85] tracking-tighter uppercase text-zinc-900 dark:text-white animate-in fade-in slide-in-from-bottom-6 duration-1000">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-1 border-t-4 border-zinc-900 dark:border-accent pt-6">
              <div className="flex items-center gap-4 pr-12 py-2">
                <Clock className="text-emerald-600 dark:text-accent" size={24} />
                <div className="flex flex-col">
                  <span className="text-zinc-400 text-[9px] font-black uppercase tracking-widest">{t("workouts.card.frequency")}</span>
                  <span className="text-lg font-black italic uppercase">{meta.days} {t("workouts.card.days_week")}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 pr-12 py-2">
                <Dumbbell className="text-emerald-600 dark:text-accent" size={24} />
                <div className="flex flex-col">
                  <span className="text-zinc-400 text-[9px] font-black uppercase tracking-widest">{t("workouts.card.gear")}</span>
                  <span className="text-lg font-black italic uppercase">{t(`workouts.card.equipment.${equipmentKey}`, meta.equipment)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. CONTENT GRID ================= */}
      <div className="container mx-auto px-4 py-24 relative z-20 grid lg:grid-cols-12 gap-16">

        {/* LEFT: MAIN INFO */}
        <div className="lg:col-span-8 space-y-24">
          <section>
            <div className="flex items-center gap-3 mb-8">
              <div className="h-6 w-1 bg-emerald-600 dark:bg-accent" />
              <h3 className="text-xl font-black italic tracking-tight uppercase">
                {t("workouts.detail.mission_title")}
              </h3>
            </div>
            <div
              className="text-xl md:text-2xl font-bold italic leading-snug uppercase tracking-tight text-zinc-500 dark:text-zinc-400 border-l-4 border-zinc-100 dark:border-zinc-900 pl-8 max-w-3xl"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(description) }}
            />
          </section>

          {/* ================= PROTOCOL STEPS (ACCORDION) ================= */}
          <section>
            <div className="flex items-center gap-3 mb-10">
              <div className="h-6 w-1 bg-emerald-600 dark:bg-accent" />
              <h3 className="text-xl font-black italic tracking-tight uppercase">
                {t("workouts.detail.steps_title")}
              </h3>
            </div>

            <div className="space-y-6">
              {schedule.map((phase, index) => {
                const isSelected = activePhase === index;
                return (
                  <div key={index} className={cx(
                    "transition-all duration-500 rounded-[1.5rem] border overflow-hidden",
                    // Ağ Fondakı "Xüsusi UI": İncə sərhəd + Zərif kölgə
                    "bg-white border-gray-100 shadow-[0_4px_24px_rgba(0,0,0,0.03)] hover:border-gray-200",
                    "dark:bg-zinc-950 dark:border-zinc-900 dark:shadow-none dark:hover:border-zinc-800",
                    isSelected && "border-zinc-900 dark:border-accent shadow-xl scale-[1.01]"
                  )}>

                    <button
                      onClick={() => setActivePhase(isSelected ? null : index)}
                      className={cx(
                        "w-full flex items-center justify-between py-8 px-6 md:px-8 cursor-pointer transition-colors",
                        isSelected ? "bg-zinc-50 dark:bg-zinc-900/40" : "bg-transparent"
                      )}
                    >
                      <div className="flex items-center gap-6 md:gap-8">
                        <div className="flex flex-col items-center">
                          <span className={cx(
                            "text-3xl md:text-4xl font-black italic leading-none transition-all duration-500",
                            isSelected ? "text-emerald-600 dark:text-accent scale-110" : "text-gray-200 dark:text-zinc-800"
                          )}>
                            {(index + 1).toString().padStart(2, '0')}
                          </span>
                          <div className={cx(
                            "w-1 h-3 mt-2 transition-all duration-500",
                            isSelected ? "bg-emerald-600 dark:bg-accent" : "bg-transparent"
                          )} />
                        </div>

                        <div className="text-left">
                          <h4 className={cx(
                            "text-lg md:text-xl font-black uppercase tracking-tighter italic transition-colors line-clamp-1",
                            isSelected ? "text-zinc-900 dark:text-white" : "text-gray-400 dark:text-zinc-600"
                          )}>
                            {phase.phaseName}
                          </h4>
                          <div className="flex items-center gap-4 mt-1.5">
                            <Badge variant="outline" className="border-gray-200 dark:border-zinc-800 text-[9px] font-black tracking-widest px-2 py-0">
                              {phase.duration}
                            </Badge>
                            <span className="text-[10px] text-gray-400 dark:text-zinc-500 font-black uppercase tracking-[0.2em]">
                              {phase.exercises.length} UNITS
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className={cx(
                        "h-10 w-10 md:h-12 md:w-12 rounded-full flex items-center justify-center transition-all duration-500 border shrink-0",
                        isSelected
                          ? "bg-zinc-900 text-white border-zinc-900 dark:bg-accent dark:text-black dark:border-accent rotate-180"
                          : "bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 text-gray-400"
                      )}>
                        <ChevronDown size={20} strokeWidth={3} />
                      </div>
                    </button>

                    {/* XÜSUSİ UI HİSSƏSİ: EXERCISE CARDS */}
                    {isSelected && (
                      <div className="p-4 md:p-6 space-y-3 animate-in fade-in slide-in-from-top-4 duration-500 bg-zinc-50 dark:bg-zinc-950/50">
                        {phase.exercises.map((ex) => (
                          <div key={ex.id} className={cx(
                            "relative group flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-5",
                            "rounded-2xl transition-all duration-300 overflow-hidden",
                            // Ağ rejim qüsursuz kölgə və kənar
                            "bg-white border border-gray-100/80 shadow-sm hover:shadow-md hover:border-gray-200",
                            // Qara rejim kəskin kontrast
                            "dark:bg-zinc-900/60 dark:border-zinc-800 dark:shadow-none dark:hover:bg-zinc-900/90",
                            // Nike hover indicator
                            "before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-emerald-500 dark:before:bg-accent before:scale-y-0 group-hover:before:scale-y-100 before:transition-transform before:origin-bottom"
                          )}>
                            
                            {/* Left Side: Image + Title */}
                            <div className="flex items-center gap-5 flex-1 min-w-0">
                              <div className="w-20 h-20 md:w-24 md:h-24 rounded-xl overflow-hidden shrink-0 bg-zinc-100 dark:bg-zinc-950">
                                <img 
                                  src={ex.image} 
                                  alt={ex.name} 
                                  className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal grayscale group-hover:grayscale-0 transition-all duration-500" 
                                />
                              </div>
                              <div className="flex flex-col min-w-0 pr-2 md:pr-4">
                                <h5 className="font-black text-base md:text-lg uppercase italic text-zinc-900 dark:text-white tracking-tight line-clamp-2 leading-tight">
                                  {ex.name}
                                </h5>
                                {ex.note && (
                                  <div className="flex items-start gap-1.5 mt-2">
                                    <Info size={14} className="text-emerald-500 dark:text-accent shrink-0 mt-0.5" />
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-500 font-bold uppercase tracking-widest italic line-clamp-2">
                                      {ex.note}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Right Side: Sets/Reps perfectly aligned with angled separator */}
                            <div className="flex items-center justify-end gap-6 md:gap-10 shrink-0 mt-4 md:mt-0 w-full md:w-auto">
                              <div className="text-center md:text-right min-w-[50px]">
                                <span className="block text-[9px] text-gray-400 dark:text-zinc-500 uppercase font-black tracking-widest mb-1">SETS</span>
                                <span className="block text-2xl md:text-3xl font-black italic text-zinc-900 dark:text-white leading-none">{ex.sets}</span>
                              </div>
                              
                              {/* Athletic Angled Separator */}
                              <div className="h-8 w-[2px] bg-gray-200 dark:bg-zinc-800 rotate-12"></div>
                              
                              <div className="text-center md:text-left min-w-[70px]">
                                <span className="block text-[9px] text-gray-400 dark:text-zinc-500 uppercase font-black tracking-widest mb-1">REPS</span>
                                <span className="block text-2xl md:text-3xl font-black italic text-emerald-600 dark:text-accent leading-none">{ex.reps}</span>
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

        {/* RIGHT: ACTION SIDEBAR */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-36 space-y-6">
            <div className="p-8 bg-zinc-900 dark:bg-accent rounded-[2rem] shadow-2xl relative overflow-hidden group">
              <Activity size={180} className="absolute -right-10 -bottom-10 text-white/5 dark:text-black/5 rotate-12 group-hover:rotate-0 transition-transform duration-1000" />

              <div className="relative z-10">
                <h4 className="text-2xl font-black italic text-white dark:text-black mb-4 uppercase tracking-tighter">
                  {t("workouts.detail.sidebar_title")}
                </h4>
                <p className="text-white/60 dark:text-black/60 text-xs font-bold mb-10 leading-relaxed uppercase tracking-widest">
                  {t("workouts.detail.sidebar_desc")}
                </p>
                <Button
                  onClick={() => setIsJoinModalOpen(true)}
                  className="w-full h-14 bg-white dark:bg-black text-black dark:text-white font-black uppercase tracking-[0.2em] italic hover:scale-105 transition-transform rounded-xl text-xs"
                >
                  {t("workouts.detail.initiate_btn")}
                </Button>
              </div>
            </div>

            <div className="p-8 border-2 border-gray-100 dark:border-zinc-900 rounded-[2rem] bg-white dark:bg-zinc-950">
              <h5 className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.3em] mb-8 flex items-center gap-2">
                <Info size={14} /> {t("workouts.detail.specs_title")}
              </h5>
              <div className="space-y-6">
                {[
                  { label: t("workouts.detail.intensity"), val: "HIGH", icon: <Flame size={14} className="text-orange-500" /> },
                  { label: t("workouts.detail.target_muscle"), val: meta.muscle || "FULL BODY" },
                  { label: t("workouts.detail.level_label"), val: t(`workouts.card.levels.${levelKey}`, meta.level) },
                  { label: t("workouts.detail.rating_label"), val: `${meta.rating} / 5.0`, color: "text-emerald-600 dark:text-accent" }
                ].map((spec, i) => (
                  <div key={i} className="flex justify-between items-end border-b border-gray-50 dark:border-zinc-900 pb-4">
                    <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{spec.label}</span>
                    <div className={cx("text-xs font-black italic uppercase flex items-center gap-2", spec.color)}>
                      {spec.icon} {spec.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ProtocolRules />

      <Dialog open={isJoinModalOpen} onOpenChange={setIsJoinModalOpen}>
        <DialogContent className="bg-white dark:bg-black border-4 border-zinc-900 dark:border-accent max-w-lg rounded-none p-0 overflow-hidden shadow-2xl">
          <div className="p-10 space-y-8">
            <div className="flex items-center gap-4">
              <ShieldCheck size={40} className="text-emerald-600 dark:text-accent" />
              <h2 className="text-3xl font-black italic uppercase tracking-tighter">
                {t("workouts.detail.modal_title")}
              </h2>
            </div>
            <p className="text-lg font-bold italic text-zinc-500 uppercase tracking-tight">
              {t("workouts.detail.modal_desc", { title })}
            </p>
            <DialogFooter className="flex gap-4 sm:flex-row">
              <DialogClose asChild>
                <Button variant="outline" className="flex-1 h-14 font-black uppercase tracking-widest border-2 rounded-xl">
                  {t("workouts.detail.modal_abort")}
                </Button>
              </DialogClose>
              <Button onClick={handleConfirmJoin} className="flex-1 h-14 bg-zinc-900 dark:bg-accent text-white dark:text-black font-black uppercase tracking-widest hover:scale-105 transition-transform rounded-xl">
                {t("workouts.detail.modal_confirm")}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkoutDetail;