import React, { useState, useEffect } from 'react';
import { Search, ChevronLeft, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- EXISTING COMPONENTS ---
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/shared/ui/shadcn/dialog";
import { Input } from "@/shared/ui/shadcn/input";
import { Button } from "@/shared/ui/shadcn/button";
import { Badge } from "@/shared/ui/shadcn/badge"; 
import { Separator } from "@/shared/ui/shadcn/separator";

// --- DATA ---
import { foodDatabase } from "@/client/features/dashboard/nutrition/diet-plan/data/foodDatabase";

const FoodSearchModal = ({ isOpen, onClose, onAdd }) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFood, setSelectedFood] = useState(null); 
  const [weight, setWeight] = useState(""); 

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm("");
      setSelectedFood(null);
      setWeight("");
    }
  }, [isOpen]);

  const filteredFood = foodDatabase.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleWeightChange = (e) => {
    const val = e.target.value;
    if (!isNaN(val)) setWeight(val);
  };

  const calculatePreview = () => {
    if (!selectedFood || !weight) return null;
    const ratio = parseFloat(weight) / 100;
    return {
      cals: Math.round(selectedFood.calories * ratio),
      prot: Math.round(selectedFood.protein * ratio),
      carbs: Math.round(selectedFood.carbs * ratio),
      fats: Math.round(selectedFood.fats * ratio),
    };
  };

  const preview = calculatePreview();

  const handleConfirm = () => {
    if (selectedFood && weight) {
      onAdd(selectedFood, parseFloat(weight));
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white p-0 gap-0 overflow-hidden transition-colors duration-300">
        
        {/* HEADER */}
        <DialogHeader className="p-4 border-b border-zinc-100 dark:border-white/5 bg-zinc-50 dark:bg-zinc-900/50">
          <DialogTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            {selectedFood ? (
              <button 
                onClick={() => setSelectedFood(null)} 
                className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors text-sm"
              >
                <ChevronLeft size={16} /> {t("dashboard.nutrition.back")}
              </button>
            ) : (
              <span className="flex items-center gap-2">
                <Search size={18} className="text-primary" /> {t("dashboard.nutrition.add_fuel")}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="p-4 min-h-[300px] max-h-[500px] flex flex-col">
          
          {/* VIEW 1: SEARCH LIST */}
          {!selectedFood ? (
            <>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" size={16} />
                <Input 
                  placeholder={t("dashboard.nutrition.search_db_placeholder")} 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white focus-visible:ring-primary"
                  autoFocus
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {filteredFood.length > 0 ? (
                  filteredFood.map((food) => (
                    <div 
                      key={food.id}
                      onClick={() => {
                        setSelectedFood(food);
                        setWeight(food.defaultServing.toString());
                      }}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer group transition-all border border-transparent hover:border-zinc-200 dark:hover:border-white/5"
                    >
                      <div>
                        <p className="font-semibold text-sm group-hover:text-primary transition-colors">{food.name}</p>
                        <p className="text-xs text-zinc-500">{food.calories} {t("dashboard.nutrition.kcal")} / 100{food.unit}</p>
                      </div>
                      <Badge variant="outline" className="text-[10px] bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                        {food.category}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-zinc-400 text-sm">
                    {t("dashboard.nutrition.no_matching_fuel")}
                  </div>
                )}
              </div>
            </>
          ) : (
            
            /* VIEW 2: CALCULATOR */
            <div className="flex flex-col h-full animate-in slide-in-from-right-4 duration-300">
              
              <div className="flex items-start justify-between mb-6">
                 <div>
                    <h2 className="text-xl font-black text-zinc-900 dark:text-white">{selectedFood.name}</h2>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-white/5 px-2 py-1 rounded mt-1 inline-block">
                      {t("dashboard.nutrition.base")}: {selectedFood.calories} {t("dashboard.nutrition.kcal")} / 100{selectedFood.unit}
                    </span>
                 </div>
                 <div className="text-right">
                    <p className="text-3xl font-black text-lime-600 dark:text-primary tracking-tight">
                      {preview ? preview.cals : 0}
                    </p>
                    <p className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">{t("dashboard.nutrition.total_kcal")}</p>
                 </div>
              </div>

              <Separator className="bg-zinc-100 dark:bg-white/5 mb-6" />

              <div className="space-y-4 flex-1">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-zinc-600 dark:text-zinc-400">{t("dashboard.nutrition.serving_size")} ({selectedFood.unit})</label>
                  <div className="flex items-center gap-2">
                    <Input 
                      type="number" 
                      value={weight}
                      onChange={handleWeightChange}
                      className="text-lg font-bold bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-white/10 h-12 text-zinc-900 dark:text-white focus-visible:ring-primary"
                      placeholder="0"
                      autoFocus
                    />
                    <span className="text-zinc-500 font-bold uppercase text-xs">{selectedFood.unit}</span>
                  </div>
                </div>

                {preview && (
                   <div className="grid grid-cols-3 gap-2 mt-4">
                      <div className="bg-zinc-50 dark:bg-zinc-900/50 p-3 rounded-lg border border-zinc-100 dark:border-white/5 text-center">
                        <span className="block text-[10px] text-zinc-400 uppercase tracking-wider font-black">{t("dashboard.nutrition.protein")}</span>
                        <span className="text-lg font-black text-zinc-900 dark:text-white">{preview.prot}g</span>
                      </div>
                      <div className="bg-zinc-50 dark:bg-zinc-900/50 p-3 rounded-lg border border-zinc-100 dark:border-white/5 text-center">
                        <span className="block text-[10px] text-zinc-400 uppercase tracking-wider font-black">{t("dashboard.nutrition.carbs")}</span>
                        <span className="text-lg font-black text-blue-600 dark:text-blue-400">{preview.carbs}g</span>
                      </div>
                      <div className="bg-zinc-50 dark:bg-zinc-900/50 p-3 rounded-lg border border-zinc-100 dark:border-white/5 text-center">
                        <span className="block text-[10px] text-zinc-400 uppercase tracking-wider font-black">{t("dashboard.nutrition.fats")}</span>
                        <span className="text-lg font-black text-red-600 dark:text-red-400">{preview.fats}g</span>
                      </div>
                   </div>
                )}
              </div>

              <div className="mt-6 flex gap-3">
                <Button 
                   variant="outline" 
                   className="flex-1 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5"
                   onClick={() => setSelectedFood(null)}
                >
                  {t("dashboard.nutrition.cancel")}
                </Button>
                <button 
                   className="flex-[2] bg-lime-500 dark:bg-primary text-white dark:text-black font-black uppercase text-xs tracking-widest py-3 rounded-md hover:bg-zinc-900 dark:hover:bg-white transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                   disabled={!weight || parseFloat(weight) <= 0}
                   onClick={handleConfirm}
                >
                  <Check size={18} /> {t("dashboard.nutrition.add_to_log")}
                </button>
              </div>

            </div>
          )}
        </div>

      </DialogContent>
    </Dialog>
  );
};

export default FoodSearchModal;