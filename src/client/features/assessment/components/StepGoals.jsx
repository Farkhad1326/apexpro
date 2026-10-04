import React from "react";
import { useTranslation } from "react-i18next";
import { Target, Dumbbell, ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/shadcn/button";
import { cx } from "@/client/features/store/lib/helpers";
import { useAssessment } from "@/client/features/assessment/model/AssessmentContext"; // ✅ Context importu

export const StepGoals = () => {
  const { t } = useTranslation();
  const { data, updateData, nextStep, prevStep } = useAssessment(); // ✅ Context-dən data çəkirik

  return (
    <div className="animate-in fade-in slide-in-from-right-8 duration-500 max-w-xl mx-auto w-full">
      <div className="text-center mb-10">
        <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-foreground mb-4">
          Define <span className="text-accent">Objective</span>
        </h2>
        <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">
          Establish mission parameters.
        </p>
      </div>

      <div className="space-y-8 bg-card/30 p-8 md:p-10 border border-border/50 rounded-3xl backdrop-blur-xl shadow-xl">
        {/* Goal Selection */}
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Primary Goal</label>
          <div className="grid grid-cols-1 gap-3">
            {[
              { id: 'cut', label: 'Fat Loss & Definition' },
              { id: 'bulk', label: 'Hypertrophy & Mass' },
              { id: 'recomp', label: 'Athletic Recomposition' }
            ].map(goal => (
              <button
                key={goal.id}
                onClick={() => updateData({ goal: goal.id })}
                className={cx(
                  "py-5 px-6 rounded-xl border-2 text-left font-black uppercase tracking-widest text-xs transition-all flex justify-between items-center",
                  data.goal === goal.id 
                    ? "border-accent bg-accent/10 text-foreground" 
                    : "border-border/50 text-muted-foreground hover:border-accent/50 hover:bg-white/5"
                )}
              >
                {goal.label}
                {data.goal === goal.id && <Target size={16} className="text-accent" />}
              </button>
            ))}
          </div>
        </div>

        {/* Location Selection */}
        <div className="space-y-4">
          <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Training Environment</label>
          <div className="grid grid-cols-2 gap-4">
            {['Gym', 'Home'].map(loc => (
              <button
                key={loc}
                onClick={() => updateData({ location: loc })}
                className={cx(
                  "py-4 rounded-xl border-2 font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2",
                  data.location === loc 
                    ? "border-accent bg-accent/10 text-foreground" 
                    : "border-border/50 text-muted-foreground hover:border-accent/50"
                )}
              >
                <Dumbbell size={14} /> {loc}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-4 pt-4">
          <Button 
            variant="outline" 
            onClick={prevStep}
            className="h-16 px-6 border-border/50 hover:bg-white/5 font-black uppercase"
          >
            <ArrowLeft size={18} />
          </Button>
          <Button 
            onClick={nextStep} 
            disabled={!data.goal || !data.location}
            className="flex-1 h-16 bg-foreground text-background hover:bg-accent hover:text-accent-foreground font-black uppercase tracking-[0.2em] text-sm transition-all rounded-xl disabled:opacity-50"
          >
            Select Regions <ArrowRight className="ml-2" size={18} />
          </Button>
        </div>
      </div>
    </div>
  );
};