import React from 'react';
import { useTracker } from '../model/TrackerContext';
import { Flame, Info } from 'lucide-react';

const BodyHeatmap = () => {
  const { heatmapData } = useTracker();

  // Son 5 ay (qutunu doldurmaq üçün)
  const displayData = heatmapData ? heatmapData.slice(-140) : []; 

  const getColor = (level) => {
    // level undefined gələrsə qara qaytar
    if (level === undefined || level === null) return 'bg-zinc-900/50 border-zinc-800';

    switch (level) {
      case 0: return 'bg-zinc-900/50 border-zinc-800';      // Rest
      case 1: return 'bg-lime-900 border-lime-800';         // Light
      case 2: return 'bg-lime-700 border-lime-600';         // Moderate
      case 3: return 'bg-lime-500 border-lime-400';         // Hard
      case 4: return 'bg-lime-400 border-lime-300 shadow-[0_0_8px_rgba(163,230,53,0.6)]'; // Extreme
      default: return 'bg-zinc-900 border-zinc-800';
    }
  };

  return (
    <div className="h-full flex flex-col p-6 border border-zinc-800 rounded-lg bg-zinc-900/40 backdrop-blur-sm">
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Flame size={18} className="text-orange-500" />
            CONSISTENCY MAP
          </h3>
          <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">
            Training Density
          </p>
        </div>
        <Info size={14} className="text-zinc-600 cursor-pointer hover:text-white transition-colors" />
      </div>

      <div className="flex-1 flex items-center justify-center overflow-hidden">
        {/* Grid Flow Column vacibdir */}
        <div className="grid grid-rows-7 grid-flow-col gap-1">
          {displayData.map((day, index) => (
            <div
              key={index}
              // DİQQƏT: Burda day.intensity yazıldı 👇
              className={`w-2.5 h-2.5 rounded-[1px] border ${getColor(day.intensity)} transition-all hover:scale-125`}
              title={`Date: ${day.date} | Intensity: ${day.intensity}`}
            />
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-[10px] text-zinc-500 font-mono uppercase">
        <span>Rest</span>
        <div className="flex gap-1">
          <div className="w-2.5 h-2.5 bg-zinc-900 border border-zinc-800"></div>
          <div className="w-2.5 h-2.5 bg-lime-900 border border-lime-800"></div>
          <div className="w-2.5 h-2.5 bg-lime-700 border border-lime-600"></div>
          <div className="w-2.5 h-2.5 bg-lime-400 border border-lime-300"></div>
        </div>
        <span>Max</span>
      </div>
    </div>
  );
};

export default BodyHeatmap;