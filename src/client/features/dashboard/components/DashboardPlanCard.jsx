import React, { useState } from 'react';
import { ChevronDown, Calendar, Dumbbell, Trash2, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u
import { useRoutine } from "@/client/context/RoutineContext"; 
import { cx } from "@/client/features/store/lib/helpers"; // ClassName birləşdirici (varsa)

const DashboardPlanCard = ({ routine, isCustom }) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const { deleteRoutine } = useRoutine();

    const schedule = routine.schedule || [];

    const toggleOpen = () => setIsOpen(!isOpen);

    const handleDelete = (e) => {
        e.stopPropagation();
        if (window.confirm(t("dashboard.plans.confirm_delete"))) {
            deleteRoutine(routine.id);
        }
    };

    return (
        <div className="w-full bg-white dark:bg-[#121212] border border-zinc-200 dark:border-white/5 rounded-2xl overflow-hidden mb-4 transition-all duration-300 hover:border-zinc-300 dark:hover:border-white/10 shadow-sm">
            
            {/* --- HEADER --- */}
            <div 
                onClick={toggleOpen}
                className="flex items-center p-4 cursor-pointer group relative overflow-hidden"
            >
                {/* Accent/Indicator Line */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${isCustom ? 'bg-accent' : 'bg-blue-500'}`} />

                <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 mr-4 border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-zinc-900">
                    <img 
                        src={routine.image || routine.thumbnail} 
                        alt={routine.title || "Plan Image"} 
                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                    />
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        {isCustom && (
                            <span className="text-[10px] font-bold uppercase tracking-widest bg-accent/10 dark:bg-accent/20 text-accent-foreground dark:text-accent px-2 py-0.5 rounded">
                                {t("dashboard.plans.custom")}
                            </span>
                        )}
                        {!isCustom && (
                            <span className="text-[10px] font-bold uppercase tracking-widest bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded">
                                {t("dashboard.plans.library")}
                            </span>
                        )}
                        <h3 className="text-lg font-bold text-zinc-900 dark:text-white truncate">
                            {routine.title || t("dashboard.plans.untitled_plan")}
                        </h3>
                    </div>
                    
                    <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-500 font-mono tracking-widest uppercase">
                        <span className="flex items-center gap-1">
                            <Calendar size={12} /> {routine.meta?.days || schedule.length} {t("dashboard.plans.days")}
                        </span>
                        <span className="flex items-center gap-1">
                            <Dumbbell size={12} /> {routine.meta?.goal || t("dashboard.plans.general")}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-3 ml-4">
                    <button 
                        onClick={handleDelete}
                        className="p-2 text-zinc-400 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-500 transition-colors z-10 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full"
                        title={t("dashboard.plans.delete")}
                    >
                        <Trash2 size={18} />
                    </button>
                    <div className={`p-2 rounded-full transition-transform duration-300 ${isOpen ? 'rotate-180 bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white' : 'bg-zinc-50 dark:bg-white/5 text-zinc-500'}`}>
                        <ChevronDown size={20} />
                    </div>
                </div>
            </div>

            {/* --- BODY --- */}
            <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="p-4 pt-0 border-t border-zinc-200 dark:border-white/5 bg-zinc-50 dark:bg-[#0a0a0a]">
                    
                    {/* INFO BOX */}
                    <div className="flex gap-3 p-3 mb-6 bg-zinc-100 dark:bg-white/5 rounded-lg border border-zinc-200 dark:border-white/5 shadow-inner">
                        <Info className="text-zinc-500 dark:text-zinc-400 flex-shrink-0 mt-0.5" size={16} />
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-mono tracking-wide">
                            <strong className="text-zinc-900 dark:text-zinc-200 block mb-1 uppercase tracking-widest">
                                {t("dashboard.plans.instruction_title")}:
                            </strong>
                            {t("dashboard.plans.instruction_text")}
                        </p>
                    </div>

                    {/* SCHEDULE LIST */}
                    <div className="space-y-6">
                        {schedule.map((day, index) => (
                            <div key={day.id || index} className="relative pl-4 border-l border-zinc-300 dark:border-white/10">
                                
                                {/* Timeline Dot */}
                                <div className="absolute -left-[5px] top-0 w-2.5 h-2.5 rounded-full bg-zinc-400 dark:bg-zinc-700 ring-4 ring-zinc-50 dark:ring-[#0a0a0a]" />
                                
                                <h4 className="text-sm font-bold text-zinc-900 dark:text-white mb-3 uppercase tracking-wider font-mono">
                                    {day.name || `${t("dashboard.plans.day")} ${index + 1}`}
                                </h4>
                                
                                {day.exercises && day.exercises.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-2">
                                        {day.exercises.map((ex, i) => (
                                            <div key={i} className="flex items-center justify-between bg-white dark:bg-zinc-900/50 p-3 rounded-lg border border-zinc-200 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/10 transition-colors shadow-sm">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded bg-zinc-100 dark:bg-black flex items-center justify-center text-xs font-bold text-zinc-500 font-mono">
                                                        {i + 1}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-200">{ex.name}</p>
                                                        <p className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">
                                                            {ex.muscle || t("dashboard.plans.unknown_muscle")}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-right text-[10px] md:text-xs font-mono font-bold text-zinc-500 dark:text-zinc-400">
                                                    {ex.sets ? (
                                                        <span>{ex.sets.length} {t("dashboard.plans.sets")} × {ex.sets[0]?.reps || '10'} {t("dashboard.plans.reps")}</span>
                                                    ) : (
                                                        <span>3 {t("dashboard.plans.sets")} × 10 {t("dashboard.plans.reps")}</span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-zinc-500 dark:text-zinc-600 italic font-mono uppercase tracking-widest">
                                        {t("dashboard.plans.rest_day")}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default DashboardPlanCard;