// client/components/ProtocolRules.jsx

import React from 'react';
import { ShieldAlert, Zap, Flame, Target, ChevronRight, Activity } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const ProtocolRules = () => {
  const rules = [
    {
      id: "INT-01",
      icon: <Zap size={20} />,
      title: "INTENSITY_LOCK",
      subtitle: "NEURAL_DRIVE_MAX",
      desc: "Push every set to your absolute limit. Maintain perfect technical form, but never sacrifice intensity. Target full muscle fiber recruitment for maximum growth stimulus.",
      color: "text-emerald-500 dark:text-accent"
    },
    {
      id: "RST-02",
      icon: <Flame size={20} />,
      title: "REST_CONTROL",
      subtitle: "METABOLIC_RECOVERY",
      desc: "Strictly adhere to specified rest intervals (60-90s). This timing optimizes the metabolic stress response and triggers the necessary hormonal cascade for hypertrophy.",
      color: "text-orange-500 dark:text-orange-400"
    },
    {
      id: "SAF-03",
      icon: <ShieldAlert size={20} />,
      title: "SAFETY_SYNC",
      subtitle: "BIOMECHANIC_GUARD",
      desc: "Always utilize spotters or safety racks during high-load deployments. Staying injury-free is the most efficient and rapid path to achieving elite-level physical results.",
      color: "text-blue-500 dark:text-blue-400"
    }
  ];

  return (
    <section className="container mx-auto px-4 mt-32 mb-20 relative">
      {/* Background Decorative Element */}
      <div className="absolute -top-10 left-4 font-mono text-[150px] font-black opacity-[0.02] dark:opacity-[0.03] select-none pointer-events-none tracking-tighter">
        PROTOCOL
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-gray-200 dark:border-zinc-800 pb-8 relative z-10">
        <div>
          <h3 className="text-2xl md:text-4xl font-black italic flex items-center gap-4 text-zinc-900 dark:text-white tracking-tighter uppercase">
            <span className="h-8 w-2 bg-emerald-600 dark:bg-accent inline-block"></span>
            Execution_Guidelines
          </h3>
          <p className="text-gray-400 dark:text-zinc-500 font-mono text-[10px] mt-2 tracking-[0.3em] uppercase font-bold">
            Operational success depends on strict adherence to these training parameters
          </p>
        </div>
        <div className="hidden md:block text-right">
          <div className="flex items-center gap-2 justify-end mb-1">
             <Activity size={12} className="text-emerald-500 dark:text-accent animate-pulse" />
             <span className="text-[10px] font-black text-zinc-900 dark:text-white font-mono uppercase tracking-widest">
                SYSTEM_LIVE
             </span>
          </div>
          <span className="text-[9px] font-bold text-gray-400 dark:text-zinc-600 font-mono uppercase">
            Data_Sync: Stable
          </span>
        </div>
      </div>
      
      <div className="grid lg:grid-cols-3 gap-8">
        {rules.map((rule, idx) => (
          <div 
            key={idx} 
            className={cx(
              "group relative p-8 transition-all duration-500 rounded-2xl sm:rounded-none",
              // Light Mode
              "bg-white border border-gray-100 shadow-xl shadow-gray-200/50 hover:border-emerald-500",
              // Dark Mode
              "dark:bg-zinc-900 dark:border-zinc-800 dark:shadow-none dark:hover:border-accent/40"
            )}
          >
            {/* Corner Accents (Futuristic HUD feel) */}
            <div className="hidden sm:block absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-transparent group-hover:border-emerald-500 dark:group-hover:border-accent transition-all duration-300"></div>
            
            {/* Technical Index */}
            <div className="flex justify-between items-start mb-8">
              <div className={cx(
                "p-3 rounded-xl transition-transform group-hover:scale-110 duration-500",
                "bg-gray-50 dark:bg-black/40 shadow-inner",
                rule.color
              )}>
                {rule.icon}
              </div>
              <span className="font-mono text-[10px] font-black text-gray-300 dark:text-zinc-700 tracking-widest">
                [{rule.id}]
              </span>
            </div>

            {/* Content */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-lg font-black text-zinc-900 dark:text-white tracking-tight uppercase italic">
                    {rule.title}
                  </h4>
                  <ChevronRight size={14} className="text-emerald-500 dark:text-accent opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                </div>
                <p className="text-[9px] font-mono font-black text-emerald-600 dark:text-accent/60 tracking-widest uppercase">
                  {rule.subtitle}
                </p>
              </div>

              {/* Technical Scanning Line */}
              <div className="h-[1px] w-full bg-gray-100 dark:bg-zinc-800 overflow-hidden rounded-full">
                <div className="h-full w-1/3 bg-emerald-500 dark:bg-accent animate-scan"></div>
              </div>

              <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed font-medium">
                {rule.desc}
              </p>
            </div>

            {/* Card Footer Decoration */}
            <div className="mt-8 pt-4 border-t border-gray-50 dark:border-zinc-800/50 flex justify-between items-center">
              <div className="flex gap-1">
                <div className="w-1 h-1 bg-gray-200 dark:bg-zinc-800 rounded-full"></div>
                <div className="w-4 h-1 bg-gray-200 dark:bg-zinc-800 rounded-full"></div>
              </div>
              <Target size={12} className="text-gray-200 dark:text-zinc-800" />
            </div>
          </div>
        ))}
      </div>

      {/* Global Safety Warning */}
      <div className="mt-12 p-5 bg-gray-100 dark:bg-white/[0.02] border border-dashed border-gray-300 dark:border-zinc-800 rounded-2xl flex items-center justify-center gap-4 transition-colors">
        <div className="animate-pulse bg-red-500/10 p-2 rounded-full">
           <ShieldAlert size={18} className="text-red-500" />
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 dark:text-zinc-500 text-center sm:text-left">
          CRITICAL_WARNING: Discontinue protocol immediately if acute joint pain, sharp discomfort, or dizziness occurs.
        </p>
      </div>

      <style jsx>{`
        @keyframes scan {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
        .animate-scan {
          animation: scan 3s linear infinite;
        }
      `}</style>
    </section>
  );
};

export default ProtocolRules;