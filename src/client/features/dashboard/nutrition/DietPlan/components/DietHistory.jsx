import React, { useState, useEffect } from 'react';
import { Calendar, Flame, Utensils } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- SHADCN UI ---
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/shared/accordion";
import { Badge } from "@/shared/ui/shared/badge";
import { ScrollArea } from "@/shared/ui/shared/scroll-area";
import { Card } from "@/shared/ui/shared/card";

const DietHistory = () => {
  const { t, i18n } = useTranslation();
  const [history, setHistory] = useState([]);

  useEffect(() => {
    // 1. LocalStorage-dən bütün datanı oxuyuruq
    const allKeys = Object.keys(localStorage);
    
    // 2. Yalnız "biofuel_meals_" ilə başlayanları filtrləyirik
    const mealKeys = allKeys.filter(key => key.startsWith('biofuel_meals_'));

    // 3. Datanı formata salırıq
    const parsedHistory = mealKeys.map(key => {
      const dateStr = key.replace('biofuel_meals_', ''); // "2024-01-16"
      const meals = JSON.parse(localStorage.getItem(key));
      
      let totalCals = 0;
      let totalProt = 0;
      
      Object.values(meals).forEach(mealGroup => {
        mealGroup.forEach(item => {
          totalCals += item.calculatedCalories || 0;
          totalProt += item.calculatedProtein || 0;
        });
      });

      return {
        date: dateStr,
        meals,
        stats: { calories: totalCals, protein: totalProt }
      };
    });

    // 4. Tarixə görə sıralayırıq (Ən yeni tarix yuxarıda)
    parsedHistory.sort((a, b) => new Date(b.date) - new Date(a.date));

    setHistory(parsedHistory);
  }, []);

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-zinc-500 border border-dashed border-zinc-200 dark:border-white/10 rounded-3xl bg-zinc-50 dark:bg-zinc-900/20 transition-colors">
        <Utensils size={48} className="mb-4 opacity-20" />
        <p className="font-bold">{t("dashboard.nutrition.no_logs")}</p>
        <span className="text-xs">{t("dashboard.nutrition.start_tracking")}</span>
      </div>
    );
  }

  return (
    <Card className="bg-white/50 dark:bg-zinc-900/30 border-zinc-200 dark:border-white/5 p-1 transition-colors">
      <ScrollArea className="h-[600px] w-full pr-4">
        <Accordion type="single" collapsible className="w-full space-y-2">
          
          {history.map((day) => (
            <AccordionItem 
              key={day.date} 
              value={day.date} 
              className="border border-zinc-200 dark:border-white/5 rounded-xl bg-white dark:bg-black/20 px-2 overflow-hidden shadow-sm dark:shadow-none transition-colors"
            >
              
              <AccordionTrigger className="hover:no-underline py-4">
                <div className="flex items-center justify-between w-full pr-4">
                  
                  {/* Sol Tərəf: Tarix */}
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-lg text-primary">
                       <Calendar size={18} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-zinc-900 dark:text-white transition-colors">
                        {new Date(day.date).toLocaleDateString(i18n.language === 'az' ? 'az-AZ' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      <p className="text-xs text-zinc-500 font-mono capitalize transition-colors">
                        {new Date(day.date).toLocaleDateString(i18n.language === 'az' ? 'az-AZ' : 'en-GB', { weekday: 'long' })}
                      </p>
                    </div>
                  </div>

                  {/* Sağ Tərəf: Statistika */}
                  <div className="flex items-center gap-3">
                     <div className="text-right hidden sm:block">
                        <span className="text-xs text-zinc-500 block uppercase tracking-tighter">{t("dashboard.nutrition.total_intake")}</span>
                        <span className="text-sm font-black text-zinc-900 dark:text-white transition-colors">{day.stats.calories} {t("dashboard.nutrition.kcal")}</span>
                     </div>
                     <Badge variant="outline" className="bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 gap-1 transition-colors">
                        <Flame size={12} className="text-orange-500 dark:text-primary" /> {day.stats.protein}g {t("dashboard.nutrition.prot")}
                     </Badge>
                  </div>

                </div>
              </AccordionTrigger>
              
              <AccordionContent className="pb-4 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {['breakfast', 'lunch', 'dinner', 'snack'].map((type) => (
                      day.meals[type] && day.meals[type].length > 0 && (
                        <div key={type} className="bg-zinc-50 dark:bg-white/5 rounded-lg p-3 transition-colors">
                           <h4 className="text-xs font-bold uppercase text-zinc-400 dark:text-zinc-500 mb-2 tracking-wider">
                               {t(`dashboard.nutrition.meal_types.${type}`)}
                           </h4>
                           <div className="space-y-1">
                              {day.meals[type].map((food, idx) => (
                                <div key={idx} className="flex justify-between text-sm">
                                   <span className="text-zinc-700 dark:text-zinc-300 truncate w-2/3 transition-colors">{food.name}</span>
                                   <span className="text-zinc-500 font-mono text-xs transition-colors">{food.calculatedCalories}{t("dashboard.nutrition.kcal")}</span>
                                </div>
                              ))}
                           </div>
                        </div>
                      )
                   ))}
                </div>
              </AccordionContent>

            </AccordionItem>
          ))}

        </Accordion>
      </ScrollArea>
    </Card>
  );
};

export default DietHistory;