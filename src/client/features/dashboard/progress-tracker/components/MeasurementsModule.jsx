import React from 'react';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';
import { Ruler, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

const MeasurementsModule = () => {
  const { t } = useTranslation();
  const { measurements } = useTracker();
  
  // Ən sonuncu və ondan əvvəlki ölçünü götürürük
  const current = measurements[measurements.length - 1] || {};
  const previous = measurements[measurements.length - 2] || current;

  // Change Calculation Helper
  const getChange = (curr, prev) => {
    const diff = (curr - prev).toFixed(1);
    if (diff > 0) return { val: `+${diff}`, icon: TrendingUp, type: 'increase' };
    if (diff < 0) return { val: diff, icon: TrendingDown, type: 'decrease' };
    return { val: '0.0', icon: Minus, type: 'neutral' };
  };

  // Reusable Row Component
  const MeasurementRow = ({ label, keyName, target }) => {
    const currVal = current[keyName] || 0;
    const prevVal = previous[keyName] || 0;
    const change = getChange(currVal, prevVal);
    const Icon = change.icon;

    // Ağıllı Rəng Məntiqi: Hədəfə uyğun rəng seçimi
    let statusColor = "text-zinc-500";
    if (change.type === 'increase') {
        statusColor = target === 'gain' ? 'text-lime-600 dark:text-lime-400' : 'text-red-500';
    } else if (change.type === 'decrease') {
        statusColor = target === 'lose' ? 'text-lime-600 dark:text-lime-400' : 'text-red-500';
    }

    return (
      <div className="flex items-center justify-between p-4 bg-white dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-lime-500/50 dark:hover:border-zinc-700 transition-all group shadow-sm dark:shadow-none">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white group-hover:bg-zinc-200 dark:group-hover:bg-zinc-700 transition-colors">
            <Ruler size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-wider transition-colors">
                {t(`dashboard.progress.measurements_list.${keyName}`)}
            </h4>
            <p className="text-[10px] text-zinc-500 font-mono">
                {t("dashboard.progress.last_updated")}: {current.date || "--.--.--"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-8 text-right">
          <div className="hidden md:block">
            <span className="text-xs text-zinc-400 dark:text-zinc-600 font-mono block uppercase">{t("dashboard.progress.prev")}</span>
            <span className="text-sm font-bold text-zinc-400">{prevVal} cm</span>
          </div>
          <div>
            <span className="text-xs text-zinc-400 dark:text-zinc-600 font-mono block uppercase">{t("dashboard.progress.curr")}</span>
            <span className="text-xl font-black italic text-zinc-900 dark:text-white transition-colors">
                {currVal} <span className="text-xs not-italic text-zinc-500 font-normal">cm</span>
            </span>
          </div>
          <div className={`w-20 flex flex-col items-end ${statusColor} transition-colors`}>
             <Icon size={16} />
             <span className="text-xs font-bold">{change.val} cm</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tighter transition-colors">
            {t("dashboard.progress.anthropometric_title")}
        </h2>
        <p className="text-zinc-500 text-sm">
            {t("dashboard.progress.anthropometric_subtitle")}
        </p>
      </div>

      <div className="grid gap-4">
        {/* UPPER BODY */}
        <div className="flex items-center gap-2 text-xs font-bold text-lime-600 dark:text-lime-400 uppercase tracking-widest mt-2 mb-2">
            <span className="w-2 h-2 bg-lime-500 rounded-full animate-pulse"></span> 
            {t("dashboard.progress.body_sections.upper")}
        </div>
        <MeasurementRow label="Chest Girth" keyName="chest" target="gain" />
        <MeasurementRow label="Arms (Flexed)" keyName="arms" target="gain" />
        <MeasurementRow label="Waist (Narrowest)" keyName="waist" target="lose" />

        {/* LOWER BODY */}
         <div className="flex items-center gap-2 text-xs font-bold text-blue-500 uppercase tracking-widest mt-6 mb-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span> 
            {t("dashboard.progress.body_sections.lower")}
        </div>
        <MeasurementRow label="Thighs (Mid)" keyName="thighs" target="gain" />
        <MeasurementRow label="Calves" keyName="calves" target="gain" />
      </div>
    </div>
  );
};

export default MeasurementsModule;