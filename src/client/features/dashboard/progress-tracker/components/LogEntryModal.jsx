import React, { useState, useEffect } from 'react';
import { X, Scale, Camera, Ruler, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u
import { Button } from '@/shared/ui/shadcn/button';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';

const LogEntryModal = ({ isOpen, onClose }) => {
    const { t } = useTranslation();
    const { addNewEntry } = useTracker();
    const [activeTab, setActiveTab] = useState('metrics');

    // FORM DATA STATE
    const [formData, setFormData] = useState({
        weight: '',
        bodyFat: '',
        chest: '',
        waist: '',
        arms: '',
        thighs: ''
    });

    useEffect(() => {
        if (!isOpen) {
            setFormData({ weight: '', bodyFat: '', chest: '', waist: '', arms: '', thighs: '' });
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        if (!formData.weight || !formData.bodyFat) {
            alert(t("dashboard.progress.alert_required"));
            return;
        }
        addNewEntry(formData);
        onClose();
    };

    // Reusable Input Component (Theme Aware)
    const MetricInput = ({ label, unit, placeholder, icon: Icon, name, value, onChange }) => (
        <div className="group">
            <label className="text-[10px] uppercase font-black text-zinc-500 dark:text-zinc-500 mb-1.5 flex items-center gap-1 group-focus-within:text-lime-600 dark:group-focus-within:text-lime-400 transition-colors">
                {Icon && <Icon size={12} />}
                {label}
            </label>
            <div className="relative">
                <input 
                    type="number" 
                    name={name}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg py-2.5 px-3 pl-3 pr-8 text-sm font-mono text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-700 focus:outline-none focus:border-lime-500 dark:focus:border-lime-400/50 focus:ring-1 focus:ring-lime-500 dark:focus:ring-lime-400/50 transition-all"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-zinc-400 dark:text-zinc-600">
                    {unit}
                </span>
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-zinc-900/60 dark:bg-black/80 backdrop-blur-sm" onClick={onClose} />

            {/* Modal Content */}
            <div className="relative w-full max-w-2xl bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 transition-colors">
                
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-zinc-100 dark:border-white/5 bg-zinc-50 dark:bg-zinc-900/30">
                    <div>
                        <h2 className="text-xl font-black italic text-zinc-900 dark:text-white tracking-tighter flex items-center gap-2">
                            {t("dashboard.progress.log_entry")} 
                            <span className="text-lime-600 dark:text-lime-400 text-xs not-italic font-normal px-2 py-0.5 border border-lime-500/30 dark:border-lime-400/30 bg-lime-500/10 dark:bg-lime-400/10 rounded-full">v2.4</span>
                        </h2>
                        <p className="text-xs text-zinc-500 font-mono">{t("dashboard.progress.log_subtitle")}</p>
                    </div>
                    <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-zinc-100 dark:border-white/5">
                    <button 
                        onClick={() => setActiveTab('metrics')} 
                        className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all relative ${
                            activeTab === 'metrics' ? 'text-zinc-900 dark:text-white bg-zinc-50 dark:bg-white/5' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                    >
                        <Scale size={16} /> {t("dashboard.progress.body_metrics")}
                        {activeTab === 'metrics' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-lime-500 dark:bg-lime-400" />}
                    </button>
                    <button 
                        onClick={() => setActiveTab('visuals')} 
                        className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all relative ${
                            activeTab === 'visuals' ? 'text-zinc-900 dark:text-white bg-zinc-50 dark:bg-white/5' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                    >
                        <Camera size={16} /> {t("dashboard.progress.visual_evidence")}
                        {activeTab === 'visuals' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-lime-500 dark:bg-lime-400" />}
                    </button>
                </div>

                {/* Body */}
                <div className="p-8">
                    {activeTab === 'metrics' ? (
                        <div className="space-y-8">
                            <div>
                                <h3 className="text-xs font-bold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-4 bg-lime-500 dark:bg-lime-400 rounded-full"/> {t("dashboard.progress.primary_stats")}
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <MetricInput 
                                        label={t("dashboard.progress.current_weight")} unit="KG" placeholder="00.0" icon={Scale} 
                                        name="weight" value={formData.weight} onChange={handleInputChange} 
                                    />
                                    <MetricInput 
                                        label={t("dashboard.progress.body_fat")} unit="%" placeholder="00.0" icon={Scale} 
                                        name="bodyFat" value={formData.bodyFat} onChange={handleInputChange} 
                                    />
                                </div>
                            </div>

                            <div>
                                <h3 className="text-xs font-bold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-4 bg-blue-500 rounded-full"/> {t("dashboard.progress.measurements")}
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <MetricInput label={t("dashboard.progress.chest")} unit="CM" placeholder="0" icon={Ruler} name="chest" value={formData.chest} onChange={handleInputChange} />
                                    <MetricInput label={t("dashboard.progress.waist")} unit="CM" placeholder="0" icon={Ruler} name="waist" value={formData.waist} onChange={handleInputChange} />
                                    <MetricInput label={t("dashboard.progress.arms")} unit="CM" placeholder="0" icon={Ruler} name="arms" value={formData.arms} onChange={handleInputChange} />
                                    <MetricInput label={t("dashboard.progress.thighs")} unit="CM" placeholder="0" icon={Ruler} name="thighs" value={formData.thighs} onChange={handleInputChange} />
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 bg-zinc-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 text-zinc-400">
                                <Camera size={32} />
                            </div>
                            <p className="text-zinc-500 dark:text-zinc-500 font-medium">{t("dashboard.progress.visual_coming_soon")}</p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-zinc-100 dark:border-white/5 bg-zinc-50 dark:bg-zinc-900/30 flex justify-end gap-3 transition-colors">
                    <Button onClick={onClose} variant="outline" className="border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5">{t("dashboard.progress.cancel")}</Button>
                    <button 
                        onClick={handleSave} 
                        className="bg-lime-500 dark:bg-lime-400 text-white dark:text-black hover:bg-zinc-900 dark:hover:bg-white font-black uppercase text-xs tracking-widest px-6 py-3 rounded-lg transition-all shadow-md flex items-center gap-2 active:scale-95"
                    >
                        <Save size={16} />
                        {t("dashboard.progress.save_entry")}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default LogEntryModal;