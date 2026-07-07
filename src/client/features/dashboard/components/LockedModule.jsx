import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Lock, Zap } from "lucide-react";
import { Button } from "@/shared/ui/shared/button";

const LockedModule = ({ children, title, description }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="relative w-full min-h-[70vh] rounded-[2rem] overflow-hidden border border-border/20 bg-background flex items-center justify-center">
      
      {/* 1. BLURRED BACKGROUND CONTENT (Daxil olan əsl səhifə) */}
      <div className="absolute inset-0 blur-[8px] opacity-20 pointer-events-none select-none grayscale-[50%] overflow-hidden transition-all duration-1000">
        {children}
      </div>

      {/* 2. OVERLAY CONTENT (Qarmaq) */}
      <div className="relative z-10 flex flex-col items-center justify-center p-8 text-center max-w-lg animate-in fade-in zoom-in-95 duration-700">
        
        <div className="w-24 h-24 bg-accent/10 border border-accent/20 rounded-full flex items-center justify-center mb-8 shadow-[0_0_40px_rgba(202,255,0,0.15)] relative">
          <Lock size={40} className="text-accent relative z-10" />
          <div className="absolute inset-0 border-t-2 border-accent rounded-full animate-spin duration-3000" />
        </div>
        
        <h2 className="text-3xl md:text-4xl font-black italic uppercase tracking-tighter text-foreground mb-4">
          {title || "Clearance Required"}
        </h2>
        
        <p className="text-muted-foreground text-xs md:text-sm font-bold uppercase tracking-widest mx-auto mb-10 leading-relaxed">
          {description || "Bu modul yalnız Elite statuslu atletlər üçündür. Taktiki qidalanma və inkişaf izləyici sistemlərin kilidini açın."}
        </p>

        <Button 
          onClick={() => navigate("/membership")}
          className="h-16 px-10 bg-accent text-accent-foreground hover:bg-accent/90 font-black uppercase tracking-[0.2em] text-xs transition-all rounded-xl shadow-[0_0_30px_rgba(202,255,0,0.2)] hover:scale-105 group"
        >
          <Zap size={18} className="mr-2 group-hover:animate-pulse" />
          {t("dashboard.lock.upgrade_btn", "Unlock Elite Access")}
        </Button>
      </div>
      
    </div>
  );
};

export default LockedModule;