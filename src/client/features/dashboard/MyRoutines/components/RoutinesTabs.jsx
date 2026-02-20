import React from 'react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

const RoutinesTabs = ({ activeTab, setActiveTab }) => {
    const { t } = useTranslation();

    return (
        <div className="flex border-b border-zinc-200 dark:border-zinc-800 transition-colors">
            <button
                onClick={() => setActiveTab('my-plans')}
                className={`px-6 py-3 text-sm cursor-pointer font-bold transition-all relative ${
                    activeTab === 'my-plans' 
                        ? 'text-lime-600 dark:text-lime-400' 
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                }`}
            >
                {t("dashboard.routines_tabs.my_plans")}
                {activeTab === 'my-plans' && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-lime-600 dark:bg-lime-400 shadow-[0_0_10px_rgba(101,163,13,0.4)] dark:shadow-[0_0_10px_rgba(163,230,53,0.5)]" />
                )}
            </button>
            
            <button
                onClick={() => setActiveTab('find-plan')}
                className={`px-6 py-3 cursor-pointer text-sm font-bold transition-all relative ${
                    activeTab === 'find-plan' 
                        ? 'text-lime-600 dark:text-lime-400' 
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                }`}
            >
                {t("dashboard.routines_tabs.find_plan")}
                {activeTab === 'find-plan' && (
                    <div className="absolute bottom-0 left-0 w-full h-0.5 bg-lime-600 dark:bg-lime-400 shadow-[0_0_10px_rgba(101,163,13,0.4)] dark:shadow-[0_0_10px_rgba(163,230,53,0.5)]" />
                )}
            </button>
        </div>
    );
};

export default RoutinesTabs;