import React from 'react';
import { ShieldAlert, Zap } from 'lucide-react';
import { useTranslation } from "react-i18next"; // ✅ i18n inteqrasiyası
import { cx } from "@/client/features/store/lib/helpers";

const ProtocolRules = () => {
  const { t } = useTranslation();

  // ✅ Qaydaların ID-ləri (Tərcümələr json-dan gələcək)
  const ruleIds = [
    "01", "02", "03", "04", "05", 
    "06", "07", "08", "09", "10"
  ];

  return (
    <section className={cx(
      "relative pt-32 pb-32 border-t overflow-hidden transition-colors duration-300",
      // Light
      "bg-white border-gray-200",
      // Dark
      "dark:bg-black dark:border-zinc-900"
    )}>
      {/* Background Graphic - Nike Aesthetic */}
      <div className="absolute top-0 right-0 opacity-[0.02] dark:opacity-[0.05] pointer-events-none select-none">
        <h2 className="text-[20vw] font-black italic leading-none -mr-10 -mt-10 uppercase">
          Rules
        </h2>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        
        {/* Header - Gymshark Performance Style */}
        <div className="flex flex-col mb-20">
          <div className="flex items-center gap-2 mb-4">
            <Zap size={14} className="text-emerald-600 dark:text-accent fill-current" />
            <span className="text-[10px] font-black tracking-[0.4em] text-gray-400 uppercase">
              {t("workouts.protocol.preface")}
            </span>
          </div>
          <h3 className={cx(
              "text-4xl md:text-6xl font-black italic tracking-tighter uppercase leading-none",
              "text-zinc-900 dark:text-white"
          )}>
            {t("workouts.protocol.title_part1")} <br />
            <span className="text-emerald-600 dark:text-accent">
              {t("workouts.protocol.title_part2")}
            </span>
          </h3>
        </div>

        {/* Grid - Nike Minimalist Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-20 gap-y-16">
          {ruleIds.map((id) => (
            <div key={id} className="group flex flex-col gap-4 cursor-pointer">
              
              {/* ID & Title Row */}
              <div className="flex items-center gap-4">
                <span className="font-mono text-xs font-black text-emerald-600 dark:text-accent">
                  {id}
                </span>
                <div className="h-[2px] flex-1 bg-gray-100 dark:bg-zinc-800 relative overflow-hidden">
                  <div className="absolute inset-0 bg-zinc-900 dark:bg-accent -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out" />
                </div>
                <h5 className="font-black text-xs tracking-widest uppercase text-zinc-900 dark:text-white/90">
                  {t(`workouts.protocol.rules.${id}.title`)}
                </h5>
              </div>

              {/* Text */}
              <p className={cx(
                  "text-sm md:text-base font-bold leading-relaxed uppercase tracking-tight transition-colors duration-300",
                  "text-gray-500 group-hover:text-zinc-900 dark:text-zinc-500 dark:group-hover:text-white"
              )}>
                {t(`workouts.protocol.rules.${id}.text`)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProtocolRules;