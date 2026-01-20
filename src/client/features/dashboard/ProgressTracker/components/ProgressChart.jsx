import React, { useState } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line
} from 'recharts';
import { useTracker } from '../model/TrackerContext';
import { TrendingDown, TrendingUp, Dumbbell, Scale } from 'lucide-react';
// ✅ DÜZƏLİŞ: Hazır Button komponentini çağırırıq
import { Button } from '@/shared/ui/shared/button';

const ProgressChart = () => {
  const { chartData, performanceData, timeRange } = useTracker();
  const [chartMode, setChartMode] = useState('weight'); // 'weight' | 'strength'

  // Custom Tooltip (Dəyişmədi)
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-950/90 backdrop-blur-md border border-zinc-800 p-3 rounded-md shadow-2xl">
          <p className="text-zinc-400 text-[10px] font-mono mb-1">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2">
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: entry.stroke || entry.fill }} 
              />
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                {entry.name}:
              </span>
              <span className="text-sm font-black italic text-white">
                {entry.value} {entry.unit}
              </span>
            </div>
          ))}
          {payload[0].payload.note && (
            <div className="mt-2 pt-2 border-t border-white/10">
              <p className="text-[10px] text-neon-green italic">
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
    <div className="h-full flex flex-col">
      {/* 1. Header & Controls */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            {chartMode === 'weight' ? <Scale size={18} /> : <Dumbbell size={18} />}
            {chartMode === 'weight' ? 'BODY METRICS' : 'STRENGTH INDEX'}
          </h3>
          <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">
            Time Range: {timeRange} // Visualized
          </p>
        </div>

        {/* Toggle Switch - Custom Button Component istifadəsi */}
        <div className="flex bg-zinc-900 rounded-sm p-1 border border-white/5 gap-1">
          <Button
            onClick={() => setChartMode('weight')}
            className={`h-7 px-3 text-[10px] font-bold uppercase tracking-wider transition-all rounded-sm border-0 ${
              chartMode === 'weight' 
                ? 'bg-zinc-800 text-white hover:bg-zinc-700' 
                : 'bg-transparent text-zinc-500 hover:bg-zinc-800/50 hover:text-white'
            }`}
          >
            Weight
          </Button>
          <Button
            onClick={() => setChartMode('strength')}
            className={`h-7 px-3 text-[10px] font-bold uppercase tracking-wider transition-all rounded-sm border-0 ${
              chartMode === 'strength' 
                ? 'bg-zinc-800 text-white hover:bg-zinc-700' 
                : 'bg-transparent text-zinc-500 hover:bg-zinc-800/50 hover:text-white'
            }`}
          >
            Strength
          </Button>
        </div>
      </div>

      {/* 2. Chart Area - (Bura eynidir) */}
      <div className="flex-1 w-full min-h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'weight' ? (
             <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D4F458" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#D4F458" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
              <XAxis 
                dataKey="date" 
                tick={{fill: '#666', fontSize: 10}} 
                tickFormatter={(str) => {
                  const date = new Date(str);
                  return `${date.getDate()}/${date.getMonth() + 1}`;
                }}
                axisLine={false} tickLine={false}
              />
              <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{fill: '#666', fontSize: 10}} axisLine={false} tickLine={false}/>
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="weight" name="Weight" unit="kg" stroke="#D4F458" strokeWidth={3} fillOpacity={1} fill="url(#colorWeight)" />
              <Area type="monotone" dataKey="bodyFat" name="Body Fat" unit="%" stroke="#3B82F6" strokeWidth={2} strokeDasharray="5 5" fill="none" />
            </AreaChart>
          ) : (
            <LineChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
              <XAxis 
                dataKey="date" 
                tick={{fill: '#666', fontSize: 10}} 
                tickFormatter={(str) => {
                  const date = new Date(str);
                  return `${date.getDate()}/${date.getMonth() + 1}`;
                }}
                axisLine={false} tickLine={false}
              />
              <YAxis domain={['dataMin - 5', 'dataMax + 5']} tick={{fill: '#666', fontSize: 10}} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="benchPress" name="Bench" unit="kg" stroke="#A855F7" strokeWidth={3} dot={{r: 4, fill: '#A855F7'}} />
              <Line type="monotone" dataKey="squat" name="Squat" unit="kg" stroke="#EC4899" strokeWidth={3} dot={{r: 4, fill: '#EC4899'}} />
              <Line type="monotone" dataKey="deadlift" name="Deadlift" unit="kg" stroke="#F97316" strokeWidth={3} dot={{r: 4, fill: '#F97316'}} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center justify-center gap-6 text-[10px] uppercase tracking-widest text-zinc-500">
        {chartMode === 'weight' ? (
          <>
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-neon-green"></div> Weight (Kg)</span>
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Body Fat (%)</span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-purple-500"></div> Bench</span>
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-pink-500"></div> Squat</span>
            <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-orange-500"></div> Deadlift</span>
          </>
        )}
      </div>
    </div>
  );
};

export default ProgressChart;