import React from 'react';
import { Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- SHADCN COMPONENTS ---
import { Card, CardContent } from "@/shared/ui/shared/card";
import { Badge } from "@/shared/ui/shared/badge";

const CaloriesDisplay = ({ consumed, target }) => {
  const { t } = useTranslation();

  // Hesablamalar
  const percentage = Math.min(100, Math.round((consumed / target) * 100));
  const remaining = target - consumed;
  const isSurplus = remaining < 0; // Hədəfi keçibmi?

  return (
    <Card className="border-zinc-200 dark:border-white/10 bg-gradient-to-r from-zinc-50 via-white to-white dark:from-zinc-900 dark:via-zinc-900 dark:to-black overflow-hidden relative group transition-colors duration-300 shadow-sm dark:shadow-none">
      
      {/* Arxa Plan Effekti: Dolduqca artan "yanğın" parıltısı */}
      <div 
        className="absolute top-0 left-0 h-full w-full bg-primary/10 dark:bg-primary/5 blur-3xl transition-opacity duration-700"
        style={{ opacity: percentage / 100 }}
      />

      <CardContent className="p-6 relative z-10 flex flex-col justify-between h-full gap-4">
        
        {/* TOP: Label & Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Flame size={20} className="fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-widest leading-none transition-colors">
                {t("dashboard.nutrition.net_calories")}
              </h3>
              <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                {t("dashboard.nutrition.daily_fuel_limit")}
              </p>
            </div>
          </div>
          
          <Badge 
            variant="outline" 
            className={`border-zinc-200 dark:border-white/5 font-mono text-xs transition-colors ${
                isSurplus 
                    ? 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-500' 
                    : 'bg-primary/10 text-primary dark:bg-primary/5'
            }`}
          >
            {isSurplus ? t("dashboard.nutrition.warning_surplus") : t("dashboard.nutrition.nominal")}
          </Badge>
        </div>

        {/* MIDDLE: Big Numbers */}
        <div className="flex items-end gap-3 mt-2">
          <span className="text-5xl font-black text-zinc-900 dark:text-white tracking-tighter leading-none transition-colors">
            {consumed}
          </span>
          <div className="flex flex-col mb-1.5">
            <span className="text-xs text-zinc-500 font-bold uppercase">{t("dashboard.nutrition.kcal")}</span>
            <span className="text-xs text-zinc-400 dark:text-zinc-600 font-mono transition-colors">/ {target}</span>
          </div>
        </div>

        {/* BOTTOM: Progress Bar & Remaining */}
        <div className="space-y-2">
          <div className="flex justify-between text-[10px] font-bold uppercase text-zinc-500 tracking-wider">
            <span>{t("dashboard.nutrition.fuel_level")}</span>
            <span className={isSurplus ? "text-red-600 dark:text-red-500" : "text-zinc-900 dark:text-white"}>
              {isSurplus ? `+${Math.abs(remaining)} ${t("dashboard.nutrition.over")}` : `${remaining} ${t("dashboard.nutrition.remaining")}`}
            </span>
          </div>
          
          {/* Custom Styled Progress Bar */}
          <div className="h-3 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden border border-zinc-300 dark:border-white/5 relative transition-colors">
             {/* Animasiyalı Doldurma Xətti */}
             <div 
               className={`h-full transition-all duration-1000 ease-out relative ${isSurplus ? 'bg-red-500' : 'bg-primary'}`}
               style={{ width: `${percentage}%` }}
             >
                {/* Parıltı zolağı (Shimmer Effect) - Açıq rejim üçün ağlığı biraz artırıldı */}
                <div className="absolute top-0 right-0 bottom-0 w-full bg-gradient-to-r from-transparent via-white/50 dark:via-white/30 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
             </div>
          </div>
        </div>

      </CardContent>
    </Card>
  );
};

export default CaloriesDisplay;