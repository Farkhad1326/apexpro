import React, { useState } from "react";
import { ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/shared/ui/shadcn/button";
import { cx } from "@/client/features/store/lib/helpers";
import { useAssessment } from "@/client/features/assessment/model/AssessmentContext";

import AthleteFront from "@/shared/assets/images/target-athletes/athlete-anterior.png";
import AthleteBack from "@/shared/assets/images/target-athletes/athlete-posterior.png";

const regions = {
  front: [
    { id: "chest", label: "Chest", position: "top-[22%] left-[10%]", lineDir: "right" },
    { id: "shoulders_front", label: "Shoulders", position: "top-[18%] right-[8%]", lineDir: "left" },
    { id: "biceps", label: "Arms", position: "top-[32%] left-[2%]", lineDir: "right" },
    { id: "core", label: "Core & Abs", position: "top-[40%] right-[5%]", lineDir: "left" },
    { id: "quads", label: "Quadriceps", position: "top-[65%] left-[10%]", lineDir: "right" },
  ],
  back: [
    { id: "traps", label: "Upper Back", position: "top-[15%] left-[5%]", lineDir: "right" },
    { id: "lats", label: "Lats (Width)", position: "top-[28%] right-[8%]", lineDir: "left" },
    { id: "triceps", label: "Triceps", position: "top-[32%] left-[2%]", lineDir: "right" },
    { id: "glutes", label: "Glutes", position: "top-[52%] right-[5%]", lineDir: "left" },
    { id: "hamstrings", label: "Hamstrings", position: "top-[72%] left-[10%]", lineDir: "right" },
  ]
};

export const StepTargetRegion = () => {
  const { data, updateData, nextStep, prevStep } = useAssessment();
  const [view, setView] = useState("front"); 

  const toggleRegion = (id) => {
    const current = data.targetRegions || [];
    if (current.includes(id)) {
      updateData({ targetRegions: current.filter(r => r !== id) });
    } else {
      if (current.length < 3) { 
        updateData({ targetRegions: [...current, id] });
      }
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-8 duration-500 max-w-4xl mx-auto w-full">
      {/* Header Hissəsi (Dəyişməyib) */}
      <div className="text-center mb-10">
        <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-foreground mb-4">
          Target <span className="text-accent">Clearance</span>
        </h2>
        <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">
          Select priority zones for tactical enhancement. (Max 3)
        </p>
      </div>

      {/* Switcher Toggle (Dəyişməyib) */}
      <div className="flex justify-center mb-8">
        <div className="bg-muted/50 p-1.5 rounded-2xl inline-flex border border-border/50">
          {["front", "back"].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cx(
                "px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                view === v ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v === "front" ? "Anterior" : "Posterior"}
            </button>
          ))}
        </div>
      </div>

      {/* Main Interaction Area */}
      <div className="relative w-full h-[650px] bg-card/20 rounded-[3rem] border border-border/50 flex items-center justify-center overflow-hidden mb-8 shadow-2xl backdrop-blur-sm">
        
        {/* Athlete Images */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-10">
          <img 
            src={view === "front" ? AthleteFront : AthleteBack} 
            alt="Athlete Analysis" 
            className="h-full object-contain animate-in fade-in zoom-in-95 duration-500 drop-shadow-[0_0_30px_rgba(202,255,0,0.1)]"
          />
        </div>

        {/* Dynamic Target Callouts */}
        {regions[view].map((region) => {
          const isSelected = data.targetRegions?.includes(region.id);
          
          return (
            <div key={region.id} className={cx("absolute z-20 flex items-center", region.position)}>
              
              {/* Callout Line - Solda olanlar üçün sağa, sağda olanlar üçün sola uzanır */}
              {region.lineDir === "right" && (
                <div className="flex items-center">
                   <button
                    onClick={() => toggleRegion(region.id)}
                    className={cx(
                      "flex items-center gap-2 px-4 py-2 rounded-xl border-2 backdrop-blur-xl transition-all font-black uppercase tracking-widest text-[9px] whitespace-nowrap",
                      isSelected ? "border-accent bg-accent/20 text-foreground scale-110 shadow-lg shadow-accent/20" : "border-border/60 bg-background/80 text-muted-foreground hover:border-accent/50"
                    )}
                  >
                    {isSelected && <CheckCircle2 size={12} className="text-accent" />}
                    {region.label}
                  </button>
                  {/* Taktiki xətt */}
                  <div className={cx("h-[1px] w-8 md:w-16 bg-gradient-to-r from-accent to-transparent origin-left transition-transform", isSelected ? "scale-x-110 opacity-100" : "opacity-30")} />
                  <div className={cx("w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_#D4F458]", isSelected ? "opacity-100" : "opacity-30")} />
                </div>
              )}

              {region.lineDir === "left" && (
                <div className="flex items-center">
                  <div className={cx("w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_#D4F458]", isSelected ? "opacity-100" : "opacity-30")} />
                  <div className={cx("h-[1px] w-8 md:w-16 bg-gradient-to-l from-accent to-transparent origin-right transition-transform", isSelected ? "scale-x-110 opacity-100" : "opacity-30")} />
                  <button
                    onClick={() => toggleRegion(region.id)}
                    className={cx(
                      "flex items-center gap-2 px-4 py-2 rounded-xl border-2 backdrop-blur-xl transition-all font-black uppercase tracking-widest text-[9px] whitespace-nowrap",
                      isSelected ? "border-accent bg-accent/20 text-foreground scale-110 shadow-lg shadow-accent/20" : "border-border/60 bg-background/80 text-muted-foreground hover:border-accent/50"
                    )}
                  >
                    {region.label}
                    {isSelected && <CheckCircle2 size={12} className="text-accent" />}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Navigation (Dəyişməyib) */}
      <div className="flex gap-4 max-w-xl mx-auto">
        <Button variant="outline" onClick={prevStep} className="h-16 px-8 border-border/50 hover:bg-white/5 font-black uppercase rounded-2xl">
          <ArrowLeft size={20} />
        </Button>
        <Button 
          onClick={nextStep} 
          disabled={!data.targetRegions || data.targetRegions.length === 0}
          className="flex-1 h-16 bg-foreground text-background hover:bg-accent hover:text-accent-foreground font-black uppercase tracking-[0.2em] text-sm transition-all rounded-2xl shadow-xl disabled:opacity-50"
        >
          Synthesize Data <ArrowRight className="ml-2" size={20} />
        </Button>
      </div>
    </div>
  );
};