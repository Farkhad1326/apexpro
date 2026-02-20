import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';
import { Activity } from 'lucide-react';

// ✅ Xüsusi Taktiki Tooltip (Hover edəndə çıxan qutu)
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 p-3 shadow-xl rounded-none">
        <p className="font-mono text-[9px] text-zinc-500 uppercase tracking-widest mb-1">
          {label} // DATA
        </p>
        <p className="font-mono text-sm font-bold text-accent flex items-end gap-1">
          {payload[0].value} 
          <span className="text-[9px] text-zinc-500 mb-0.5 tracking-widest">KCAL</span>
        </p>
      </div>
    );
  }
  return null;
};

const ActivityChart = () => {
  const { t } = useTranslation();

  // ✅ Datamızı dinamik edirik ki, dillər dəyişəndə günlərin adları da avtomatik dəyişsin
  const data = useMemo(() => [
    { name: t('days.mon'), kcal: 400 },
    { name: t('days.tue'), kcal: 300 },
    { name: t('days.wed'), kcal: 550 },
    { name: t('days.thu'), kcal: 450 },
    { name: t('days.fri'), kcal: 600 },
    { name: t('days.sat'), kcal: 200 },
    { name: t('days.sun'), kcal: 480 },
  ], [t]);

  return (
    <div className="bg-transparent h-full flex flex-col p-4 md:p-6">
      
      {/* --- HEADER --- */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-accent" />
            <h3 className="text-lg font-black italic uppercase text-zinc-900 dark:text-white tracking-tight">
              {t('dashboard.activity_flow')}
            </h3>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400 mt-1">
            {t('dashboard.weekly_calorie_burn')}
          </p>
        </div>
        
        {/* Dekorativ HUD Elementi */}
        <div className="hidden md:flex font-mono text-[9px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest border border-zinc-200 dark:border-zinc-800 px-2 py-1 bg-zinc-50 dark:bg-zinc-900/50">
          SCAN_RATE: 100%
        </div>
      </div>
      
      {/* --- CHART CONTAINER --- */}
      <div className="flex-1 min-h-[220px] w-full mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorKcal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D4F458" stopOpacity={0.4}/> {/* Primary Rəng */}
                <stop offset="95%" stopColor="#D4F458" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{fill: '#71717a', fontSize: 10, fontFamily: 'monospace', textTransform: 'uppercase'}} 
              dy={15}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#D4F458', strokeWidth: 1, strokeDasharray: '4 4' }} />
            <Area 
              type="monotone" 
              dataKey="kcal" 
              stroke="#D4F458" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorKcal)" 
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ActivityChart;