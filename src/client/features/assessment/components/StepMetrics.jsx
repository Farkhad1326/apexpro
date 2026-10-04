import React from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { Button } from "@/shared/ui/shadcn/button";
import { Input } from "@/shared/ui/shadcn/input";
import { cx } from "@/client/features/store/lib/helpers";
import { useAssessment } from "@/client/features/assessment/model/AssessmentContext"; // ✅ Context importu

export const StepMetrics = () => {
  const { t } = useTranslation();
  const { data, updateData, nextStep } = useAssessment(); // ✅ Context-dən data çəkirik

  return (
    <div className="animate-in fade-in slide-in-from-right-8 duration-500 max-w-xl mx-auto w-full">
      <div className="text-center mb-10">
        <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-foreground mb-4">
          Initialize <span className="text-accent">Metrics</span>
        </h2>
        <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">
          Input biological data for protocol calibration.
        </p>
      </div>

      <div className="space-y-8 bg-card/30 p-8 md:p-10 border border-border/50 rounded-3xl backdrop-blur-xl shadow-xl">
        {/* Gender Selection */}
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Biological Sex</label>
          <div className="grid grid-cols-2 gap-4">
            {['Male', 'Female'].map(gender => (
              <button
                key={gender}
                onClick={() => updateData({ gender })}
                className={cx(
                  "py-4 rounded-xl border-2 font-black uppercase tracking-widest text-xs transition-all",
                  data.gender === gender 
                    ? "border-accent bg-accent/10 text-foreground" 
                    : "border-border/50 text-muted-foreground hover:border-accent/50"
                )}
              >
                {gender}
              </button>
            ))}
          </div>
        </div>

        {/* Height & Weight Inputs */}
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Height (cm)</label>
            <Input 
              type="number" 
              placeholder="180"
              value={data.height}
              onChange={(e) => updateData({ height: e.target.value })}
              className="h-16 text-2xl font-black italic text-center bg-background/50 border-border/50 focus-visible:border-accent rounded-xl"
            />
          </div>
          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Weight (kg)</label>
            <Input 
              type="number" 
              placeholder="85"
              value={data.weight}
              onChange={(e) => updateData({ weight: e.target.value })}
              className="h-16 text-2xl font-black italic text-center bg-background/50 border-border/50 focus-visible:border-accent rounded-xl"
            />
          </div>
        </div>

        <Button 
          onClick={nextStep} 
          disabled={!data.gender || !data.height || !data.weight}
          className="w-full h-16 mt-8 bg-foreground text-background hover:bg-accent hover:text-accent-foreground font-black uppercase tracking-[0.2em] text-sm transition-all rounded-xl disabled:opacity-50"
        >
          Confirm Metrics <ArrowRight className="ml-2" size={18} />
        </Button>
      </div>
    </div>
  );
};