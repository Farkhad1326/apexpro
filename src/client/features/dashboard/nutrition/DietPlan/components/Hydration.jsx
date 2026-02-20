import React from 'react';
import { Plus, Droplets } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- SHADCN COMPONENTS ---
import { Card, CardContent } from "@/shared/ui/shared/card";
import { Button } from "@/shared/ui/shared/button";

const Hydration = ({ current, target, addWater }) => {
  const { t } = useTranslation();
  const percentage = Math.min(100, Math.round((current / target) * 100));

  return (
    <Card className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-500/20 relative overflow-hidden h-full min-h-[250px] flex flex-col justify-between group transition-colors duration-300 shadow-sm dark:shadow-none">
      
      {/* Background Water Fill Effect - Hibrid rəng */}
      <div 
        className="absolute bottom-0 left-0 w-full bg-blue-200/40 dark:bg-blue-600/10 transition-all duration-1000 ease-in-out z-0"
        style={{ height: `${percentage}%` }}
      />
      
      {/* Decorative Icon */}
      <div className="absolute top-4 right-4 text-blue-400 dark:text-blue-500 opacity-20 transition-transform group-hover:scale-110 duration-500">
         <Droplets size={48} />
      </div>

      <CardContent className="relative z-10 p-6 flex flex-col h-full justify-between">
        
        {/* Info Header */}
        <div>
          <h3 className="text-blue-800 dark:text-blue-200 font-bold uppercase tracking-widest text-xs mb-1 transition-colors">
            {t("dashboard.nutrition.hydration_status")}
          </h3>
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-black text-zinc-900 dark:text-white transition-colors">{current}</span>
            <span className="text-lg text-blue-600 dark:text-blue-300 font-medium transition-colors">{t("dashboard.nutrition.ml")}</span>
          </div>
          <p className="text-xs text-blue-500 dark:text-blue-400 font-mono mt-1 opacity-80 transition-colors">
            {t("dashboard.nutrition.target_label")}: {target} {t("dashboard.nutrition.ml")}
          </p>
        </div>

        {/* Action Button */}
        <div className="mt-auto pt-6">
          <Button 
            onClick={() => addWater(250)}
            className="w-full h-12 bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold uppercase tracking-wider shadow-md dark:shadow-[0_0_20px_rgba(37,99,235,0.3)] active:scale-95 transition-all"
          >
            <Plus size={18} className="mr-2" /> {t("dashboard.nutrition.add_amount", { amount: 250 })}
          </Button>
        </div>

      </CardContent>
    </Card>
  );
};

export default Hydration;