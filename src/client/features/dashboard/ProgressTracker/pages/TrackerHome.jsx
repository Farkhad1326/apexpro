import React, { useState } from 'react';
import { useTracker } from '../model/TrackerContext';

// COMPONENTS
import StatsOverview from '../components/StatsOverview';
import ProgressChart from '../components/ProgressChart';
import BodyHeatmap from '../components/BodyHeatmap';
import LogEntryModal from '../components/LogEntryModal';
import PhotoGallery from '../components/PhotoGallery';        // <--- YENİ
import MeasurementsModule from '../components/MeasurementsModule'; // <--- YENİ
import PerformanceModule from '../components/PerformanceModule';   // <--- YENİ

import {
    Activity,
    BarChart2,
    Camera,
    Ruler,
    Plus
} from 'lucide-react';
import { Button } from '@/shared/ui/shared/button';

const TrackerHome = () => {
    const [isLogOpen, setIsLogOpen] = useState(false);
    const { timeRange, setTimeRange } = useTracker();
    const [activeTab, setActiveTab] = useState('overview'); // overview | analytics | body | gallery

    // Tab Menu Items
    const tabs = [
        { id: 'overview', label: 'Dashboard', icon: <Activity size={16} /> },
        { id: 'analytics', label: 'Performance', icon: <BarChart2 size={16} /> },
        { id: 'body', label: 'Measurements', icon: <Ruler size={16} /> },
        { id: 'gallery', label: 'Visual Log', icon: <Camera size={16} /> },
    ];

    // Time Ranges
    const ranges = ['1M', '3M', '6M', '1Y', 'ALL'];

    return (
        <div className="min-h-screen bg-[#09090b] text-white pb-20 font-sans">

            {/* --- 1. HEADER CONTROL CENTER --- */}
            <header className="sticky top-0 z-40 bg-[#09090b]/80 backdrop-blur-md border-b border-white/5">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">

                        {/* Title & Status */}
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h1 className="text-2xl font-black italic tracking-tighter text-white">
                                    BODY_ARCHITECT
                                </h1>
                                <span className="px-2 py-0.5 rounded-sm bg-neon-green/10 border border-neon-green/30 text-[10px] font-bold text-neon-green uppercase tracking-widest animate-pulse">
                                    System Active
                                </span>
                            </div>
                            <p className="text-xs text-zinc-500 font-mono tracking-widest uppercase">
                                Metabolic Analysis // Recomposition Phase
                            </p>
                        </div>

                        {/* Actions Toolbar */}
                        <div className="flex items-center gap-4">
                            {/* Time Range Selector (Desktop) */}
                            <div className="hidden md:flex items-center bg-zinc-900/50 rounded-sm p-1 border border-white/5">
                                {ranges.map((range) => (
                                    <button
                                        key={range}
                                        onClick={() => setTimeRange(range)}
                                        className={`px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all rounded-sm ${timeRange === range
                                                ? 'bg-neon-green text-black shadow-[0_0_10px_rgba(34,197,94,0.3)]'
                                                : 'text-zinc-500 hover:text-white hover:bg-white/5'
                                            }`}
                                    >
                                        {range}
                                    </button>
                                ))}
                            </div>

                            {/* Quick Add Button */}
                            <Button
                                onClick={() => setIsLogOpen(true)}
                                className="bg-white text-black hover:bg-zinc-200 font-bold uppercase tracking-widest text-xs h-9 rounded-sm flex items-center gap-2"
                            >
                                <Plus size={14} strokeWidth={3} />
                                Log Entry
                            </Button>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex items-center gap-8 mt-8 border-b border-white/5 overflow-x-auto no-scrollbar">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`group flex items-center gap-2 pb-4 text-xs font-bold uppercase tracking-[0.15em] transition-all relative whitespace-nowrap ${activeTab === tab.id ? 'text-neon-green' : 'text-zinc-500 hover:text-white'
                                    }`}
                            >
                                {tab.icon}
                                {tab.label}
                                {/* Active Indicator Line */}
                                <span className={`absolute bottom-0 left-0 w-full h-[2px] bg-neon-green transform transition-transform duration-300 ${activeTab === tab.id ? 'scale-x-100' : 'scale-x-0'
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
                            <div className="lg:col-span-2 p-6 border border-zinc-800 rounded-lg bg-zinc-900/40 backdrop-blur-sm min-h-[400px]">
                                <ProgressChart />
                            </div>
                            <div className="h-full">
                                <BodyHeatmap />
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. PERFORMANCE TAB (YENİLƏNDİ) */}
                {activeTab === 'analytics' && (
                    <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                        <PerformanceModule />
                    </div>
                )}

                {/* 3. MEASUREMENTS TAB (YENİLƏNDİ) */}
                {activeTab === 'body' && (
                    <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                        <MeasurementsModule />
                    </div>
                )}

                {/* 4. GALLERY TAB (YENİLƏNDİ) */}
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