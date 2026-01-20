import React from 'react';
import { useTracker } from '../model/TrackerContext';
import { Trophy, Zap, TrendingUp } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';

const PerformanceModule = () => {
  const { performanceData } = useTracker();
  const latest = performanceData[performanceData.length - 1];

  // 1RM Hesablama (Epley Formulu: Weight * (1 + Reps/30)) 
  // Bizim datada Reps yoxdur, sadəcə Max Weight var. Gəl sadəcə Max Weight-i göstərək.
  
  const PRCard = ({ label, value, historyKey, color }) => (
    <div className="relative overflow-hidden bg-zinc-900 border border-zinc-800 rounded-lg p-6 group hover:border-zinc-600 transition-all">
      <div className={`absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity ${color}`}>
        <Trophy size={64} />
      </div>
      
      <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">{label} PR</h4>
      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-black italic text-white">{value}</span>
        <span className="text-sm font-bold text-zinc-600">KG</span>
      </div>

      {/* Mini Chart */}
      <div className="h-16 mt-4 -mx-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={performanceData}>
            <YAxis hide domain={['dataMin - 10', 'dataMax + 10']} />
            <Area 
              type="monotone" 
              dataKey={historyKey} 
              stroke={color === 'text-purple-500' ? '#A855F7' : (color === 'text-pink-500' ? '#EC4899' : '#F97316')} 
              fill={color === 'text-purple-500' ? '#A855F7' : (color === 'text-pink-500' ? '#EC4899' : '#F97316')} 
              fillOpacity={0.1} 
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in zoom-in-95 duration-500">
      
      {/* 3 BIG LIFTS */}
      <div className="grid md:grid-cols-3 gap-6">
        <PRCard label="Bench Press" value={latest.benchPress} historyKey="benchPress" color="text-purple-500" />
        <PRCard label="Squat" value={latest.squat} historyKey="squat" color="text-pink-500" />
        <PRCard label="Deadlift" value={latest.deadlift} historyKey="deadlift" color="text-orange-500" />
      </div>

      {/* CARDIO / ENDURANCE */}
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-zinc-800 rounded-full text-neon-green">
            <Zap size={24} fill="currentColor" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Cardiovascular Endurance</h3>
            <p className="text-sm text-zinc-500">1 Mile Run Time Trend</p>
          </div>
        </div>
        <div className="text-right">
           <p className="text-xs text-zinc-500 uppercase">Current Pace</p>
           <p className="text-3xl font-black italic text-white">{latest.mileRun} <span className="text-sm not-italic font-normal text-zinc-600">min/mile</span></p>
           <div className="text-xs text-neon-green flex items-center justify-end gap-1 mt-1">
             <TrendingUp size={12} /> Improved by 12%
           </div>
        </div>
      </div>

    </div>
  );
};

export default PerformanceModule;