import React from 'react';
import { Plus, Trash2, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- SHADCN UI COMPONENTS ---
import { Card, CardHeader, CardContent, CardTitle } from "@/shared/ui/shadcn/card";
import { Button } from "@/shared/ui/shadcn/button";
import { Badge } from "@/shared/ui/shadcn/badge";
import { Separator } from "@/shared/ui/shadcn/separator";

const MealSection = ({ title, icon, items, onAdd, onRemove }) => {
  const { t } = useTranslation();
  
  // Ümumi kalori hesabı
  const sectionCalories = items.reduce((acc, item) => acc + item.calculatedCalories, 0);

  return (
    <Card className="border-zinc-200 dark:border-white/5 bg-white dark:bg-zinc-900/30 backdrop-blur-sm overflow-hidden transition-colors duration-300 shadow-sm dark:shadow-none">
      
      {/* HEADER */}
      <CardHeader className="flex flex-row items-center justify-between py-4 px-5 space-y-0 pb-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/5 text-xl transition-colors">
            {icon}
          </div>
          <div>
            <CardTitle className="text-base font-bold text-zinc-900 dark:text-white tracking-tight transition-colors">
              {title}
            </CardTitle>
            <p className="text-xs text-zinc-500 dark:text-muted-foreground font-mono transition-colors">
              {t("dashboard.nutrition.items_logged", { count: items.length })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
           {sectionCalories > 0 && (
             <Badge variant="outline" className="bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-500 border-orange-200 dark:border-orange-500/20 gap-1 px-2 py-1 h-auto transition-colors">
               <Flame size={12} className="fill-current" />
               {sectionCalories} {t("dashboard.nutrition.kcal")}
             </Badge>
           )}
           <Button 
             variant="default" 
             size="icon" 
             onClick={onAdd}
             className="h-8 w-8 rounded-full bg-lime-500 dark:bg-primary text-white dark:text-black hover:bg-zinc-900 dark:hover:bg-white transition-all shadow-sm active:scale-90"
           >
             <Plus size={16} />
           </Button>
        </div>
      </CardHeader>
      
      <Separator className="bg-zinc-100 dark:bg-white/5 mb-2" />

      {/* CONTENT LIST */}
      <CardContent className="px-2 pb-2">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-zinc-400 dark:text-muted-foreground opacity-70 gap-2">
             <div className="w-12 h-1 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-full"></div>
             <p className="text-xs italic">{t("dashboard.nutrition.no_fuel")}</p>
          </div>
        ) : (
          <div className="space-y-1">
            {items.map((item) => (
              <div key={item.id}>
                <div className="group flex items-center justify-between p-3 rounded-lg hover:bg-zinc-50 dark:hover:bg-white/5 transition-all duration-200 border border-transparent hover:border-zinc-200 dark:hover:border-white/5">
                  
                  {/* Sol tərəf */}
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 group-hover:bg-lime-500 dark:group-hover:bg-primary transition-colors"></div>
                    <div>
                      <h4 className="text-sm font-semibold text-zinc-900 dark:text-white leading-none mb-1 transition-colors">{item.name}</h4>
                      <div className="flex items-center gap-2">
                         <Badge variant="secondary" className="h-5 text-[10px] px-1.5 bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/20 transition-colors">
                            {item.servingSize}{item.unit}
                         </Badge>
                         <span className="text-[10px] text-zinc-500 dark:text-muted-foreground font-mono transition-colors">
                           {item.calculatedCalories} {t("dashboard.nutrition.kcal")}
                         </span>
                      </div>
                    </div>
                  </div>

                  {/* Sağ tərəf: Makrolar və Silmə */}
                  <div className="flex items-center gap-3">
                    <div className="hidden sm:flex flex-col items-end text-[10px] font-mono text-zinc-400 dark:text-zinc-500 opacity-80 group-hover:opacity-100 transition-opacity">
                      <span className="text-xs text-zinc-900 dark:text-white font-bold transition-colors">
                        {item.calculatedProtein}g {t("dashboard.nutrition.p")}
                      </span>
                      <span>
                        {item.calculatedCarbs}{t("dashboard.nutrition.c")} / {item.calculatedFats}{t("dashboard.nutrition.f")}
                      </span>
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => onRemove(item.id)}
                      className="h-8 w-8 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MealSection;