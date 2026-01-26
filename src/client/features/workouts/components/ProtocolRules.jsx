// client/components/ProtocolRules.jsx

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const ProtocolRules = () => {
  const rules = [
    { id: "01", title: "FORM_PRIORITY", text: "Always prioritize technical form over load weight to mitigate injury risk." },
    { id: "02", title: "PROGRESSIVE_OVERLOAD", text: "Maintain a rigorous training log to ensure systematic increases in tension." },
    { id: "03", title: "CNS_RECOVERY", text: "Mandatory rest intervals between sets are essential for neural recovery." },
    { id: "04", title: "HYDRATION_SYNC", text: "Fluid intake must remain constant to support metabolic cellular functions." },
    { id: "05", title: "WARMUP_REQD", text: "Standard 5-10 minute thermal warmup is non-negotiable before deployment." },
    { id: "06", title: "PAIN_THRESHOLD", text: "Terminate exercise immediately if acute or sharp joint pain is detected." },
    { id: "07", title: "PROTEIN_SYNTHESIS", text: "Support protocol with high-quality nutrients for optimal muscle repair." },
    { id: "08", title: "SLEEP_PROTOCOL", text: "7-9 hours of deep sleep is considered an active part of the program." },
    { id: "09", title: "TEMPO_CONTROL", text: "Respect the eccentric and concentric timing as specified in the protocol." },
    { id: "10", title: "CONSULT_EXPERT", text: "Consult professional guidance for any pre-existing physiological conditions." }
  ];

  return (
    <section className={cx(
      "mt-24 pt-20 pb-20 border-t relative transition-colors duration-300",
      // Light
      "bg-gray-50 border-gray-200",
      // Dark
      "dark:bg-black dark:border-zinc-800"
    )}>
      <div className="container mx-auto px-4">
        
        {/* Header */}
        <h3 className={cx(
            "text-xl font-black italic mb-12 flex items-center gap-3 tracking-[0.2em] uppercase",
            "text-zinc-900 dark:text-white"
        )}>
          <span className="text-emerald-600 dark:text-accent">
            <ShieldAlert size={24} />
          </span> 
          APEX_SAFETY_&_RULES
        </h3>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-x-16 gap-y-12">
          {rules.map((rule) => (
            <div key={rule.id} className="flex gap-5 group cursor-default">
              
              {/* Left Indicator (ID & Line) */}
              <div className="flex flex-col items-center">
                <span className={cx(
                    "font-mono text-[10px] font-black group-hover:scale-110 transition-transform",
                    "text-emerald-600 dark:text-accent"
                )}>
                  [{rule.id}]
                </span>
                <div className={cx(
                    "w-[2px] h-full mt-2 transition-colors duration-300",
                    // Light
                    "bg-gray-200 group-hover:bg-emerald-400",
                    // Dark
                    "dark:bg-zinc-800 dark:group-hover:bg-accent/50"
                )}></div>
              </div>

              {/* Content */}
              <div className="pb-2">
                <h5 className={cx(
                    "font-black text-[10px] tracking-widest uppercase mb-1.5 transition-colors",
                    "text-emerald-700 dark:text-accent/90"
                )}>
                  {rule.title}
                </h5>
                <p className={cx(
                    "text-xs md:text-sm font-medium leading-relaxed uppercase tracking-tight transition-colors duration-300",
                    // Light
                    "text-gray-500 group-hover:text-zinc-900",
                    // Dark
                    "dark:text-zinc-500 dark:group-hover:text-white"
                )}>
                  {rule.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProtocolRules;