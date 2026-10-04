import React from "react";
import { Flame, Target, TrendingDown, TrendingUp, Activity } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";
import { useBiometrics } from "@/client/features/dashboard/biometrics/model/BiometricsContext";

export const CalorieTargetCard = () => {
  const { analysis, metrics } = useBiometrics();
  const { goal } = metrics;

  // Hədəfə uyğun dizayn və ikonların dinamik təyini
  const getGoalConfig = (currentGoal) => {
    switch (currentGoal) {
      case "cut":
        return { 
          label: "Fat Loss (Deficit)", 
          icon: TrendingDown, 
          color: "text-blue-400", 
          bg: "bg-blue-400/10",
          border: "border-blue-400/30",
          diffText: "-500 KCAL"
        };
      case "bulk":
        return { 
          label: "Hypertrophy (Surplus)", 
          icon: TrendingUp, 
          color: "text-red-500", 
          bg: "bg-red-500/10",
          border: "border-red-500/30",
          diffText: "+500 KCAL"
        };
      case "recomp":
        return { 
          label: "Recomposition", 
          icon: Activity, 
          color: "text-accent", 
          bg: "bg-accent/10",
          border: "border-accent/30",
          diffText: "-200 KCAL"
        };
      default:
        return { 
          label: "Maintenance", 
          icon: Target, 
          color: "text-muted-foreground", 
          bg: "bg-muted",
          border: "border-border",
          diffText: "0 KCAL"
        };
    }
  };

  const config = getGoalConfig(goal);
  const GoalIcon = config.icon;

  return (
    <div className="bg-card/20 p-6 rounded-3xl border border-border/50 backdrop-blur-md relative overflow-hidden group">
      
      {/* Background Glow Effect */}
      <div className="absolute -right-10 -top-10 w-40 h-40 bg-accent/5 blur-[50px] rounded-full pointer-events-none group-hover:bg-accent/10 transition-colors duration-500" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <Flame size={14} className="text-accent" />
          Daily Target Intake
        </h3>
        
        {/* Dynamic Goal Badge */}
        <div className={cx("flex items-center gap-1.5 px-3 py-1.5 rounded-lg border", config.bg, config.border)}>
          <GoalIcon size={12} className={config.color} />
          <span className={cx("text-[9px] font-black uppercase tracking-widest", config.color)}>
            {config.label}
          </span>
        </div>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-end justify-between gap-6">
        
        {/* Main Target Calories */}
        <div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-6xl md:text-7xl font-black italic tracking-tighter text-foreground drop-shadow-[0_0_20px_rgba(202,255,0,0.1)]">
              {analysis.calories}
            </span>
            <span className="text-sm font-bold text-accent uppercase tracking-widest">Kcal</span>
          </div>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
            Recommended Daily Allowance
          </p>
        </div>

        {/* Math Breakdown (TDEE vs Target) */}
        <div className="flex flex-row md:flex-col gap-4 md:gap-2 text-right">
          <div className="bg-background/50 px-4 py-2 rounded-xl border border-border/50">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-1">Base TDEE</p>
            <p className="text-sm font-black text-foreground">{analysis.tdee}</p>
          </div>
          
          <div className={cx("px-4 py-2 rounded-xl border", config.bg, config.border)}>
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-1">Adjustment</p>
            <p className={cx("text-sm font-black", config.color)}>{config.diffText}</p>
          </div>
        </div>

      </div>

    </div>
  );
};