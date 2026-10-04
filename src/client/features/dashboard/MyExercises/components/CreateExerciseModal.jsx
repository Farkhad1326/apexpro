import React, { useState } from 'react';
import { X, Save, Dumbbell } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u
import { useExercise } from "@/app/providers/ExerciseContext";
import MuscleMap from './MuscleMap'; 

const EQUIPMENTS = ["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Kettlebell", "Band"];

const CreateExerciseModal = ({ onClose }) => {
    const { t } = useTranslation();
    const { addCustomExercise } = useExercise();

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        bodyPart: '', 
        equipment: 'Barbell',
        type: 'reps'
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.name.trim()) return alert(t("dashboard.exercises.alert_name"));
        if (!formData.bodyPart) return alert(t("dashboard.exercises.alert_muscle"));

        addCustomExercise(formData);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
            {/* Modal Overlay - Hibrid */}
            <div className="absolute inset-0 bg-zinc-900/60 dark:bg-black/80 backdrop-blur-sm transition-colors" onClick={onClose}></div>

            {/* Modal Content - Enini artırdıq (max-w-2xl) ki, Map yerləşsin */}
            <div className="relative bg-white dark:bg-[#0f0f11] w-full max-w-2xl rounded-2xl border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 transition-colors">

                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-zinc-200 dark:border-white/5 bg-zinc-50 dark:bg-zinc-900/50">
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                        <Dumbbell className="text-lime-600 dark:text-lime-400" size={20} />
                        {t("dashboard.exercises.new_custom_exercise")}
                    </h2>
                    <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex flex-col md:flex-row">

                    {/* SOL TƏRƏF: Form Inputs */}
                    <div className="p-6 md:w-1/2 space-y-5 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-white/5">
                        <form id="exercise-form" onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                                    {t("dashboard.exercises.exercise_name")}
                                </label>
                                <input
                                    type="text"
                                    placeholder={t("dashboard.exercises.name_placeholder")}
                                    className="w-full bg-zinc-50 dark:bg-black border border-zinc-300 dark:border-white/10 rounded-xl px-4 py-3 text-zinc-900 dark:text-white focus:border-lime-500 dark:focus:border-lime-400 focus:outline-none transition-colors"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                                    {t("dashboard.exercises.equipment")}
                                </label>
                                <select
                                    className="w-full bg-zinc-50 dark:bg-black border border-zinc-300 dark:border-white/10 rounded-xl px-4 py-3 text-zinc-900 dark:text-white focus:border-lime-500 dark:focus:border-lime-400 focus:outline-none transition-colors appearance-none"
                                    value={formData.equipment}
                                    onChange={(e) => setFormData({ ...formData, equipment: e.target.value })}
                                >
                                    {EQUIPMENTS.map(eq => (
                                        <option key={eq} value={eq}>{eq}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Seçilən əzələni mətn kimi də göstəririk */}
                            <div>
                                <label className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
                                    {t("dashboard.exercises.selected_muscle")}
                                </label>
                                <div className={`w-full px-4 py-3 rounded-xl border flex items-center gap-2 transition-colors ${
                                    formData.bodyPart 
                                        ? 'border-lime-500 bg-lime-50 text-lime-700 dark:border-lime-400 dark:bg-lime-400/10 dark:text-lime-400' 
                                        : 'border-zinc-300 bg-zinc-50 text-zinc-500 dark:border-white/10 dark:bg-black dark:text-zinc-500'
                                }`}>
                                    <div className={`w-2 h-2 rounded-full ${formData.bodyPart ? 'bg-lime-500 dark:bg-lime-400' : 'bg-zinc-300 dark:bg-zinc-600'}`}></div>
                                    {formData.bodyPart || t("dashboard.exercises.none_selected")}
                                </div>
                                <p className="text-[10px] text-zinc-500 dark:text-zinc-500 mt-1">
                                    {t("dashboard.exercises.tap_map_hint")}
                                </p>
                            </div>
                        </form>
                    </div>

                    {/* SAĞ TƏRƏF: Visual Muscle Selector */}
                    <div className="p-6 md:w-1/2 flex flex-col items-center justify-center bg-zinc-50/50 dark:bg-black/20">
                        <MuscleMap
                            selectedMuscle={formData.bodyPart}
                            onSelect={(muscle) => setFormData({ ...formData, bodyPart: muscle })}
                        />
                    </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-4 border-t border-zinc-200 dark:border-white/5 bg-zinc-50 dark:bg-zinc-900/30 flex gap-3 transition-colors">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white font-bold py-3 rounded-xl hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors"
                    >
                        {t("dashboard.exercises.cancel")}
                    </button>
                    {/* Form submitini id vasitəsilə tetikləyirik */}
                    <button
                        form="exercise-form"
                        type="submit"
                        className="flex-1 bg-lime-500 dark:bg-lime-400 text-white dark:text-black font-bold py-3 rounded-xl hover:bg-lime-600 dark:hover:bg-lime-500 transition-colors flex items-center justify-center gap-2 shadow-sm dark:shadow-[0_0_15px_rgba(163,230,53,0.3)]"
                    >
                        <Save size={18} /> {t("dashboard.exercises.save_exercise")}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CreateExerciseModal;