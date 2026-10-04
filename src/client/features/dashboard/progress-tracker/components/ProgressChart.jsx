import React, { useState } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line
} from 'recharts';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';
import { Dumbbell, Scale } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u
import { Button } from '@/shared/ui/shadcn/button';

const ProgressChart = () => {
  const { t, i18n } = useTranslation();
  const { chartData, performanceData, timeRange } = useTracker();
  const [chartMode, setChartMode] = useState('weight'); // 'weight' | 'strength'

  // Custom Tooltip - Hybrid Support
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 p-3 rounded-xl shadow-2xl transition-colors">
          <p className="text-zinc-500 dark:text-zinc-400 text-[10px] font-mono mb-1">
            {new Date(label).toLocaleDateString(i18n.language === 'az' ? 'az-AZ' : 'en-GB')}
          </p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2">
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: entry.stroke || entry.fill }} 
              />
              <span className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
                {t(`dashboard.progress.performance.${entry.name.toLowerCase().replace(' ', '')}`)}:
              </span>
              <span className="text-sm font-black italic text-zinc-900 dark:text-white">
                {entry.value} {entry.unit}
              </span>
            </div>
          ))}
          {payload[0].payload.note && (
            <div className="mt-2 pt-2 border-t border-zinc-100 dark:border-white/10">
              <p className="text-[10px] text-lime-600 dark:text-lime-400 italic font-medium">
                "{payload[0].payload.note}"
              </p>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-full flex flex-col p-6 bg-white dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl transition-all duration-300">
      
      {/* 1. Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h3 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2 uppercase tracking-tight transition-colors">
            {chartMode === 'weight' ? (
                <Scale size={18} className="text-lime-600 dark:text-lime-400" />
            ) : (
                <Dumbbell size={18} className="text-purple-600 dark:text-purple-400" />
            )}
            {chartMode === 'weight' ? t("dashboard.progress.body_metrics") : t("dashboard.progress.strength_index")}
          </h3>
          <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest transition-colors">
            {t("dashboard.progress.time_range")}: {timeRange}
          </p>
        </div>

        {/* Toggle Switch */}
        <div className="flex bg-zinc-100 dark:bg-zinc-900 rounded-lg p-1 border border-zinc-200 dark:border-white/5 gap-1 transition-colors">
          <Button
            onClick={() => setChartMode('weight')}
            className={`h-8 px-4 text-[10px] font-black uppercase tracking-widest transition-all rounded-md border-0 ${
              chartMode === 'weight' 
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm' 
                : 'bg-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {t("dashboard.progress.weight")}
          </Button>
          <Button
            onClick={() => setChartMode('strength')}
            className={`h-8 px-4 text-[10px] font-black uppercase tracking-widest transition-all rounded-md border-0 ${
              chartMode === 'strength' 
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm' 
                : 'bg-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {t("dashboard.progress.strength")}
          </Button>
        </div>
      </div>

      {/* 2. Chart Area */}
      <div className="flex-1 w-full min-h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'weight' ? (
             <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#84cc16" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#84cc16" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" darkStroke="#333" vertical={false} opacity={0.5} />
              <XAxis 
                dataKey="date" 
                tick={{fill: '#888', fontSize: 10, fontWeight: 600}} 
                tickFormatter={(str) => {
                  const date = new Date(str);
                  return `${date.getDate()}/${date.getMonth() + 1}`;
                }}
                axisLine={false} tickLine={false}
              />
              <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{fill: '#888', fontSize: 10, fontWeight: 600}} axisLine={false} tickLine={false}/>
              <Tooltip content={<CustomTooltip />} cursor={{stroke: '#84cc16', strokeWidth: 1}} />
              <Area type="monotone" dataKey="weight" name="Weight" unit="kg" stroke="#84cc16" strokeWidth={3} fillOpacity={1} fill="url(#colorWeight)" />
              <Area type="monotone" dataKey="bodyFat" name="Body Fat" unit="%" stroke="#3B82F6" strokeWidth={2} strokeDasharray="5 5" fill="none" />
            </AreaChart>
          ) : (
            <LineChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" darkStroke="#333" vertical={false} opacity={0.5} />
              <XAxis 
                dataKey="date" 
                tick={{fill: '#888', fontSize: 10, fontWeight: 600}} 
                tickFormatter={(str) => {
                  const date = new Date(str);
                  return `${date.getDate()}/${date.getMonth() + 1}`;
                }}
                axisLine={false} tickLine={false}
              />
              <YAxis domain={['dataMin - 5', 'dataMax + 5']} tick={{fill: '#888', fontSize: 10, fontWeight: 600}} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="benchPress" name="Bench" unit="kg" stroke="#A855F7" strokeWidth={3} dot={{r: 4, fill: '#A855F7', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 6}} />
              <Line type="monotone" dataKey="squat" name="Squat" unit="kg" stroke="#EC4899" strokeWidth={3} dot={{r: 4, fill: '#EC4899', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 6}} />
              <Line type="monotone" dataKey="deadlift" name="Deadlift" unit="kg" stroke="#F97316" strokeWidth={3} dot={{r: 4, fill: '#F97316', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 6}} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-[10px] font-black uppercase tracking-[0.15em] text-zinc-400 dark:text-zinc-500 transition-colors">
        {chartMode === 'weight' ? (
          <>
            <span className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-lime-500 shadow-[0_0_8px_rgba(132,204,22,0.4)]"></div> {t("dashboard.progress.weight")} (kg)</span>
            <span className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]"></div> {t("dashboard.progress.body_fat")} (%)</span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div> {t("dashboard.progress.performance.benchPress")}</span>
            <span className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-pink-500"></div> {t("dashboard.progress.performance.squat")}</span>
            <span className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div> {t("dashboard.progress.performance.deadlift")}</span>
          </>
        )}
      </div>
    </div>
  );
};

export default ProgressChart;