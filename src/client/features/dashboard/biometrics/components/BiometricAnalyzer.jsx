import React, { useState } from "react";
import { Activity, Settings, Zap, ShieldCheck, Target } from "lucide-react";
import { useBiometrics } from "@/client/features/dashboard/biometrics/model/BiometricsContext";
import { cx } from "@/client/features/store/lib/helpers";

// Alt komponentlərin importu
import { BmiGaugeCard } from "./BmiGaugeCard";
import { CalorieTargetCard } from "./CalorieTargetCard";
import { MacroSplitCard } from "./MacroSplitCard";
import { UpdateMetricsModal } from "./UpdateMetricsModal";

export const BiometricAnalyzer = () => {
  const { analysis, metrics } = useBiometrics();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Məqsədə uyğun etiket rəngi
  const getGoalTheme = (goal) => {
    switch (goal) {
      case "cut": return "text-blue-400 border-blue-400/20 bg-blue-400/5";
      case "bulk": return "text-red-500 border-red-500/20 bg-red-500/5";
      default: return "text-accent border-accent/20 bg-accent/5";
    }
  };

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-6 duration-700">
      
      {/* 🛠️ MAIN CONTAINER */}
      <div className="w-full bg-card/30 border border-border/50 rounded-[2.5rem] p-6 md:p-10 relative overflow-hidden backdrop-blur-xl shadow-2xl">
        
        {/* Dekorativ Arxa Plan İşığı */}
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-accent/5 blur-[120px] rounded-full pointer-events-none" />
        
        {/* 1. HEADER SECTION */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-8 border-b border-border/40">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-accent/10 rounded-lg">
                <Zap size={16} className="text-accent fill-accent" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-accent">
                Biometric Intelligence Unit
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-foreground leading-none">
              Operational <span className="text-muted-foreground/50">Analysis</span>
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Status Indicator */}
            <div className={cx(
              "hidden md:flex flex-col items-end px-6 py-2 border-r border-border/40 mr-2",
              getGoalTheme(metrics.goal)
            )}>
              <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Active Protocol</span>
              <span className="text-sm font-black uppercase tracking-tighter flex items-center gap-1">
                {metrics.goal === 'cut' ? 'Fat Loss' : metrics.goal === 'bulk' ? 'Hypertrophy' : 'Recomposition'}
                <ShieldCheck size={14} />
              </span>
            </div>

            {/* Settings Trigger */}
            <button 
              onClick={() => setIsModalOpen(true)}
              className="group relative flex items-center gap-2 px-5 py-3 bg-foreground text-background rounded-2xl hover:bg-accent hover:text-black transition-all duration-300 font-black uppercase tracking-widest text-[10px] overflow-hidden"
            >
              <Settings size={16} className="group-hover:rotate-90 transition-transform duration-500" />
              <span className="relative z-10">Recalibrate</span>
            </button>
          </div>
        </div>

        {/* 2. DATA GRID SECTION */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: BMI & METABOLIC (1/3 size) */}
          <div className="lg:col-span-4 w-full">
            <BmiGaugeCard analysis={analysis} />
            
            {/* Kiçik Taktiki Məlumat Paneli */}
            <div className="mt-6 p-5 rounded-2xl bg-muted/20 border border-border/40 flex items-center justify-between">
               <div className="flex items-center gap-3">
                  <div className="p-2 bg-background rounded-lg border border-border/50">
                    <Target size={14} className="text-muted-foreground" />
                  </div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    Structural Integrity: <span className="text-foreground ml-1">Verified</span>
                  </p>
               </div>
               <div className="w-2 h-2 rounded-full bg-accent animate-pulse shadow-[0_0_8px_#D4F458]" />
            </div>
          </div>

          {/* RIGHT COLUMN: CALORIES & MACROS (2/3 size) */}
          <div className="lg:col-span-8 space-y-8 w-full">
            <CalorieTargetCard />
            <MacroSplitCard />
          </div>
        </div>

      </div>

      {/* 3. MODAL SECTION */}
      <UpdateMetricsModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />

      {/* 4. FOOTER STATUS */}
      <div className="mt-6 flex items-center justify-between px-4 text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em] italic">
        <span>ApexPro Core v1.0 // Real-Time Biometric Sync Active</span>
        <span className="flex items-center gap-1">
          Last Sync: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
};