import React from 'react';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';
import { Trophy, Zap, TrendingUp } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

const PerformanceModule = () => {
  const { t } = useTranslation();
  const { performanceData } = useTracker();
  const latest = performanceData[performanceData.length - 1] || {};

  const PRCard = ({ label, value, historyKey, colorClass, chartColor }) => (
    <div className="relative overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 group hover:border-lime-500/50 dark:hover:border-zinc-600 transition-all shadow-sm dark:shadow-none">
      {/* Decorative Icon - Opacity adjusted for themes */}
      <div className={`absolute top-0 right-0 p-3 opacity-5 dark:opacity-10 group-hover:opacity-15 dark:group-hover:opacity-20 transition-opacity ${colorClass}`}>
        <Trophy size={64} />
      </div>
      
      <h4 className="text-xs font-black text-zinc-500 dark:text-zinc-500 uppercase tracking-widest mb-2 transition-colors">
        {t(`dashboard.progress.performance.${historyKey}`)} {t("dashboard.progress.performance.pr_suffix")}
      </h4>
      <div className="flex items-baseline gap-2 relative z-10">
        <span className="text-4xl font-black italic text-zinc-900 dark:text-white transition-colors">{value}</span>
        <span className="text-sm font-bold text-zinc-400 dark:text-zinc-600">KG</span>
      </div>

      {/* Mini Chart - Synchronized with theme colors */}
      <div className="h-16 mt-4 -mx-2 relative z-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={performanceData}>
            <YAxis hide domain={['dataMin - 10', 'dataMax + 10']} />
            <Area 
              type="monotone" 
              dataKey={historyKey} 
              stroke={chartColor} 
              fill={chartColor} 
              fillOpacity={0.1} 
              strokeWidth={2}
              isAnimationActive={true}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in zoom-in-95 duration-500">
      
      {/* 3 BIG LIFTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <PRCard label="Bench Press" value={latest.benchPress} historyKey="benchPress" colorClass="text-purple-500" chartColor="#A855F7" />
        <PRCard label="Squat" value={latest.squat} historyKey="squat" colorClass="text-pink-500" chartColor="#EC4899" />
        <PRCard label="Deadlift" value={latest.deadlift} historyKey="deadlift" colorClass="text-orange-500" chartColor="#F97316" />
      </div>

      {/* CARDIO / ENDURANCE */}
      <div className="bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 transition-colors shadow-sm dark:shadow-none">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="p-4 bg-white dark:bg-zinc-800 rounded-2xl text-lime-600 dark:text-lime-400 shadow-sm border border-zinc-100 dark:border-transparent transition-all">
            <Zap size={24} fill="currentColor" />
          </div>
          <div>
            <h3 className="text-lg font-black text-zinc-900 dark:text-white uppercase tracking-tight transition-colors">
                {t("dashboard.progress.performance.cardio_title")}
            </h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-500">
                {t("dashboard.progress.performance.cardio_subtitle")}
            </p>
          </div>
        </div>
        <div className="text-center md:text-right w-full md:w-auto">
            <p className="text-xs text-zinc-400 dark:text-zinc-500 uppercase font-bold tracking-widest">
                {t("dashboard.progress.performance.current_pace")}
            </p>
            <p className="text-4xl font-black italic text-zinc-900 dark:text-white transition-colors">
                {latest.mileRun} <span className="text-sm not-italic font-normal text-zinc-400 dark:text-zinc-600">min/mile</span>
            </p>
            <div className="text-xs text-lime-600 dark:text-lime-400 font-bold flex items-center justify-center md:justify-end gap-1 mt-1">
              <TrendingUp size={14} /> {t("dashboard.progress.performance.improved_by", { percent: 12 })}
            </div>
        </div>
      </div>

    </div>
  );
};

export default PerformanceModule;