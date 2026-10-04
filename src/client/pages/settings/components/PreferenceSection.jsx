/* eslint-disable no-unused-vars */
import React from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Moon, Sun, Globe, Check } from "lucide-react";
import { useTheme } from "next-themes";
import { usePreferences } from "@/app/providers/PreferencesProvider";

const PreferenceSection = () => {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage } = usePreferences();

  const languages = [
    { code: "az", label: "Azərbaycan" },
    { code: "en", label: "English" },
  ];

  const isLangActive = (code) => language === code;

  const tileBase =
    "group relative w-full text-left overflow-hidden rounded-3xl border transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F458]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black";

  const tileIdle =
    "border-zinc-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] hover:border-zinc-900/20 dark:hover:border-white/20";

  const tileActive =
    "border-[#D4F458]/70 dark:border-[#D4F458]/70 bg-white dark:bg-black/20 shadow-[0_18px_60px_-26px_rgba(0,0,0,0.45)]";

  const sectionLabel =
    "inline-flex items-center gap-2 rounded-full border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-3 py-1";

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="relative">
        <div className="flex items-end justify-between gap-6">
          <div>
            <h3 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter text-zinc-950 dark:text-white">
              {t("main_settings.preferences.title")}
            </h3>
            <div className="mt-2 flex items-center gap-3">
              <span className="h-[2px] w-10 rounded-full bg-[#D4F458]" />
              <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">
                {t("main_settings.preferences.subtitle")}
              </p>
            </div>
          </div>

          {/* Subtle accent */}
          <div className="hidden sm:block relative w-20 h-10">
            <div className="absolute right-0 top-0 h-10 w-10 rounded-2xl bg-[#D4F458]/20 blur-md" />
            <div className="absolute right-2 top-2 h-6 w-6 rounded-xl border border-[#D4F458]/40 bg-[#D4F458]/10" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10">
        {/* Appearance / Theme Selection */}
        <div className="space-y-5">
          <div className={sectionLabel}>
            <Sun size={14} className="text-zinc-500 dark:text-zinc-400" />
            <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
              {t("main_settings.preferences.display_mode")}
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { id: "light", label: "main_settings.preferences.light_mode", icon: Sun },
              { id: "dark", label: "main_settings.preferences.dark_mode", icon: Moon },
            ].map((mode, idx) => {
              const active = theme === mode.id;

              return (
                <motion.button
                  key={mode.id}
                  type="button"
                  onClick={() => setTheme(mode.id)}
                  aria-pressed={active}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className={[
                    tileBase,
                    active ? tileActive : tileIdle,
                    "p-5 sm:p-6",
                  ].join(" ")}
                >
                  {/* Background accents */}
                  <div className="pointer-events-none absolute inset-0">
                    <div className="absolute -top-24 -right-24 h-48 w-48 rounded-full bg-[#D4F458]/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute -bottom-28 -left-28 h-56 w-56 rounded-full bg-zinc-900/5 dark:bg-white/5 blur-2xl opacity-100" />
                    <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(212,244,88,0.08)_35%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  {/* Content */}
                  <div className="relative flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div
                        className={[
                          "grid place-items-center rounded-2xl border",
                          "h-12 w-12",
                          active
                            ? "border-[#D4F458]/40 bg-[#D4F458]/15 text-zinc-950 dark:text-white"
                            : "border-zinc-200/70 dark:border-white/10 bg-zinc-100/70 dark:bg-white/[0.04] text-zinc-600 dark:text-zinc-300",
                        ].join(" ")}
                      >
                        <mode.icon size={20} />
                      </div>

                      <div className="flex flex-col gap-1">
                        <span
                          className={[
                            "font-black uppercase tracking-widest text-xs",
                            active ? "text-zinc-950 dark:text-white" : "text-zinc-600 dark:text-zinc-400",
                          ].join(" ")}
                        >
                          {t(mode.label)}
                        </span>

                        {/* “Performance bar” (no extra text) */}
                        <div className="h-[3px] w-20 rounded-full bg-zinc-200/70 dark:bg-white/10 overflow-hidden">
                          <div
                            className={[
                              "h-full rounded-full transition-all duration-300",
                              active ? "w-[75%] bg-[#D4F458]" : "w-[35%] bg-zinc-400/50 dark:bg-zinc-600/60",
                            ].join(" ")}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Selected badge */}
                    <div className="flex items-center gap-2">
                      {active && (
                        <span className="inline-flex items-center justify-center h-9 w-9 rounded-2xl border border-[#D4F458]/40 bg-[#D4F458]/15">
                          <Check size={18} className="text-[#D4F458]" />
                        </span>
                      )}
                      <span
                        className={[
                          "h-10 w-[2px] rounded-full transition-opacity",
                          active ? "opacity-60 bg-[#D4F458]" : "opacity-0 bg-zinc-300",
                        ].join(" ")}
                      />
                    </div>
                  </div>

                  {/* Bottom edge */}
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Language Selection */}
        <div className="space-y-5">
          <div className={sectionLabel}>
            <Globe size={14} className="text-zinc-500 dark:text-zinc-400" />
            <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
              {t("main_settings.preferences.language")}
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {languages.map((lang, idx) => {
              const active = isLangActive(lang.code);

              return (
                <motion.button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={active}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className={[
                    tileBase,
                    active ? tileActive : tileIdle,
                    "p-5 sm:p-6",
                  ].join(" ")}
                >
                  {/* Background accents */}
                  <div className="pointer-events-none absolute inset-0">
                    <div className="absolute -top-24 -left-24 h-48 w-48 rounded-full bg-[#D4F458]/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_20%,rgba(212,244,88,0.10)_0%,transparent_60%)] opacity-100" />
                  </div>

                  <div className="relative flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {/* Code chip */}
                      <div
                        className={[
                          "min-w-12 h-12 px-3 rounded-2xl grid place-items-center border font-black uppercase tracking-[0.25em] text-xs",
                          active
                            ? "border-[#D4F458]/40 bg-[#D4F458]/15 text-zinc-950 dark:text-white"
                            : "border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-400",
                        ].join(" ")}
                      >
                        {lang.code}
                      </div>

                      {/* Label */}
                      <span
                        className={[
                          "font-black uppercase tracking-widest text-xs",
                          active ? "text-zinc-950 dark:text-white" : "text-zinc-600 dark:text-zinc-400",
                        ].join(" ")}
                      >
                        {lang.label}
                      </span>
                    </div>

                    {/* Selector */}
                    <div className="flex items-center gap-3">
                      <span
                        className={[
                          "h-3 w-3 rounded-full border transition-all",
                          active
                            ? "border-[#D4F458] bg-[#D4F458] shadow-[0_0_16px_rgba(212,244,88,0.65)]"
                            : "border-zinc-300 dark:border-white/20 bg-transparent",
                        ].join(" ")}
                      />
                      <span
                        className={[
                          "h-10 w-[2px] rounded-full transition-opacity",
                          active ? "opacity-60 bg-[#D4F458]" : "opacity-0 bg-zinc-300",
                        ].join(" ")}
                      />
                    </div>
                  </div>

                  {/* Bottom edge */}
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4F458]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreferenceSection;