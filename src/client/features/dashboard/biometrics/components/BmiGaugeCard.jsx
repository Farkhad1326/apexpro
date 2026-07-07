import React from "react";
import { Activity, HeartPulse } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

export const BmiGaugeCard = ({ analysis }) => {
  // BMI şkalası üçün faiz hesablama (15-dən 40-a qədər bir limit götürürük)
  const minBmi = 15;
  const maxBmi = 40;
  const percentage = Math.min(Math.max(((analysis.bmi - minBmi) / (maxBmi - minBmi)) * 100, 0), 100);

  // Statusa uyğun taktiki rənglər
  const getStatusStyle = (status) => {
    switch (status) {
      case "Underweight":
        return { text: "text-blue-400", bg: "bg-blue-400", border: "border-blue-400/30", glow: "shadow-[0_0_15px_rgba(96,165,250,0.4)]" };
      case "Normal":
        return { text: "text-accent", bg: "bg-accent", border: "border-accent/30", glow: "shadow-[0_0_15px_rgba(202,255,0,0.4)]" };
      case "Overweight":
        return { text: "text-yellow-400", bg: "bg-yellow-400", border: "border-yellow-400/30", glow: "shadow-[0_0_15px_rgba(250,204,21,0.4)]" };
      case "Obese":
        return { text: "text-red-500", bg: "bg-red-500", border: "border-red-500/30", glow: "shadow-[0_0_15px_rgba(239,68,68,0.4)]" };
      default:
        return { text: "text-muted-foreground", bg: "bg-muted-foreground", border: "border-border", glow: "" };
    }
  };

  const style = getStatusStyle(analysis.bmiStatus);

  return (
    <div className={cx("bg-card/20 p-6 rounded-3xl border backdrop-blur-md transition-all", style.border)}>
      
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <Activity size={14} className={style.text} />
          Body Mass Index
        </h3>
        <span className={cx("px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border bg-background/50", style.text, style.border)}>
          {analysis.bmiStatus}
        </span>
      </div>

      {/* Main BMI Display */}
      <div className="mb-8 text-center">
        <div className={cx("text-6xl font-black italic tracking-tighter mb-2", style.text, style.glow)}>
          {analysis.bmi}
        </div>
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Kg/m²</p>
      </div>

      {/* Taktiki Gauge Bar */}
      <div className="mb-8">
        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden flex">
           {/* Şkalanın arxa fon rəngləri (Tehlikə zonaları) */}
           <div className="h-full w-[25%] bg-blue-500/20" /> {/* < 18.5 */}
           <div className="h-full w-[35%] bg-accent/20" />     {/* 18.5 - 24.9 */}
           <div className="h-full w-[20%] bg-yellow-500/20" /> {/* 25 - 29.9 */}
           <div className="h-full w-[20%] bg-red-500/20" />    {/* 30+ */}
        </div>
        
        {/* Pointer (Göstərici ox) */}
        <div className="relative w-full h-2 mt-1">
          <div 
            className="absolute top-0 w-2 h-2 -ml-1 rotate-45"
            style={{ 
              left: `${percentage}%`,
              backgroundColor: style.bg === 'bg-accent' ? '#D4F458' : style.bg.replace('bg-', '') // Sadə rəng tətbiqi
            }}
          >
            <div className={cx("w-full h-full", style.bg, style.glow)} />
          </div>
        </div>
      </div>

      {/* BMR (Basal Metabolic Rate) Sub-Data */}
      <div className="pt-5 border-t border-border/40 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-muted rounded-lg text-muted-foreground">
            <HeartPulse size={14} />
          </div>
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Resting BMR</p>
            <p className="text-sm font-black text-foreground">{analysis.bmr} <span className="text-[9px] text-muted-foreground">KCAL</span></p>
          </div>
        </div>
      </div>

    </div>
  );
};