import React, { useState, useEffect } from "react";
import { Cpu } from "lucide-react";
import { useAssessment } from "@/client/features/assessment/model/AssessmentContext";

export const StepLoader = () => {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Analyzing biometrics...");
  const { nextStep } = useAssessment();

  useEffect(() => {
    let timeouts = [];

    const intervals = [
      { p: 25, msg: "Calculating metabolic rate...", time: 800 },
      { p: 55, msg: "Evaluating structural parameters...", time: 1600 },
      { p: 85, msg: "Synthesizing Elite Protocol...", time: 2400 },
      { p: 100, msg: "Protocol Ready.", time: 3200 }
    ];

    intervals.forEach(({ p, msg, time }) => {
      const t1 = setTimeout(() => {
        setProgress(p);
        setStatus(msg);
        
        // 100% olanda yalnız 1 dəfə nextStep çağırılması üçün zəmanət
        if (p === 100) {
          const t2 = setTimeout(() => {
            nextStep();
          }, 500);
          timeouts.push(t2);
        }
      }, time);
      
      timeouts.push(t1);
    });

    // Taktiki Təmizləmə: Komponent unmount olanda (və ya Strict Mode 2ci dəfə çağıranda) köhnə timerləri məhv edir
    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, []); // <-- Empty array is critical here!

  return (
    <div className="animate-in fade-in duration-500 max-w-md mx-auto w-full text-center flex flex-col items-center justify-center py-20">
      <Cpu size={64} className="text-accent animate-pulse mb-8" />
      <h2 className="text-2xl font-black italic uppercase tracking-tighter text-foreground mb-4">
        System Processing
      </h2>
      <p className="text-muted-foreground font-mono text-xs uppercase tracking-[0.3em] mb-10 h-4">
        {status}
      </p>
      
      {/* Progress Bar */}
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full bg-accent transition-all duration-500 ease-out shadow-[0_0_15px_rgba(202,255,0,0.5)]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-accent font-black mt-4 font-mono">{progress}%</p>
    </div>
  );
};