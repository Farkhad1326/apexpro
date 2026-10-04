import React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Lock, Zap, ArrowRight, Dna } from "lucide-react";
import { Button } from "@/shared/ui/shadcn/button";
import { useAssessment } from "@/client/features/assessment/model/AssessmentContext";

export const TeaserResult = () => {
  const navigate = useNavigate();
  const { data } = useAssessment();
  
  // Real BMI Hesablaması
  const heightM = (data.height || 180) / 100;
  const bmi = ((data.weight || 85) / (heightM * heightM)).toFixed(1);

  // Seçilmiş əzələləri formatlamaq (Məs: chest, lats -> Chest, Lats)
  const formattedRegions = data.targetRegions && data.targetRegions.length > 0 
    ? data.targetRegions.map(r => r.charAt(0).toUpperCase() + r.slice(1).replace('_front', '')).join(", ")
    : "Full Body Foundation";

  return (
    <div className="animate-in zoom-in-95 duration-700 max-w-5xl mx-auto w-full">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center p-4 bg-accent/10 rounded-full mb-6 shadow-[0_0_30px_rgba(202,255,0,0.2)]">
          <Dna size={36} className="text-accent animate-pulse" />
        </div>
        <h2 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter text-foreground mb-4">
          Protocol <span className="text-accent">Synthesized</span>
        </h2>
        <p className="text-muted-foreground font-bold uppercase tracking-widest text-[10px] md:text-xs">
          Your biometric profile is ready. Choose your operational clearance.
        </p>
      </div>

      {/* Real Data Exposed (İstifadəçiyə sübut edirik ki, datası analiz edilib) */}
      <div className="flex justify-center gap-8 md:gap-16 mb-12 pb-10 border-b border-border/40">
        <div className="text-center">
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-2">Calculated BMI</p>
          <p className="text-4xl md:text-5xl font-black italic text-foreground">{bmi}</p>
        </div>
        <div className="w-px bg-border/40" />
        <div className="text-center">
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-2">Target Focus</p>
          <p className="text-lg md:text-2xl font-black uppercase tracking-widest text-accent mt-2 md:mt-4">
            {formattedRegions}
          </p>
        </div>
      </div>

      {/* QƏRAR BLOKU: FREE vs ELITE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        
        {/* FREE CARD */}
        <div className="p-8 md:p-10 rounded-[2rem] border border-border/40 bg-card/20 flex flex-col justify-between backdrop-blur-sm transition-colors hover:border-border/80">
          <div>
            <div className="flex items-center gap-2 mb-4">
               <ShieldCheck size={20} className="text-muted-foreground" />
               <h3 className="text-xl font-black uppercase italic text-muted-foreground">Standard Operative</h3>
            </div>
            <p className="text-sm text-foreground/60 font-medium mb-8 leading-relaxed">
              Daha əvvəl qeydiyyatdan keçmisinizsə daxil olun, yoxsa yeni hesab yaradın. Şəxsi AI planları, taktiki diet və inkişaf izləyicisi <span className="font-bold text-foreground">kilidli qalacaq</span>.
            </p>
          </div>
          <Button 
            variant="outline"
            onClick={() => navigate("/auth?mode=signup")}
            className="w-full h-14 border-border/50 text-foreground hover:bg-muted font-black uppercase tracking-[0.2em] text-[10px] rounded-xl"
          >
            Continue as Free
          </Button>
        </div>

        {/* ELITE CARD (The Pitch) */}
        <div className="p-8 md:p-10 rounded-[2rem] border border-accent/50 bg-accent/5 shadow-[0_0_40px_rgba(202,255,0,0.1)] flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 opacity-10 group-hover:opacity-20 transition-opacity duration-500 group-hover:rotate-12">
             <Zap size={150} />
          </div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
               <Zap size={20} className="text-accent" />
               <h3 className="text-xl font-black uppercase italic text-accent">Apex Elite</h3>
            </div>
            <p className="text-sm text-foreground/90 font-bold mb-8 leading-relaxed">
              Məlumatlarınıza əsasən qurulmuş şəxsi <span className="text-accent">Taktiki Diet</span> planını, xüsusi <span className="text-accent">[{formattedRegions}]</span> məşqlərini və Tracker modulunu dərhal aktivləşdirin.
            </p>
          </div>
          
          <Button 
            onClick={() => navigate("/membership")}
            className="w-full h-16 bg-accent text-black hover:bg-accent/90 font-black uppercase tracking-[0.2em] text-xs transition-all shadow-xl shadow-accent/20 hover:scale-[1.02] relative z-10 rounded-xl"
          >
            Unlock Elite Access <ArrowRight size={18} className="ml-2" />
          </Button>
        </div>

      </div>
    </div>
  );
};