import React from 'react';
import { ClipboardList, Search, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

const EmptyState = ({ onFindClick, onCreateClick }) => {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            
            <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-6 border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none">
                <ClipboardList className="text-zinc-400 dark:text-zinc-700" size={40} />
            </div>
            
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">
                {t("dashboard.empty_state.title")}
            </h2>
            
            <p className="text-zinc-500 dark:text-zinc-500 max-w-sm mb-8">
                {t("dashboard.empty_state.desc")}
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
                <button 
                    onClick={onFindClick}
                    className="flex-1 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 px-6 py-4 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col items-center gap-2 group shadow-sm dark:shadow-none"
                >
                    <Search className="text-lime-600 dark:text-lime-400 group-hover:scale-110 transition-transform" size={24} />
                    <span className="font-bold">{t("dashboard.empty_state.select_premade")}</span>
                </button>
                
                <button 
                    onClick={onCreateClick}
                    className="flex-1 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-800 px-6 py-4 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all flex flex-col items-center gap-2 group shadow-sm dark:shadow-none"
                >
                    <Plus className="text-lime-600 dark:text-lime-400 group-hover:scale-110 transition-transform" size={24} />
                    <span className="font-bold">{t("dashboard.empty_state.build_own")}</span>
                </button>
            </div>
        </div>
    );
};

export default EmptyState;