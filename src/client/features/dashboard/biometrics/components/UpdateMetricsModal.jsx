import React, { useState } from "react";
import { X, Save, RefreshCw, ChevronRight } from "lucide-react";
import { Button } from "@/shared/ui/shadcn/button";
import { Input } from "@/shared/ui/shadcn/input";
import { useBiometrics } from "@/client/features/dashboard/biometrics/model/BiometricsContext";
import { cx } from "@/client/features/store/lib/helpers";

export const UpdateMetricsModal = ({ isOpen, onClose }) => {
  const { metrics, updateMetrics } = useBiometrics();
  const [formData, setFormData] = useState({ ...metrics });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMetrics(formData);
    onClose();
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-background/80 backdrop-blur-xl animate-in fade-in duration-300">
      
      {/* Modal Container */}
      <div className="relative w-full max-w-2xl bg-card border border-border/50 rounded-[2.5rem] shadow-2xl overflow-hidden shadow-accent/5">
        
        {/* Header */}
        <div className="p-8 border-b border-border/40 flex items-center justify-between bg-muted/30">
          <div>
            <h2 className="text-2xl font-black italic uppercase tracking-tighter text-foreground">
              Protocol <span className="text-accent">Adjustment</span>
            </h2>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
              Modify operational parameters for recalibration.
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-background rounded-full transition-colors text-muted-foreground hover:text-foreground"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          
          {/* Physical Data Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Age</label>
              <Input 
                type="number"
                value={formData.age}
                onChange={(e) => handleChange("age", Number(e.target.value))}
                className="h-14 bg-background/50 border-border/50 font-black italic text-lg"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Height (cm)</label>
              <Input 
                type="number"
                value={formData.height}
                onChange={(e) => handleChange("height", Number(e.target.value))}
                className="h-14 bg-background/50 border-border/50 font-black italic text-lg"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Weight (kg)</label>
              <Input 
                type="number"
                value={formData.weight}
                onChange={(e) => handleChange("weight", Number(e.target.value))}
                className="h-14 bg-background/50 border-border/50 font-black italic text-lg"
              />
            </div>
          </div>

          {/* Goal & Activity Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Goal Selector */}
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Mission Objective</label>
              <div className="space-y-2">
                {['cut', 'recomp', 'bulk'].map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => handleChange("goal", goal)}
                    className={cx(
                      "w-full p-4 rounded-xl border-2 text-left transition-all flex items-center justify-between group",
                      formData.goal === goal 
                        ? "border-accent bg-accent/5 text-foreground" 
                        : "border-border/40 text-muted-foreground hover:border-border"
                    )}
                  >
                    <span className="text-xs font-black uppercase tracking-widest">
                      {goal === 'cut' ? 'Fat Loss' : goal === 'bulk' ? 'Hypertrophy' : 'Athletic Recomp'}
                    </span>
                    <ChevronRight size={14} className={cx("transition-transform", formData.goal === goal ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0")} />
                  </button>
                ))}
              </div>
            </div>

            {/* Activity Level Selector */}
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Activity Intensity</label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { id: 'sedentary', label: 'Passive' },
                  { id: 'moderate', label: 'Moderate' },
                  { id: 'active', label: 'High Intensity' }
                ].map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => handleChange("activity", act.id)}
                    className={cx(
                      "p-4 rounded-xl border-2 text-center transition-all text-[10px] font-black uppercase tracking-widest",
                      formData.activity === act.id 
                        ? "border-accent bg-accent text-black shadow-lg shadow-accent/20" 
                        : "border-border/40 text-muted-foreground hover:border-border"
                    )}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="pt-6 border-t border-border/40 flex gap-4">
            <Button 
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 h-14 border-border/50 font-black uppercase tracking-widest text-xs rounded-xl"
            >
              Abort
            </Button>
            <Button 
              type="submit"
              className="flex-[2] h-14 bg-accent text-black hover:bg-accent/90 font-black uppercase tracking-widest text-xs rounded-xl shadow-xl shadow-accent/10 group"
            >
              <RefreshCw size={16} className="mr-2 group-hover:rotate-180 transition-transform duration-700" />
              Apply Recalibration
            </Button>
          </div>

        </form>

      </div>
    </div>
  );
};