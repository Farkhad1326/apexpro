import React from 'react';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';
import { 
  Scale, 
  TrendingDown, 
  TrendingUp, 
  Zap, 
  Dumbbell, 
  Activity 
} from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

const StatsOverview = () => {
  const { t } = useTranslation();
  const { currentStats, statsSummary } = useTracker();

  // Helper function to render cards consistently
  const StatCard = ({ title, value, unit, subValue, subLabel, icon: Icon, trend, colorClass, borderClass, glowColor }) => (
    <div className={`relative bg-white dark:bg-zinc-900/40 backdrop-blur-sm border border-zinc-200 dark:border-zinc-800 ${borderClass} p-6 rounded-2xl overflow-hidden group hover:shadow-md dark:hover:bg-zinc-900/60 transition-all duration-300 shadow-sm dark:shadow-none`}>
      
      {/* Background Decor element - Dinamik rənglərlə */}
      <div 
        className="absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-10 dark:opacity-5 group-hover:opacity-20 transition-all"
        style={{ backgroundColor: glowColor }}
      />

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-white/5 ${colorClass} transition-colors`}>
          <Icon size={18} />
        </div>
        {trend && trend !== 'neutral' && (
          <div className={`flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-white/5 transition-colors ${
            trend === 'positive' ? 'text-lime-600 dark:text-lime-400' : 'text-zinc-400'
          }`}>
            {trend === 'positive' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            <span>{t("dashboard.progress.stats_overview.progress_label")}</span>
          </div>
        )}
      </div>

      <div className="relative z-10">
        <p className="text-zinc-500 dark:text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1 transition-colors">
            {title}
        </p>
        <div className="flex items-baseline gap-1 mb-2">
          <h3 className="text-3xl font-black italic text-zinc-900 dark:text-white tracking-tighter transition-colors">
              {value}
          </h3>
          <span className="text-sm font-bold text-zinc-400 dark:text-zinc-600 transition-colors">{unit}</span>
        </div>
        
        {/* Progress Info */}
        <div className="flex items-center gap-2">
          <div className={`h-1.5 w-1.5 rounded-full ${trend === 'positive' ? 'bg-lime-500' : 'bg-zinc-300 dark:bg-zinc-700'}`} />
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 transition-colors">
            <span className={trend === 'positive' ? "text-zinc-900 dark:text-white font-bold" : ""}>{subValue}</span> {subLabel}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      
      {/* 1. WEIGHT CARD */}
      <StatCard 
        title={t("dashboard.progress.stats_overview.titles.weight")}
        value={currentStats.weight}
        unit="KG"
        subValue={`-${statsSummary.totalWeightLost}kg`}
        subLabel={t("dashboard.progress.stats_overview.labels.total_loss")}
        icon={Scale}
        trend="positive"
        colorClass="text-lime-600 dark:text-lime-400"
        glowColor="#84cc16"
        borderClass="dark:hover:border-lime-400/40"
      />

      {/* 2. BODY FAT CARD */}
      <StatCard 
        title={t("dashboard.progress.stats_overview.titles.body_fat")}
        value={currentStats.bodyFat}
        unit="%"
        subValue={`-${statsSummary.bfDrop}%`}
        subLabel={t("dashboard.progress.stats_overview.labels.reduction")}
        icon={Activity}
        trend="positive"
        colorClass="text-blue-600 dark:text-blue-500"
        glowColor="#3b82f6"
        borderClass="dark:hover:border-blue-500/40"
      />

      {/* 3. MUSCLE MASS CARD */}
      <StatCard 
        title={t("dashboard.progress.stats_overview.titles.muscle_mass")}
        value={currentStats.muscleMass}
        unit="KG"
        subValue={`+${statsSummary.muscleGained}kg`}
        subLabel={t("dashboard.progress.stats_overview.labels.gained")}
        icon={Dumbbell}
        trend="positive"
        colorClass="text-purple-600 dark:text-purple-500"
        glowColor="#a855f7"
        borderClass="dark:hover:border-purple-500/40"
      />

      {/* 4. METABOLIC / STREAK CARD */}
      <StatCard 
        title={t("dashboard.progress.stats_overview.titles.streak")}
        value={currentStats.streak}
        unit={t("dashboard.stats.days_lower").toUpperCase()}
        subValue={t("dashboard.progress.stats_overview.keep_it_up")}
        subLabel={t("dashboard.progress.stats_overview.labels.consistency")}
        icon={Zap}
        trend="neutral"
        colorClass="text-orange-600 dark:text-orange-500"
        glowColor="#f97316"
        borderClass="dark:hover:border-orange-500/40"
      />
    </div>
  );
};

export default StatsOverview;