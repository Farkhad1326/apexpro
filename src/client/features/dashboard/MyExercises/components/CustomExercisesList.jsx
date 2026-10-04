// src/pages/dashboard/MyExercises/components/CustomExercisesList.jsx
import React from 'react';
import { Dumbbell, Trash2, Tag, Activity } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u
import { useExercise } from "@/app/providers/ExerciseContext"; // Path-ə diqqət et

const CustomExercisesList = () => {
    const { t } = useTranslation();
    const { customExercises, deleteCustomExercise } = useExercise();

    if (customExercises.length === 0) {
        return (
            <div className="text-center py-20 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-200 dark:border-white/5 border-dashed transition-colors">
                <Dumbbell className="mx-auto text-zinc-400 dark:text-zinc-700 mb-4" size={48} />
                <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
                    {t("dashboard.exercises.no_custom_exercises")}
                </h3>
                <p className="text-zinc-500">
                    {t("dashboard.exercises.no_custom_desc")}
                </p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4">
            {customExercises.map((ex) => (
                <div key={ex.id} className="bg-white dark:bg-[#121212] border border-zinc-200 dark:border-white/5 rounded-xl p-5 hover:border-lime-500/50 dark:hover:border-lime-400/30 transition-all group relative shadow-sm dark:shadow-none">
                    
                    {/* Delete Button */}
                    <button
                        onClick={() => {
                            if (window.confirm(t("dashboard.exercises.confirm_delete_ex"))) deleteCustomExercise(ex.id)
                        }}
                        className="absolute top-4 right-4 text-zinc-400 hover:text-red-600 dark:text-zinc-600 dark:hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    >
                        <Trash2 size={18} />
                    </button>

                    <div className="flex items-start gap-4 mb-4">
                        <div className="w-12 h-12 bg-lime-50 dark:bg-lime-400/10 rounded-lg flex items-center justify-center text-lime-600 dark:text-lime-400 transition-colors">
                            <Dumbbell size={24} />
                        </div>
                        <div>
                            <h3 className="font-bold text-zinc-900 dark:text-white text-lg transition-colors">{ex.name}</h3>
                            <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-600 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded transition-colors">
                                {t("dashboard.exercises.custom_badge")}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm border-b border-zinc-100 dark:border-white/5 pb-2 transition-colors">
                            <span className="text-zinc-500 flex items-center gap-2"><Activity size={14} /> {t("dashboard.exercises.main_muscle")}</span>
                            <span className="text-zinc-900 dark:text-zinc-200 font-medium transition-colors">{ex.bodyPart || t("dashboard.exercises.general")}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm border-b border-zinc-100 dark:border-white/5 pb-2 transition-colors">
                            <span className="text-zinc-500 flex items-center gap-2"><Tag size={14} /> {t("dashboard.exercises.equipment_label")}</span>
                            <span className="text-zinc-900 dark:text-zinc-200 font-medium transition-colors">{ex.equipment || t("dashboard.exercises.none")}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default CustomExercisesList;