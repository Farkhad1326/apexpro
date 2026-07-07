import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldCheck, ShieldAlert, Crown, XCircle, Zap, AlertTriangle } from "lucide-react";
import useMembership from "@/client/features/membership/model/useMembership";
import { Button } from "@/shared/ui/shared/button";
import { cx } from "@/client/features/store/lib/helpers";

const MembershipManager = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isElite, membership, cancel } = useMembership();
  const [isCanceling, setIsCanceling] = useState(false);

  // Ləğv etmə əməliyyatı
  const handleCancel = async () => {
    if (window.confirm("Elite statusunu ləğv etmək istədiyinizdən əminsiniz? Bütün taktiki məlumatlara giriş bağlanacaq.")) {
      setIsCanceling(true);
      await cancel();
      setIsCanceling(false);
    }
  };

  return (
    <div className="w-full bg-card/20 border border-border/50 rounded-[2rem] p-8 md:p-10 backdrop-blur-md relative overflow-hidden">
      {/* Arxa plan deko */}
      <div className={cx(
        "absolute -right-20 -top-20 w-64 h-64 rounded-full blur-[80px] pointer-events-none opacity-20 transition-colors duration-1000",
        isElite ? "bg-accent" : "bg-muted-foreground"
      )} />

      <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start md:items-center justify-between border-b border-border/50 pb-8 mb-8">
        <div>
          <h3 className="text-2xl font-black uppercase italic tracking-tighter text-foreground mb-2">
            Clearance Level
          </h3>
          <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest">
            Manage your operational access and billing.
          </p>
        </div>

        {/* Status Badge */}
        <div className={cx(
          "px-5 py-2.5 rounded-xl border flex items-center gap-2",
          isElite 
            ? "bg-accent/10 border-accent/30 text-accent shadow-[0_0_15px_rgba(202,255,0,0.15)]" 
            : "bg-muted border-border text-muted-foreground"
        )}>
          {isElite ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
          <span className="text-xs font-black uppercase tracking-widest">
            {isElite ? "Active Elite" : "Standard Operative"}
          </span>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sol tərəf: Cari Paket Məlumatı */}
        <div className="space-y-6">
          <div>
            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em] mb-1">Current Plan</p>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-black italic uppercase text-foreground">
                {isElite ? "Apex Elite" : "Free Tier"}
              </span>
              {isElite && <Crown size={24} className="text-accent mb-1" />}
            </div>
          </div>

          <div>
            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em] mb-1">Status</p>
            <p className={cx("text-sm font-bold", isElite ? "text-foreground" : "text-muted-foreground")}>
              {isElite 
                ? "Bütün təlim, qidalanma və izləmə modullarına tam giriş aktivdir." 
                : "Yalnız baza məşqlərinə giriş. Şəxsi sistemlər kilidlidir."}
            </p>
          </div>
        </div>

        {/* Sağ tərəf: İdarəetmə Düymələri */}
        <div className="flex flex-col justify-center gap-4 lg:pl-8 lg:border-l border-border/50">
          {isElite ? (
            <>
              <Button 
                onClick={() => navigate("/membership")}
                className="w-full h-14 bg-foreground text-background hover:bg-muted font-black uppercase tracking-widest text-xs rounded-xl"
              >
                Change Billing Cycle
              </Button>
              <Button 
                variant="outline"
                onClick={handleCancel}
                disabled={isCanceling}
                className="w-full h-14 border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400 font-black uppercase tracking-widest text-xs rounded-xl group"
              >
                <AlertTriangle size={16} className="mr-2 group-hover:animate-pulse" />
                Revoke Elite Access
              </Button>
            </>
          ) : (
            <>
              <Button 
                onClick={() => navigate("/membership")}
                className="w-full h-16 bg-accent text-accent-foreground hover:bg-accent/90 shadow-[0_0_20px_rgba(202,255,0,0.2)] font-black uppercase tracking-widest text-xs rounded-xl hover:scale-[1.02] transition-all group"
              >
                <Zap size={18} className="mr-2 group-hover:scale-110 transition-transform" />
                Upgrade to Elite
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MembershipManager;