/* eslint-disable no-unused-vars */
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

// Components
import SettingsSidebar from "@/client/pages/settings/components/SettingsSidebar";
import ProfileSection from "@/client/pages/settings/components/ProfileSection";
import PreferenceSection from "@/client/pages/settings/components/PreferenceSection";
import SubscriptionSection from "@/client/pages/settings/components/SubscriptionSection";
import SecuritySection from "@/client/pages/settings/components/SecuritySection";

const SettingsPage = () => {
  const { t } = useTranslation();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState("profile");

  // Optional: allow deep-linking via ?tab=profile|preferences|subscription|security
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const tab = sp.get("tab");
    if (tab && ["profile", "preferences", "subscription", "security"].includes(tab)) {
      setTimeout(() => {
        setActiveTab(tab);
      }, 0);
    }
  }, [location.search]);

  const renderContent = () => {
    switch (activeTab) {
      case "profile":
        return <ProfileSection />;
      case "preferences":
        return <PreferenceSection />;
      case "subscription":
        return <SubscriptionSection />;
      case "security":
        return <SecuritySection />;
      default:
        return <ProfileSection />;
    }
  };

  const tabGhost = useMemo(() => {
    const map = {
      profile: "PROFILE",
      preferences: "PREFERENCES",
      subscription: "SUBSCRIPTION",
      security: "SECURITY",
    };
    return map[activeTab] || "SETTINGS";
  }, [activeTab]);

  return (
    <div className="relative min-h-screen bg-zinc-50 dark:bg-black transition-colors duration-500 pt-28 sm:pt-32 pb-20 overflow-hidden">
      {/* CALMER BACKDROP (light mode tuned) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Soft paper wash */}
        <div className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_0%,rgba(0,0,0,0.035)_0%,transparent_60%)] dark:bg-[radial-gradient(70%_55%_at_50%_0%,rgba(255,255,255,0.06)_0%,transparent_60%)]" />

        {/* ✅ Lime aura effektini buradan ləğv etdim */}

        {/* Calmed blue aura */}
        <div className="absolute bottom-[-16%] right-[-14%] h-[420px] w-[520px] rounded-full bg-blue-500 blur-[190px] opacity-[0.08] dark:opacity-[0.12]" />

        {/* Vignette (soft) */}
        <div className="absolute inset-0 bg-[radial-gradient(75%_70%_at_50%_100%,rgba(0,0,0,0.06)_0%,transparent_55%)] dark:bg-[radial-gradient(75%_70%_at_50%_100%,rgba(255,255,255,0.06)_0%,transparent_55%)]" />

        {/* Subtle grid (light) */}
        <div className="absolute inset-0 opacity-[0.18] dark:opacity-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.06)_1px,transparent_1px)] [background-size:48px_48px]" />

        {/* Tiny noise (very subtle) */}
        <div className="absolute inset-0 opacity-[0.08] dark:opacity-0 mix-blend-multiply bg-[url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%221%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22120%22 height=%22120%22 filter=%22url(%23n)%22 opacity=%220.45%22/%3E%3C/svg%3E')]" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        {/* HEADER */}
        <div className="max-w-5xl mb-14 sm:mb-20">
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-3 mb-6"
          >
            <div className="h-1 w-10 rounded-full bg-[#D4F458]" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-500 dark:text-[#D4F458]">
              {t("main_settings.layout.system_panel")}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="text-5xl sm:text-6xl md:text-8xl font-black italic uppercase tracking-tighter leading-[0.86] text-zinc-950 dark:text-white"
          >
            SYSTEM <br />
            <span className="text-transparent [-webkit-text-stroke:1.5px_rgba(0,0,0,0.12)] dark:[-webkit-text-stroke:1.5px_rgba(255,255,255,0.10)]">
              OVERRIDE.
            </span>
          </motion.h1>

          {/* Thin tactical underline */}
          <div className="mt-7 flex items-center gap-3">
            <span className="h-[2px] w-16 rounded-full bg-gradient-to-r from-transparent via-[#D4F458]/65 to-transparent" />
            <span className="h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-black/10 dark:via-white/15 to-transparent" />
          </div>
        </div>

        {/* MAIN GRID */}
        <div className="flex flex-col lg:flex-row gap-10 xl:gap-12 items-start">
          {/* LEFT: Sidebar */}
          <div className="w-full lg:w-80 lg:sticky lg:top-28 sm:lg:top-32">
            <SettingsSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* Support Card (Glass) */}
            <div className="hidden lg:block mt-8">
              <div className="relative overflow-hidden rounded-[2rem] border border-zinc-200/70 dark:border-white/10 bg-white/55 dark:bg-white/[0.05] backdrop-blur-xl shadow-[0_18px_60px_-26px_rgba(0,0,0,0.45)] p-6">
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute -top-24 -left-24 h-48 w-48 rounded-full bg-[#D4F458]/10 blur-2xl opacity-60" />
                  <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(212,244,88,0.08)_35%,transparent_70%)] opacity-55" />
                </div>

                <div className="relative z-10">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-300 mb-3">
                    {t("main_settings.layout.need_help")}
                  </h4>
                  <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase leading-relaxed mb-4">
                    {t("main_settings.layout.help_desc")}
                  </p>

                  <button
                    type="button"
                    className="group inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#D4F458] hover:underline transition-all"
                  >
                    {t("main_settings.layout.contact_support")}
                    <span className="inline-block h-[2px] w-6 bg-[#D4F458]/70 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                </div>

                <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/45 to-transparent opacity-70" />
              </div>
            </div>
          </div>

          {/* RIGHT: Content */}
          <div className="flex-1 w-full">
            <div className="relative min-h-[640px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 18, filter: "blur(10px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -18, filter: "blur(10px)" }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="relative overflow-hidden rounded-[3rem] border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.05] backdrop-blur-xl shadow-[0_18px_60px_-26px_rgba(0,0,0,0.45)] p-7 sm:p-8 md:p-12"
                >
                  {/* Inner accents (slightly reduced for light comfort) */}
                  <div className="pointer-events-none absolute inset-0">
                    <div className="absolute -top-32 -right-32 h-64 w-64 rounded-full bg-[#D4F458]/10 blur-2xl opacity-55" />
                    <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-zinc-900/5 dark:bg-white/5 blur-2xl opacity-100" />
                    <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(212,244,88,0.08)_35%,transparent_70%)] opacity-50" />
                    <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_20%,rgba(255,255,255,0.42)_0%,transparent_60%)] opacity-60" />
                  </div>

                  <div className="relative z-10">{renderContent()}</div>

                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/45 to-transparent opacity-80" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Ghost Text (calmer in light) */}
      <div className="pointer-events-none absolute -bottom-12 left-0 w-full whitespace-nowrap opacity-[0.012] dark:opacity-[0.018] select-none font-black italic uppercase text-[18vw] text-zinc-950 dark:text-white">
        {tabGhost} PRO-ACCESS
      </div>
    </div>
  );
};

export default SettingsPage;