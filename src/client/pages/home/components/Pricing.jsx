/* eslint-disable no-unused-vars */
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Zap, Crown, Shield, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const AnimatedTitle = ({ children, className }) => {
  return (
    <motion.h2
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={{
        hidden: { opacity: 0, y: 20, filter: "blur(10px)" },
        visible: {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.h2>
  );
};

const PLANS = [
  { id: "operative", icon: Shield, isPopular: false },
  { id: "tactical", icon: Zap, isPopular: false },
  { id: "elite", icon: Crown, isPopular: true },
];

const Pricing = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [billing, setBilling] = useState("monthly");

  return (
    <section className="relative py-24 overflow-hidden transition-colors duration-300">
      <div className="container mx-auto px-6 relative z-10">
        {/* Header Section */}
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 border border-emerald-500/50 dark:border-[#D4F458] rounded-full bg-emerald-500/10 dark:bg-[#D4F458]/10 mb-6"
          >
            <span className="text-xs font-black text-emerald-600 dark:text-[#D4F458] uppercase tracking-[0.2em]">
              {t("pricing.badge")}
            </span>
          </motion.div>

          <AnimatedTitle className="text-5xl md:text-7xl font-black italic uppercase leading-tight mb-8">
            <span className="text-transparent [-webkit-text-stroke:2px_#1f2937] dark:[-webkit-text-stroke:2px_white] mr-4">
              {t("pricing.title_prefix")}
            </span>
            <span className="text-emerald-600 dark:text-[#D4F458] transition-colors">
              {t("pricing.title_accent")}
            </span>
          </AnimatedTitle>

          {/* Toggle Switch */}
          <div className="flex justify-center items-center gap-4 mb-12">
            <span className={`text-sm font-bold uppercase tracking-wider transition-colors ${billing === "monthly" ? "text-foreground" : "text-muted-foreground"}`}>
              {t("pricing.billing.monthly")}
            </span>

            <button
              onClick={() => setBilling(billing === "monthly" ? "yearly" : "monthly")}
              className="relative w-16 h-8 rounded-full bg-zinc-200 dark:bg-white/10 border border-zinc-300 dark:border-white/10 p-1 transition-colors hover:border-emerald-500/50 dark:hover:border-[#D4F458]/50"
            >
              <motion.div
                className="w-6 h-6 rounded-full bg-emerald-500 dark:bg-[#D4F458] shadow-[0_0_12px_rgba(16,185,129,0.5)] dark:shadow-[0_0_12px_#D4F458]"
                animate={{ x: billing === "monthly" ? 0 : 32 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            </button>

            <span className={`text-sm font-bold uppercase tracking-wider transition-colors ${billing === "yearly" ? "text-foreground" : "text-muted-foreground"}`}>
              {t("pricing.billing.yearly")}
              <span className="text-emerald-600 dark:text-[#D4F458] text-[10px] ml-1 font-black italic transition-colors">
                ({t("pricing.billing.save", { percent: 20 })})
              </span>
            </span>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-7xl mx-auto px-2">
          {PLANS.map((plan, index) => {
            const isElite = plan.id === "elite";
            const name = t(`pricing.plans.${plan.id}.name`);
            const features = t(`pricing.plans.${plan.id}.features`, { returnObjects: true });
            const price = billing === "monthly" 
              ? t(`pricing.plans.${plan.id}.price.monthly`) 
              : t(`pricing.plans.${plan.id}.price.yearly`);

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className={`relative group rounded-[2.5rem] p-8 flex flex-col transition-all duration-500 ${
                  isElite
                    ? "bg-zinc-950 dark:bg-[#D4F458]/5 border-2 border-emerald-600 dark:border-[#D4F458] z-10 scale-105 shadow-2xl dark:shadow-[0_0_50px_rgba(212,244,88,0.2)]"
                    : "bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10 hover:border-emerald-500/50 dark:hover:border-[#D4F458]/50 shadow-sm"
                }`}
              >
                {isElite && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap z-20">
                    <div className="bg-emerald-600 dark:bg-[#D4F458] text-white dark:text-black text-[10px] font-black uppercase tracking-[0.2em] py-2 px-6 rounded-full shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] flex items-center gap-2 border border-white/10 transition-colors">
                      <Star size={12} fill="currentColor" />
                      {t("pricing.recommended")}
                    </div>
                  </div>
                )}

                {/* Card Header */}
                <div className="flex items-center gap-4 mb-8">
                  <div className={`p-3 rounded-2xl transition-colors ${isElite ? "bg-emerald-500 dark:bg-[#D4F458] text-black shadow-[0_0_15px_rgba(16,185,129,0.3)] dark:shadow-[0_0_15px_#D4F458]/30" : "bg-zinc-100 dark:bg-white/10 text-emerald-600 dark:text-[#D4F458]"}`}>
                    <plan.icon size={24} strokeWidth={2.5} />
                  </div>
                  <h3 className={`text-2xl font-black uppercase italic tracking-wider ${isElite ? "text-white dark:text-white" : "text-foreground"}`}>
                    {name}
                  </h3>
                </div>

                {/* Price Display */}
                <div className="mb-8">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-muted-foreground">$</span>
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={price}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className={`text-6xl font-black italic tracking-tighter ${isElite ? "text-white dark:text-white" : "text-foreground"}`}
                      >
                        {price}
                      </motion.span>
                    </AnimatePresence>
                    <span className="text-sm font-bold text-muted-foreground uppercase ml-2">
                      / {billing === "monthly" ? t("pricing.billing.monthly_lower") : t("pricing.billing.yearly_lower")}
                    </span>
                  </div>
                </div>

                {/* Features List */}
                <ul className="space-y-4 mb-10 flex-grow">
                  {(Array.isArray(features) ? features : []).map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className={`mt-1 min-w-[18px] h-[18px] rounded-full flex items-center justify-center transition-colors ${isElite ? "bg-emerald-500 dark:bg-[#D4F458] text-black" : "bg-zinc-200 dark:bg-white/10 text-emerald-600 dark:text-[#D4F458]"}`}>
                        <Check size={10} strokeWidth={4} />
                      </div>
                      <span className={`text-sm font-bold uppercase tracking-tight ${isElite ? "text-zinc-300 dark:text-zinc-300" : "text-muted-foreground dark:text-zinc-400"}`}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button with Shine Swipe */}
                <button
                  onClick={() => navigate("/membership")}
                  className={`group/btn relative w-full py-4 rounded-xl font-black uppercase tracking-widest overflow-hidden transition-all duration-500 hover:scale-[1.03] active:scale-[0.98] ${
                    isElite
                      ? "bg-emerald-600 dark:bg-[#D4F458] text-white dark:text-black shadow-lg shadow-emerald-500/20 dark:shadow-[#D4F458]/20"
                      : "bg-zinc-900 dark:bg-white text-white dark:text-black"
                  }`}
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {t("pricing.cta")}
                    <Zap size={14} fill="currentColor" className="animate-pulse" />
                  </span>

                  <div className="absolute top-0 -left-[100%] w-[120%] h-full bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-[-25deg] group-hover/btn:left-[100%] transition-all duration-1000 ease-in-out" />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Pricing;