import React from 'react';
import { useTracker } from '../model/TrackerContext';
import { Ruler, TrendingDown, TrendingUp, Minus } from 'lucide-react';

const MeasurementsModule = () => {
  const { measurements } = useTracker();
  
  // Ən sonuncu və ondan əvvəlki ölçünü götürürük
  const current = measurements[measurements.length - 1];
  const previous = measurements[measurements.length - 2] || current;

  // Change Calculation Helper
  const getChange = (curr, prev) => {
    const diff = (curr - prev).toFixed(1);
    if (diff > 0) return { val: `+${diff}`, color: 'text-orange-500', icon: TrendingUp }; // Artım (Pis ola bilər, məs: bel)
    if (diff < 0) return { val: diff, color: 'text-neon-green', icon: TrendingDown }; // Azalma (Yaxşı ola bilər, məs: bel)
    return { val: '0.0', color: 'text-zinc-500', icon: Minus };
  };

  // Reusable Row Component
  const MeasurementRow = ({ label, keyName, target }) => {
    const currVal = current[keyName];
    const prevVal = previous[keyName];
    const change = getChange(currVal, prevVal);
    const Icon = change.icon;

    // Logic: Əgər əzələdirsə (qol, sinə), artım yaxşıdır. Əgər beldirsə, azalma yaxşıdır.
    let statusColor = change.color;
    if (target === 'gain' && parseFloat(change.val) > 0) statusColor = 'text-neon-green'; // Gain is good for arms
    if (target === 'gain' && parseFloat(change.val) < 0) statusColor = 'text-red-500'; // Loss is bad for arms
    if (target === 'lose' && parseFloat(change.val) > 0) statusColor = 'text-red-500'; // Gain is bad for waist

    return (
      <div className="flex items-center justify-between p-4 bg-zinc-900/30 border border-zinc-800 rounded-lg hover:border-zinc-700 transition-all group">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-white group-hover:bg-zinc-700 transition-colors">
            <Ruler size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">{label}</h4>
            <p className="text-[10px] text-zinc-500 font-mono">Last updated: {current.date}</p>
          </div>
        </div>

        <div className="flex items-center gap-8 text-right">
          <div className="hidden md:block">
            <span className="text-xs text-zinc-600 font-mono block">PREVIOUS</span>
            <span className="text-sm font-bold text-zinc-400">{prevVal} cm</span>
          </div>
          <div>
            <span className="text-xs text-zinc-600 font-mono block">CURRENT</span>
            <span className="text-xl font-black italic text-white">{currVal} <span className="text-xs not-italic text-zinc-500 font-normal">cm</span></span>
          </div>
          <div className={`w-20 flex flex-col items-end ${statusColor}`}>
             <Icon size={16} />
             <span className="text-xs font-bold">{change.val} cm</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white">ANTHROPOMETRIC DATA</h2>
        <p className="text-zinc-500 text-sm">Detailed circumference tracking to monitor recomposition.</p>
      </div>

      <div className="grid gap-4">
        {/* UPPER BODY */}
        <div className="flex items-center gap-2 text-xs font-bold text-neon-green uppercase tracking-widest mt-2 mb-2">
            <span className="w-2 h-2 bg-neon-green rounded-full"></span> Upper Body
        </div>
        <MeasurementRow label="Chest Girth" keyName="chest" target="gain" />
        <MeasurementRow label="Arms (Flexed)" keyName="arms" target="gain" />
        <MeasurementRow label="Waist (Narrowest)" keyName="waist" target="lose" />

        {/* LOWER BODY */}
         <div className="flex items-center gap-2 text-xs font-bold text-blue-500 uppercase tracking-widest mt-6 mb-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span> Lower Body
        </div>
        <MeasurementRow label="Thighs (Mid)" keyName="thighs" target="gain" />
        <MeasurementRow label="Calves" keyName="calves" target="gain" />
      </div>
    </div>
  );
};

export default MeasurementsModule;