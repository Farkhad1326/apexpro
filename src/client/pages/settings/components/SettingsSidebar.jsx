/* eslint-disable no-unused-vars */
import React from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { User, Settings, Shield, CreditCard, ChevronRight } from "lucide-react";

const SettingsSidebar = ({ activeTab, setActiveTab }) => {
  const { t } = useTranslation();

  const menuItems = [
    { id: "profile", label: "main_settings.menu.profile", icon: User },
    { id: "preferences", label: "main_settings.menu.preferences", icon: Settings },
    { id: "subscription", label: "main_settings.menu.subscription", icon: CreditCard },
    { id: "security", label: "main_settings.menu.security", icon: Shield },
  ];

  return (
    <nav className="relative">
      {/* Glass rail (container) */}
      <div className="relative overflow-hidden rounded-[2rem] border border-zinc-200/70 dark:border-white/10 bg-white/55 dark:bg-white/[0.05] backdrop-blur-xl shadow-[0_18px_60px_-26px_rgba(0,0,0,0.45)]">
        {/* subtle gradients */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-28 -left-28 h-56 w-56 rounded-full bg-[#D4F458]/12 blur-2xl opacity-70" />
          <div className="absolute -bottom-36 -right-36 h-72 w-72 rounded-full bg-zinc-900/5 dark:bg-white/5 blur-2xl opacity-100" />
          <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(212,244,88,0.10)_35%,transparent_70%)] opacity-60" />
        </div>

        {/* scroll wrapper */}
        <div className="relative flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-visible p-2 pb-3 lg:pb-2 no-scrollbar">
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={[
                  "group relative flex items-center gap-3",
                  "px-5 py-4 lg:px-6 lg:py-4",
                  "rounded-2xl whitespace-nowrap",
                  "font-black uppercase tracking-[0.15em] text-[10px] md:text-xs",
                  "transition-all duration-300",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F458]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black",
                  isActive
                    ? "text-zinc-950 dark:text-black"
                    : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white",
                ].join(" ")}
              >
                {/* Active glass slab */}
                {isActive && (
                  <motion.div
                    layoutId="settingsActiveTab"
                    transition={{ type: "spring", bounce: 0.18, duration: 0.6 }}
                    className="absolute inset-0 rounded-2xl pointer-events-none overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-white/70 dark:bg-[#D4F458]/80 backdrop-blur-2xl" />
                    <div className="absolute inset-0 border border-black/10 dark:border-black/15" />
                    <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_20%,rgba(255,255,255,0.55)_0%,transparent_60%)] opacity-80" />
                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-black/25 to-transparent opacity-60" />
                  </motion.div>
                )}

                {/* Idle glass hover */}
                {!isActive && (
                  <div className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute inset-0 bg-white/45 dark:bg-white/[0.04] backdrop-blur-xl" />
                    <div className="absolute inset-0 border border-zinc-900/10 dark:border-white/10" />
                    <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(212,244,88,0.10)_35%,transparent_70%)] opacity-70" />
                  </div>
                )}

                {/* left accent bar (Nike/GymShark edge) */}
                <span
                  className={[
                    "absolute left-0 top-1/2 -translate-y-1/2",
                    "h-8 w-[3px] rounded-full",
                    "transition-all duration-300",
                    isActive
                      ? "bg-[#D4F458] dark:bg-black opacity-100"
                      : "bg-zinc-300 dark:bg-white/20 opacity-0 group-hover:opacity-80",
                  ].join(" ")}
                />

                {/* Icon */}
                <div
                  className={[
                    "relative z-10 grid place-items-center",
                    "h-10 w-10 rounded-2xl border",
                    isActive
                      ? "border-black/10 dark:border-black/10 bg-black/5 dark:bg-black/15"
                      : "border-zinc-200/70 dark:border-white/10 bg-white/50 dark:bg-white/[0.03]",
                  ].join(" ")}
                >
                  <Icon
                    size={18}
                    className={[
                      "transition-transform duration-300 group-hover:scale-110",
                      isActive ? "opacity-100" : "opacity-70",
                    ].join(" ")}
                  />
                </div>

                {/* Label */}
                <span className="relative z-10">{t(item.label)}</span>

                {/* Subscription indicator dot */}
                {item.id === "subscription" && (
                  <span
                    className={[
                      "relative z-10 ml-1 h-2 w-2 rounded-full",
                      isActive
                        ? "bg-black/70 dark:bg-black shadow-[0_0_14px_rgba(0,0,0,0.35)]"
                        : "bg-[#D4F458] shadow-[0_0_14px_rgba(212,244,88,0.55)]",
                    ].join(" ")}
                  />
                )}

                {/* Right arrow hint (desktop only) */}
                <ChevronRight
                  size={16}
                  className={[
                    "relative z-10 ml-auto hidden lg:block",
                    "transition-all duration-300",
                    isActive ? "opacity-80" : "opacity-0 group-hover:opacity-60",
                  ].join(" ")}
                />
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default SettingsSidebar;