import React, { useState, useEffect } from 'react';
import { Settings, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

// --- SHADCN IMPORTS ---
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/shadcn/dialog";
import { Input } from "@/shared/ui/shadcn/input";
import { Button } from "@/shared/ui/shadcn/button";
import { Label } from "@/shared/ui/shadcn/label"; 

const TargetSettingsModal = ({ isOpen, onClose, currentGoals, onSave }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState(currentGoals);

  useEffect(() => {
    if (isOpen) {
      setFormData(currentGoals);
    }
  }, [isOpen, currentGoals]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: parseInt(value) || 0
    }));
  };

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white sm:max-w-[400px] transition-colors duration-300">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <Settings className="text-lime-600 dark:text-primary" size={20} />
            {t("dashboard.nutrition.settings.title")}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-5 py-6">
          {/* Inputs Loop */}
          {['calories', 'protein', 'carbs', 'fats', 'water'].map((key) => (
            <div key={key} className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right text-zinc-500 dark:text-zinc-400 font-bold text-xs uppercase tracking-wider transition-colors">
                {/* Açar sözü tərcümə edirik (məs: carbs -> carbohydrates) */}
                {t(`dashboard.nutrition.settings.labels.${key === 'carbs' ? 'carbohydrates' : key}`)}
                <span className="block text-[10px] lowercase font-normal opacity-60">
                  {key === 'calories' ? '' : key === 'water' ? '(ml)' : `(${t("dashboard.nutrition.g")})`}
                </span>
              </Label>
              <Input
                name={key}
                type="number"
                value={formData[key]}
                onChange={handleChange}
                className="col-span-3 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white focus-visible:ring-lime-500 transition-all font-mono"
              />
            </div>
          ))}
        </div>

        <button 
           onClick={handleSave} 
           className="w-full bg-lime-500 dark:bg-primary text-white dark:text-black font-black uppercase text-xs tracking-widest py-3 rounded-md hover:bg-zinc-900 dark:hover:bg-white transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
        >
          <Save size={16} /> {t("dashboard.nutrition.settings.save_btn")}
        </button>
      </DialogContent>
    </Dialog>
  );
};

export default TargetSettingsModal;