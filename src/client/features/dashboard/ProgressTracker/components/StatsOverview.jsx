import React from 'react';
import { useTracker } from '../model/TrackerContext';
import { 
  Scale, 
  TrendingDown, 
  TrendingUp, 
  Zap, 
  Droplets, 
  Dumbbell, 
  Activity 
} from 'lucide-react';

const StatsOverview = () => {
  const { currentStats, statsSummary } = useTracker();

  // Helper function to render cards consistently
  const StatCard = ({ title, value, unit, subValue, subLabel, icon: Icon, trend, colorClass, borderClass }) => (
    <div className={`relative bg-zinc-900/40 backdrop-blur-sm border ${borderClass} p-6 rounded-sm overflow-hidden group hover:bg-zinc-900/60 transition-all duration-300`}>
      
      {/* Background Decor element */}
      <div className={`absolute -right-6 -top-6 w-24 h-24 bg-${colorClass.split('-')[1]}-500/5 rounded-full blur-2xl group-hover:bg-${colorClass.split('-')[1]}-500/10 transition-all`} />

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`p-2 rounded-sm bg-zinc-950 border border-white/5 ${colorClass}`}>
          <Icon size={18} />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-sm bg-zinc-950 border border-white/5 ${
            trend === 'positive' ? 'text-neon-green' : 'text-zinc-400'
          }`}>
            {trend === 'positive' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            <span>Progress</span>
          </div>
        )}
      </div>

      <div className="relative z-10">
        <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold mb-1">{title}</p>
        <div className="flex items-baseline gap-1 mb-2">
          <h3 className="text-3xl font-black italic text-white tracking-tighter">{value}</h3>
          <span className="text-sm font-bold text-zinc-600">{unit}</span>
        </div>
        
        {/* Progress Bar / Subtext */}
        <div className="flex items-center gap-2">
          <div className={`h-1.5 w-1.5 rounded-full ${trend === 'positive' ? 'bg-neon-green' : 'bg-zinc-700'}`} />
          <p className="text-xs font-mono text-zinc-400">
            <span className={trend === 'positive' ? "text-white font-bold" : ""}>{subValue}</span> {subLabel}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      
      {/* 1. WEIGHT CARD */}
      <StatCard 
        title="Current Weight"
        value={currentStats.weight}
        unit="KG"
        subValue={`-${statsSummary.totalWeightLost}kg`}
        subLabel="total loss"
        icon={Scale}
        trend="positive"
        colorClass="text-neon-green"
        borderClass="border-neon-green/20 hover:border-neon-green/40"
      />

      {/* 2. BODY FAT CARD */}
      <StatCard 
        title="Body Fat"
        value={currentStats.bodyFat}
        unit="%"
        subValue={`-${statsSummary.bfDrop}%`}
        subLabel="reduction"
        icon={Activity}
        trend="positive"
        colorClass="text-blue-500"
        borderClass="border-blue-500/20 hover:border-blue-500/40"
      />

      {/* 3. MUSCLE MASS CARD */}
      <StatCard 
        title="Muscle Mass"
        value={currentStats.muscleMass}
        unit="KG"
        subValue={`+${statsSummary.muscleGained}kg`}
        subLabel="gained"
        icon={Dumbbell}
        trend="positive"
        colorClass="text-purple-500"
        borderClass="border-purple-500/20 hover:border-purple-500/40"
      />

      {/* 4. METABOLIC / STREAK CARD */}
      <StatCard 
        title="Active Streak"
        value={currentStats.streak}
        unit="DAYS"
        subValue="Keep it up!"
        subLabel="consistency"
        icon={Zap}
        trend="neutral"
        colorClass="text-orange-500"
        borderClass="border-orange-500/20 hover:border-orange-500/40"
      />
    </div>
  );
};

export default StatsOverview;