import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Zap, Crown, Target, Star } from "lucide-react";
import { useTranslation } from "react-i18next";

// --- ANIMATED TITLE ---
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
  { id: "basic", icon: Target, isPopular: false },
  { id: "pro", icon: Zap, isPopular: true },
  { id: "elite", icon: Crown, isPopular: false },
];

const Pricing = () => {
  const { t } = useTranslation();
  const [billing, setBilling] = useState("monthly");

  return (
    <section className="relative py-24 overflow-hidden transition-colors duration-300">
      <div className="container mx-auto px-6 relative z-10">
        {/* Header Section */}
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 border border-[#D4F458] rounded-full bg-[#D4F458]/10 mb-6"
          >
            <span className="text-xs font-black text-[#D4F458] uppercase tracking-[0.2em]">
              {t("pricing.badge")}
            </span>
          </motion.div>

          <AnimatedTitle className="text-5xl md:text-7xl font-black italic uppercase leading-tight mb-8">
            <span className="text-transparent [-webkit-text-stroke:2px_#1f2937] dark:[-webkit-text-stroke:2px_white] mr-4">
              {t("pricing.title_prefix")}
            </span>
            <span className="text-[#D4F458]">{t("pricing.title_accent")}</span>
          </AnimatedTitle>

          {/* Toggle Switch */}
          <div className="flex justify-center items-center gap-4 mb-12">
            <span
              className={`text-sm font-bold uppercase tracking-wider transition-colors ${
                billing === "monthly"
                  ? "text-gray-900 dark:text-white"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              {t("pricing.billing.monthly")}
            </span>

            <button
              onClick={() => setBilling(billing === "monthly" ? "yearly" : "monthly")}
              className="relative w-16 h-8 rounded-full bg-gray-200 dark:bg-white/10 border border-gray-300 dark:border-white/10 p-1 transition-colors hover:border-[#D4F458]/50"
              aria-label={t("pricing.billing.toggle_aria")}
            >
              <motion.div
                className="w-6 h-6 rounded-full bg-[#D4F458] shadow-[0_0_10px_#D4F458]"
                animate={{ x: billing === "monthly" ? 0 : 32 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            </button>

            <span
              className={`text-sm font-bold uppercase tracking-wider transition-colors ${
                billing === "yearly"
                  ? "text-gray-900 dark:text-white"
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              {t("pricing.billing.yearly")}{" "}
              <span className="text-[#D4F458] text-[10px] ml-1">
                ({t("pricing.billing.save", { percent: 20 })})
              </span>
            </span>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center max-w-7xl mx-auto">
          {PLANS.map((plan, index) => {
            const isPro = plan.isPopular;

            const name = t(`pricing.plans.${plan.id}.name`);
            const description = t(`pricing.plans.${plan.id}.description`);
            const features = t(`pricing.plans.${plan.id}.features`, { returnObjects: true });

            const monthlyPrice = t(`pricing.plans.${plan.id}.price.monthly`);
            const yearlyPrice = t(`pricing.plans.${plan.id}.price.yearly`);

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className={`relative group rounded-[2.5rem] p-8 transition-all duration-500 ${
                  isPro
                    ? "bg-[#D4F458] dark:bg-[#D4F458]/10 border border-[#D4F458] dark:border-[#D4F458]/50 z-10 scale-105 shadow-[0_25px_50px_-12px_rgba(212,244,88,0.5)] dark:shadow-[0_0_50px_rgba(212,244,88,0.2)]"
                    : "bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-[#D4F458]/50 dark:hover:border-white/30 shadow-xl dark:shadow-none"
                }`}
              >
                {/* Popular Badge */}
                {isPro && (
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2">
                    <div className="bg-black text-[#D4F458] text-xs font-black uppercase tracking-widest py-2 px-6 rounded-full shadow-lg flex items-center gap-2">
                      <Star size={12} fill="#D4F458" />
                      {t("pricing.most_popular")}
                    </div>
                  </div>
                )}

                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                  <div
                    className={`p-3 rounded-2xl ${
                      isPro
                        ? "bg-black text-[#D4F458]"
                        : "bg-gray-100 dark:bg-white/10 text-gray-900 dark:text-white"
                    }`}
                  >
                    <plan.icon size={24} strokeWidth={2.5} />
                  </div>
                  <h3
                    className={`text-xl font-black uppercase italic tracking-wider ${
                      isPro ? "text-black dark:text-[#D4F458]" : "text-gray-900 dark:text-white"
                    }`}
                  >
                    {name}
                  </h3>
                </div>

                {/* Description */}
                <p
                  className={`text-sm font-medium leading-relaxed mb-8 min-h-[40px] ${
                    isPro ? "text-black/70 dark:text-gray-300" : "text-gray-600 dark:text-gray-400"
                  }`}
                >
                  {description}
                </p>

                {/* Price */}
                <div className="mb-8">
                  <div className="flex items-baseline gap-1">
                    <span
                      className={`text-2xl font-bold ${
                        isPro ? "text-black/60 dark:text-gray-500" : "text-gray-500"
                      }`}
                    >
                      $
                    </span>

                    <AnimatePresence mode="wait">
                      <motion.span
                        key={billing}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className={`text-6xl font-black italic tracking-tighter ${
                          isPro ? "text-black dark:text-white" : "text-gray-900 dark:text-white"
                        }`}
                      >
                        {billing === "monthly" ? monthlyPrice : yearlyPrice}
                      </motion.span>
                    </AnimatePresence>
                  </div>

                  <div
                    className={`text-xs font-bold uppercase tracking-widest mt-2 ${
                      isPro ? "text-black/60 dark:text-gray-500" : "text-gray-500"
                    }`}
                  >
                    {t("pricing.billed", {
                      period: billing === "monthly"
                        ? t("pricing.billing.monthly_lower")
                        : t("pricing.billing.yearly_lower"),
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div
                  className={`h-px w-full mb-8 ${
                    isPro ? "bg-black/10 dark:bg-[#D4F458]/20" : "bg-gray-200 dark:bg-white/10"
                  }`}
                />

                {/* Features */}
                <ul className="space-y-4 mb-10">
                  {(Array.isArray(features) ? features : []).map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 min-w-[18px] h-[18px] rounded-full flex items-center justify-center ${
                          isPro
                            ? "bg-black text-[#D4F458]"
                            : "bg-gray-200 dark:bg-white/20 text-gray-700 dark:text-white"
                        }`}
                      >
                        <Check size={10} strokeWidth={4} />
                      </div>
                      <span
                        className={`text-sm font-medium leading-tight ${
                          isPro ? "text-black/80 dark:text-gray-300" : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button with SHINE ANIMATION */}
                <button
                  className={`group/btn relative w-full py-4 rounded-xl font-black uppercase tracking-widest overflow-hidden transition-all duration-300 hover:scale-[1.02] ${
                    isPro
                      ? "bg-black text-[#D4F458] shadow-[0_10px_30px_rgba(0,0,0,0.2)] dark:shadow-[0_0_20px_rgba(212,244,88,0.2)]"
                      : "bg-gray-900 dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200"
                  }`}
                >
                  <span className="relative z-10">{t("pricing.cta")}</span>

                  <div className="absolute top-0 -left-[100%] w-[200%] h-full bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-[-20deg] group-hover/btn:translate-x-[200%] transition-transform duration-700 ease-in-out" />
                </button>

                {/* Background Glow Effect for Pro Card (Dark Mode Only) */}
                {isPro && (
                  <div className="absolute inset-0 bg-gradient-to-b from-[#D4F458]/0 to-[#D4F458]/0 dark:from-[#D4F458]/5 dark:to-transparent pointer-events-none rounded-[2.5rem]" />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Pricing;
