import React, { useState } from 'react';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';
import { useTranslation } from 'react-i18next';

// COMPONENTS
import StatsOverview from '@/client/features/dashboard/progress-tracker/components/StatsOverview';
import ProgressChart from '@/client/features/dashboard/progress-tracker/components/ProgressChart';
import BodyHeatmap from '@/client/features/dashboard/progress-tracker/components/BodyHeatmap';
import LogEntryModal from '@/client/features/dashboard/progress-tracker/components/LogEntryModal';
import PhotoGallery from '@/client/features/dashboard/progress-tracker/components/PhotoGallery';        
import MeasurementsModule from '@/client/features/dashboard/progress-tracker/components/MeasurementsModule'; 
import PerformanceModule from '@/client/features/dashboard/progress-tracker/components/PerformanceModule';   

import {
    Activity,
    BarChart2,
    Camera,
    Ruler,
    Plus
} from 'lucide-react';
import { Button } from '@/shared/ui/shadcn/button';

const TrackerHome = () => {
    const { t } = useTranslation();
    const [isLogOpen, setIsLogOpen] = useState(false);
    const { timeRange, setTimeRange } = useTracker();
    const [activeTab, setActiveTab] = useState('overview');

    const tabs = [
        { id: 'overview', label: t("dashboard.progress.home.tabs.overview"), icon: <Activity size={16} /> },
        { id: 'analytics', label: t("dashboard.progress.home.tabs.analytics"), icon: <BarChart2 size={16} /> },
        { id: 'body', label: t("dashboard.progress.home.tabs.body"), icon: <Ruler size={16} /> },
        { id: 'gallery', label: t("dashboard.progress.home.tabs.gallery"), icon: <Camera size={16} /> },
    ];

    const ranges = ['1M', '3M', '6M', '1Y', 'ALL'];

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-white pb-20 font-sans transition-colors duration-300">

            {/* --- 1. HEADER CONTROL CENTER --- */}
            <header className="sticky top-0 z-40 bg-zinc-50/80 dark:bg-[#09090b]/80 backdrop-blur-md border-b border-zinc-200 dark:border-white/5 transition-colors">
                <div className="container mx-auto px-4 md:px-6 py-4 md:py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 md:gap-8">

                        {/* Title & Status */}
                        <div className="space-y-1">
                            <div className="flex items-center gap-3">
                                <h1 className="text-xl md:text-2xl font-black italic uppercase tracking-tighter text-zinc-950 dark:text-white">
                                    BODY_ARCHITECT
                                </h1>
                                <span className="hidden xs:block px-2 py-0.5 rounded-sm bg-lime-100 dark:bg-lime-400/10 border border-lime-300 dark:border-lime-400/30 text-[9px] md:text-[10px] font-bold text-lime-600 dark:text-lime-400 uppercase tracking-widest animate-pulse">
                                    {t("dashboard.progress.home.system_active")}
                                </span>
                            </div>
                            <p className="text-[10px] md:text-xs text-zinc-500 font-mono tracking-widest uppercase">
                                {t("dashboard.progress.home.phase_subtitle")}
                            </p>
                        </div>

                        {/* Actions Toolbar */}
                        <div className="flex items-center justify-between sm:justify-end gap-4">
                            {/* Time Range Selector (Desktop & Tablet) */}
                            <div className="hidden md:flex items-center bg-zinc-100 dark:bg-zinc-900/50 rounded-lg p-1 border border-zinc-200 dark:border-white/5 transition-colors">
                                {ranges.map((range) => (
                                    <button
                                        key={range}
                                        onClick={() => setTimeRange(range)}
                                        className={`px-3 lg:px-5 py-1.5 text-[10px] font-black uppercase tracking-widest transition-all rounded-md ${
                                            timeRange === range
                                                ? 'bg-zinc-950 dark:bg-lime-400 text-white dark:text-black shadow-lg'
                                                : 'text-zinc-500 hover:text-zinc-950 dark:hover:text-white'
                                        }`}
                                    >
                                        {range}
                                    </button>
                                ))}
                            </div>

                            {/* Quick Add Button - Desktopda daha geniş, Mobildə tam en */}
                            <Button
                                onClick={() => setIsLogOpen(true)}
                                className="flex-1 sm:flex-none bg-zinc-950 dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 font-black uppercase tracking-[0.15em] text-[10px] h-10 px-6 rounded-xl flex items-center justify-center gap-2 shadow-xl shadow-black/10 transition-all active:scale-95"
                            >
                                <Plus size={14} strokeWidth={4} />
                                <span>{t("dashboard.progress.home.log_entry_btn")}</span>
                            </Button>
                        </div>
                    </div>

                    {/* Navigation Tabs - Mobile Scrollable, Desktop Spaced */}
                    <div className="flex items-center gap-6 md:gap-10 mt-6 md:mt-10 border-b border-zinc-200 dark:border-white/5 overflow-x-auto no-scrollbar scroll-smooth">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`group flex items-center gap-2 pb-4 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] transition-all relative whitespace-nowrap ${
                                    activeTab === tab.id 
                                        ? 'text-lime-600 dark:text-lime-400' 
                                        : 'text-zinc-500 hover:text-zinc-950 dark:hover:text-white'
                                }`}
                            >
                                <span className={activeTab === tab.id ? 'scale-110 transition-transform' : 'opacity-70'}>
                                    {tab.icon}
                                </span>
                                {tab.label}
                                <span className={`absolute bottom-0 left-0 w-full h-[3px] bg-lime-500 dark:bg-lime-400 transform transition-transform duration-500 ${
                                    activeTab === tab.id ? 'scale-x-100' : 'scale-x-0'
                                }`} />
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* --- 2. MAIN CONTENT AREA --- */}
            <main className="container mx-auto px-4 md:px-6 py-6 md:py-10">
                <div className="max-w-[1600px] mx-auto">
                    
                    {/* 1. OVERVIEW TAB */}
                    {activeTab === 'overview' && (
                        <div className="space-y-6 md:space-y-10">
                            {/* Stats Cards - Grid Layout optimized per breakpoint */}
                            <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                                <StatsOverview />
                            </div>

                            {/* Chart & Heatmap - Column on mobile, grid on lg */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                                {/* Progress Chart - 8 column width on desktop */}
                                <div className="lg:col-span-8 p-4 md:p-8 border border-zinc-200 dark:border-white/5 rounded-[2rem] bg-white dark:bg-zinc-900/40 backdrop-blur-xl shadow-2xl shadow-black/[0.02] transition-colors overflow-hidden">
                                    <ProgressChart />
                                </div>
                                
                                {/* Body Heatmap - 4 column width on desktop */}
                                <div className="lg:col-span-4 h-full">
                                    <div className="sticky top-40">
                                        <BodyHeatmap />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 2. ANALYTICS (Performance) */}
                    {activeTab === 'analytics' && (
                        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <PerformanceModule />
                        </div>
                    )}

                    {/* 3. BODY (Measurements) */}
                    {activeTab === 'body' && (
                        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <MeasurementsModule />
                        </div>
                    )}

                    {/* 4. GALLERY */}
                    {activeTab === 'gallery' && (
                        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <PhotoGallery />
                        </div>
                    )}
                </div>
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