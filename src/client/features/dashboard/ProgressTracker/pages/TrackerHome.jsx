import React, { useState } from 'react';
import { useTracker } from '../model/TrackerContext';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// COMPONENTS
import StatsOverview from '../components/StatsOverview';
import ProgressChart from '../components/ProgressChart';
import BodyHeatmap from '../components/BodyHeatmap';
import LogEntryModal from '../components/LogEntryModal';
import PhotoGallery from '../components/PhotoGallery';        
import MeasurementsModule from '../components/MeasurementsModule'; 
import PerformanceModule from '../components/PerformanceModule';   

import {
    Activity,
    BarChart2,
    Camera,
    Ruler,
    Plus
} from 'lucide-react';
import { Button } from '@/shared/ui/shared/button';

const TrackerHome = () => {
    const { t } = useTranslation();
    const [isLogOpen, setIsLogOpen] = useState(false);
    const { timeRange, setTimeRange } = useTracker();
    const [activeTab, setActiveTab] = useState('overview'); // overview | analytics | body | gallery

    // Tab Menu Items - Tərcümə ilə
    const tabs = [
        { id: 'overview', label: t("dashboard.progress.home.tabs.overview"), icon: <Activity size={16} /> },
        { id: 'analytics', label: t("dashboard.progress.home.tabs.analytics"), icon: <BarChart2 size={16} /> },
        { id: 'body', label: t("dashboard.progress.home.tabs.body"), icon: <Ruler size={16} /> },
        { id: 'gallery', label: t("dashboard.progress.home.tabs.gallery"), icon: <Camera size={16} /> },
    ];

    // Time Ranges
    const ranges = ['1M', '3M', '6M', '1Y', 'ALL'];

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-white pb-20 font-sans transition-colors duration-300">

            {/* --- 1. HEADER CONTROL CENTER --- */}
            <header className="sticky top-0 z-40 bg-zinc-50/80 dark:bg-[#09090b]/80 backdrop-blur-md border-b border-zinc-200 dark:border-white/5 transition-colors">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">

                        {/* Title & Status */}
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h1 className="text-2xl font-black italic tracking-tighter text-zinc-900 dark:text-white transition-colors">
                                    BODY_ARCHITECT
                                </h1>
                                <span className="px-2 py-0.5 rounded-sm bg-lime-100 dark:bg-lime-400/10 border border-lime-300 dark:border-lime-400/30 text-[10px] font-bold text-lime-600 dark:text-lime-400 uppercase tracking-widest animate-pulse transition-colors">
                                    {t("dashboard.progress.home.system_active")}
                                </span>
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-500 font-mono tracking-widest uppercase transition-colors">
                                {t("dashboard.progress.home.phase_subtitle")}
                            </p>
                        </div>

                        {/* Actions Toolbar */}
                        <div className="flex items-center gap-4">
                            {/* Time Range Selector (Desktop) */}
                            <div className="hidden md:flex items-center bg-white dark:bg-zinc-900/50 rounded-lg p-1 border border-zinc-200 dark:border-white/5 shadow-sm dark:shadow-none transition-colors">
                                {ranges.map((range) => (
                                    <button
                                        key={range}
                                        onClick={() => setTimeRange(range)}
                                        className={`px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all rounded-md ${
                                            timeRange === range
                                                ? 'bg-lime-500 dark:bg-lime-400 text-white dark:text-black shadow-md dark:shadow-[0_0_10px_rgba(163,230,53,0.3)]'
                                                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5'
                                        }`}
                                    >
                                        {range}
                                    </button>
                                ))}
                            </div>

                            {/* Quick Add Button */}
                            <Button
                                onClick={() => setIsLogOpen(true)}
                                className="bg-zinc-900 dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 font-black uppercase tracking-widest text-xs h-9 px-4 rounded-lg flex items-center gap-2 shadow-md transition-all active:scale-95"
                            >
                                <Plus size={14} strokeWidth={3} />
                                {t("dashboard.progress.home.log_entry_btn")}
                            </Button>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex items-center gap-8 mt-8 border-b border-zinc-200 dark:border-white/5 overflow-x-auto no-scrollbar transition-colors">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`group flex items-center gap-2 pb-4 text-xs font-black uppercase tracking-[0.15em] transition-all relative whitespace-nowrap ${
                                    activeTab === tab.id 
                                        ? 'text-lime-600 dark:text-lime-400' 
                                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                                }`}
                            >
                                {tab.icon}
                                {tab.label}
                                {/* Active Indicator Line */}
                                <span className={`absolute bottom-0 left-0 w-full h-[2px] bg-lime-500 dark:bg-lime-400 transform transition-transform duration-300 ${
                                    activeTab === tab.id ? 'scale-x-100' : 'scale-x-0'
                                }`} />
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* --- 2. MAIN CONTENT AREA --- */}
            <main className="container mx-auto px-4 py-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

                {/* 1. OVERVIEW TAB */}
                {activeTab === 'overview' && (
                    <div className="space-y-8">
                        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                            <StatsOverview />
                        </div>
                        <div className="grid lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2 p-6 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/40 backdrop-blur-sm min-h-[400px] shadow-sm dark:shadow-none transition-colors">
                                <ProgressChart />
                            </div>
                            <div className="h-full">
                                <BodyHeatmap />
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. PERFORMANCE TAB */}
                {activeTab === 'analytics' && (
                    <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                        <PerformanceModule />
                    </div>
                )}

                {/* 3. MEASUREMENTS TAB */}
                {activeTab === 'body' && (
                    <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                        <MeasurementsModule />
                    </div>
                )}

                {/* 4. GALLERY TAB */}
                {activeTab === 'gallery' && (
                    <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                        <PhotoGallery />
                    </div>
                )}

            </main>

            {/* --- MODAL --- */}
            <LogEntryModal
                isOpen={isLogOpen}
                onClose={() => setIsLogOpen(false)}
            />
        </div>
    );
};

export default TrackerHome;