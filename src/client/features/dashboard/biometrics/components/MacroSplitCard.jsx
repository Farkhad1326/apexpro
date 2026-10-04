import React from "react";
import { Beef, Wheat, Droplets, PieChart } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";
import { useBiometrics } from "@/client/features/dashboard/biometrics/model/BiometricsContext";

export const MacroSplitCard = () => {
  const { analysis } = useBiometrics();
  const { protein, carbs, fat } = analysis.macros;

  // Qramları kaloriyə çeviririk (Zülal=4, Karb=4, Yağ=9)
  const proteinCals = protein * 4;
  const carbsCals = carbs * 4;
  const fatCals = fat * 9;
  const totalCals = proteinCals + carbsCals + fatCals;

  // Hər makronun ümumi kaloridəki faizini tapırıq (Barların uzunluğu üçün)
  const getPercent = (cals) => Math.round((cals / totalCals) * 100) || 0;

  const macrosConfig = [
    {
      id: "protein",
      label: "Protein",
      subLabel: "Muscle Synthesis",
      grams: protein,
      percent: getPercent(proteinCals),
      icon: Beef,
      color: "text-red-500",
      bg: "bg-red-500",
      glow: "shadow-[0_0_15px_rgba(239,68,68,0.4)]",
      lightBg: "bg-red-500/10",
      borderColor: "border-red-500/30"
    },
    {
      id: "carbs",
      label: "Carbs",
      subLabel: "Primary Energy",
      grams: carbs,
      percent: getPercent(carbsCals),
      icon: Wheat,
      color: "text-blue-400",
      bg: "bg-blue-400",
      glow: "shadow-[0_0_15px_rgba(96,165,250,0.4)]",
      lightBg: "bg-blue-400/10",
      borderColor: "border-blue-400/30"
    },
    {
      id: "fat",
      label: "Fats",
      subLabel: "Hormonal Balance",
      grams: fat,
      percent: getPercent(fatCals),
      icon: Droplets,
      color: "text-yellow-400",
      bg: "bg-yellow-400",
      glow: "shadow-[0_0_15px_rgba(250,204,21,0.4)]",
      lightBg: "bg-yellow-400/10",
      borderColor: "border-yellow-400/30"
    }
  ];

  return (
    <div className="bg-card/20 p-6 rounded-3xl border border-border/50 backdrop-blur-md">
      
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <PieChart size={14} className="text-accent" />
          Macronutrient Split
        </h3>
        <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
          Scientific Distribution
        </span>
      </div>

      <div className="space-y-5">
        {macrosConfig.map((macro) => {
          const Icon = macro.icon;
          return (
            <div key={macro.id} className="relative">
              
              {/* Info Row */}
              <div className="flex items-end justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className={cx("p-2 rounded-lg border", macro.lightBg, macro.borderColor)}>
                    <Icon size={16} className={macro.color} />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-foreground">
                      {macro.label}
                    </p>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                      {macro.subLabel}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <span className="text-xl font-black italic tracking-tighter text-foreground mr-1">
                    {macro.grams}
                  </span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">g</span>
                </div>
              </div>

              {/* Tactical Progress Bar */}
              <div className="w-full h-1.5 bg-background/80 rounded-full overflow-hidden flex items-center">
                <div 
                  className={cx("h-full rounded-full transition-all duration-1000", macro.bg, macro.glow)}
                  style={{ width: `${macro.percent}%` }}
                />
              </div>
              
            </div>
          );
        })}
      </div>

      {/* Stacked Bar (All-in-one visual) */}
      <div className="mt-8 pt-6 border-t border-border/40">
        <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-3 text-center">
          Total Caloric Composition
        </p>
        <div className="w-full h-3 bg-background rounded-full overflow-hidden flex shadow-inner">
          {macrosConfig.map(macro => (
            <div 
              key={`${macro.id}-stacked`}
              className={cx("h-full transition-all duration-1000 border-r border-background/50 last:border-0", macro.bg)}
              style={{ width: `${macro.percent}%` }}
              title={`${macro.label}: ${macro.percent}%`}
            />
          ))}
        </div>
        <div className="flex justify-between mt-2 px-1">
          {macrosConfig.map(macro => (
            <span key={`${macro.id}-pct`} className={cx("text-[9px] font-black", macro.color)}>
              {macro.percent}%
            </span>
          ))}
        </div>
      </div>

    </div>
  );
};