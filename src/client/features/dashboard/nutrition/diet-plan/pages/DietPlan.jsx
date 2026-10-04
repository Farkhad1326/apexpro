import React, { useState } from 'react';
import { Plus, Settings, Activity, History, Zap, CheckCircle2, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- HOOK ---
import { useNutrition } from '@/client/features/dashboard/nutrition/diet-plan/hooks/useNutrition';

// --- COMPONENTS ---
import CaloriesDisplay from '@/client/features/dashboard/nutrition/diet-plan/components/CaloriesDisplay'; 
import MacroRing from '@/client/features/dashboard/nutrition/diet-plan/components/MacroRing';
import MealSection from '@/client/features/dashboard/nutrition/diet-plan/components/MealSection';
import Hydration from '@/client/features/dashboard/nutrition/diet-plan/components/Hydration';
import FoodSearchModal from '@/client/features/dashboard/nutrition/diet-plan/components/FoodSearchModal';
import TargetSettingsModal from '@/client/features/dashboard/nutrition/diet-plan/components/TargetSettingsModal';
import DietHistory from '@/client/features/dashboard/nutrition/diet-plan/components/DietHistory';

// --- SHADCN UI ---
import { Button } from "@/shared/ui/shadcn/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/shadcn/tabs"; 

const DietPlan = () => {
  const { t, i18n } = useTranslation();
  const { 
    meals, totals, goals, addFood, removeFood, waterIntake, addWater, updateGoals 
  } = useNutrition();

  // STATES
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeMealType, setActiveMealType] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("tracker"); 
  const [isSaving, setIsSaving] = useState(false);

  const handleOpenSearch = (mealType) => {
    setActiveMealType(mealType);
    setIsModalOpen(true);
  };

  const handleAddFoodFromModal = (foodItem, weight) => {
    if (activeMealType) {
      addFood(activeMealType, foodItem, weight);
    }
    setIsModalOpen(false);
    setActiveMealType(null);
  };

  const handleFinishDay = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setActiveTab("history");
    }, 800);
  };

  return (
    <div className="space-y-6 pb-24 md:pb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
           <div className="flex items-center gap-4 text-lime-600 dark:text-primary mb-2 transition-colors">
              <div className="flex items-center gap-2">
                 <Activity size={18} />
                 <span className="text-xs font-bold uppercase tracking-[0.2em]">{t("dashboard.nutrition.system_status")}</span>
              </div>
              <div className="h-3 w-[1px] bg-zinc-200 dark:bg-zinc-700 transition-colors"></div>
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider transition-colors">
                 {t("dashboard.nutrition.log_label")}: {new Date().toLocaleDateString(i18n.language === 'az' ? 'az-AZ' : 'en-GB').split('/').join('.')}
              </span>
           </div>

           <h1 className="text-3xl md:text-4xl font-black text-zinc-900 dark:text-white italic uppercase tracking-tighter leading-none transition-colors">
             Bio-Fuel <span className="text-transparent bg-clip-text bg-gradient-to-r from-lime-500 to-emerald-500 dark:from-primary dark:to-emerald-500">Logistics</span>
           </h1>
           <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1 max-w-md transition-colors">
             {t("dashboard.nutrition.subtitle")}
           </p>
        </div>

        <Button 
            variant="outline" 
            onClick={() => setIsSettingsOpen(true)}
            className="hidden md:flex border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/5 text-zinc-700 dark:text-white gap-2 transition-all"
        >
            <Settings size={16} /> {t("dashboard.nutrition.settings_btn")}
        </Button>
      </div>

      {/* TABS SYSTEM */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        
        <TabsList className="grid w-full md:w-[400px] grid-cols-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 mb-6 transition-colors">
          <TabsTrigger value="tracker" className="data-[state=active]:bg-lime-500 dark:data-[state=active]:bg-primary data-[state=active]:text-white dark:data-[state=active]:text-black font-bold transition-all">
            <Zap size={16} className="mr-2" /> {t("dashboard.nutrition.tabs.active_protocol")}
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-lime-500 dark:data-[state=active]:bg-primary data-[state=active]:text-white dark:data-[state=active]:text-black font-bold transition-all">
            <History size={16} className="mr-2" /> {t("dashboard.nutrition.tabs.mission_logs")}
          </TabsTrigger>
        </TabsList>

        {/* --- ACTIVE TRACKER --- */}
        <TabsContent value="tracker" className="space-y-6">
          
          <section className="w-full">
             <CaloriesDisplay consumed={totals.calories} target={goals.calories} />
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <MacroRing label="Protein" current={totals.protein} target={goals.protein} color="#84cc16" />
             <MacroRing label="Carbohydrates" current={totals.carbs} target={goals.carbs} color="#3b82f6" />
             <MacroRing label="Fats" current={totals.fats} target={goals.fats} color="#ef4444" />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                 <h3 className="text-lg font-bold text-zinc-900 dark:text-white uppercase tracking-tight transition-colors">
                    {t("dashboard.nutrition.fuel_timeline")}
                 </h3>
              </div>
              <MealSection title={t("dashboard.nutrition.meal_types.breakfast")} icon="☕" items={meals.breakfast} onAdd={() => handleOpenSearch('breakfast')} onRemove={(id) => removeFood('breakfast', id)} />
              <MealSection title={t("dashboard.nutrition.meal_types.lunch")} icon="🍗" items={meals.lunch} onAdd={() => handleOpenSearch('lunch')} onRemove={(id) => removeFood('lunch', id)} />
              <MealSection title={t("dashboard.nutrition.meal_types.dinner")} icon="🌙" items={meals.dinner} onAdd={() => handleOpenSearch('dinner')} onRemove={(id) => removeFood('dinner', id)} />
              <MealSection title={t("dashboard.nutrition.meal_types.snack")} icon="⚡" items={meals.snack} onAdd={() => handleOpenSearch('snack')} onRemove={(id) => removeFood('snack', id)} />
            </div>

            <div className="space-y-6">
               <div className="sticky top-6 h-auto space-y-6">
                 <Hydration current={waterIntake} target={goals.water} addWater={addWater} />
                 
                 {/* SAVE BUTTON (FINISH DAY) - Hibrid Style */}
                 <div className="p-1 rounded-2xl bg-gradient-to-b from-zinc-50 to-white dark:from-zinc-800 dark:to-black border border-zinc-200 dark:border-white/10 shadow-lg dark:shadow-2xl transition-all duration-300">
                    <div className="p-5 flex flex-col items-center text-center gap-3">
                        <div className="bg-lime-100 dark:bg-primary/10 p-3 rounded-full text-lime-600 dark:text-primary mb-1 transition-colors">
                            <CheckCircle2 size={32} />
                        </div>
                        <div>
                            <h4 className="text-zinc-900 dark:text-white font-bold uppercase tracking-wider transition-colors">
                                {t("dashboard.nutrition.mission_complete_title")}
                            </h4>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 transition-colors">
                                {t("dashboard.nutrition.mission_complete_desc")}
                            </p>
                        </div>
                        <button 
                            onClick={handleFinishDay}
                            disabled={isSaving}
                            className="w-full mt-2 bg-lime-500 dark:bg-primary text-white dark:text-black font-black uppercase text-xs tracking-widest py-4 rounded-xl hover:bg-zinc-900 dark:hover:bg-white transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                        >
                            {isSaving ? t("dashboard.nutrition.archiving") : (
                                <>
                                    <Save size={18} /> {t("dashboard.nutrition.finish_day_btn")}
                                </>
                            )}
                        </button>
                    </div>
                 </div>

               </div>
            </div>
          </div>
          
          {/* Mobile FAB */}
          <button 
             onClick={() => handleOpenSearch('snack')}
             className="fixed bottom-24 right-6 md:hidden z-50 w-14 h-14 bg-lime-500 dark:bg-primary text-white dark:text-black rounded-full shadow-lg dark:shadow-[0_0_20px_rgba(212,244,88,0.4)] flex items-center justify-center active:scale-90 transition-transform"
          >
            <Plus size={28} />
          </button>

        </TabsContent>

        {/* --- HISTORY VIEW --- */}
        <TabsContent value="history">
           <DietHistory />
        </TabsContent>

      </Tabs>

      {/* MODALS */}
      <FoodSearchModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddFoodFromModal}
      />
      <TargetSettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentGoals={goals}
        onSave={updateGoals}
      />
    </div>
  );
};

export default DietPlan;