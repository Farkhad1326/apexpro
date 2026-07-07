import React, { useEffect, useState } from "react";
import { ArrowRight, PlayCircle, Target, Activity, Users } from "lucide-react";
import { useTranslation } from "react-i18next";

import heroLight from "@/shared/assets/images/hero_athlete_sprint.png";
import heroDark from "@/shared/assets/images/hero_athlete_sprint_dark.png";

const PremiumHeroSection = () => {
  const { t } = useTranslation();
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const parallax = scrollY * 0.25;

  const stats = [
    {
      icon: Target,
      value: "98%",
      label: t("premium_hero.stats.accuracy.label"),
      hint: t("premium_hero.stats.accuracy.hint"),
    },
    {
      icon: Activity,
      value: "24/7",
      label: t("premium_hero.stats.tracking.label"),
      hint: t("premium_hero.stats.tracking.hint"),
    },
    {
      icon: Users,
      value: "500+",
      label: t("premium_hero.stats.athletes.label"),
      hint: t("premium_hero.stats.athletes.hint"),
    },
  ];

  const quickChips = [
    t("premium_hero.quick_chips.workout_builder"),
    t("premium_hero.quick_chips.store_plans"),
    t("premium_hero.quick_chips.progress_tracker"),
  ];

  return (
    <section className="relative w-full min-h-[100svh] flex flex-col justify-center overflow-hidden isolate bg-background text-foreground">
      {/* ===================== BACKGROUND ===================== */}
      <div className="absolute inset-0 -z-20 pointer-events-none">
        {/* LIGHT MODE BACKGROUND IMAGE */}
        <div
          className="absolute inset-0 block dark:hidden"
          style={{ transform: `translateY(${parallax}px)` }}
        >
          <img
            src={heroLight}
            alt={t("premium_hero.a11y.hero_light_alt")}
            className="h-full w-full object-cover object-center md:object-[85%_center]"
            draggable="false"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/40 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_35%,transparent_0%,rgba(0,0,0,0.05)_78%)]" />
        </div>

        {/* DARK MODE BACKGROUND IMAGE */}
        <div
          className="absolute inset-0 hidden dark:block"
          style={{ transform: `translateY(${parallax}px)` }}
        >
          <img
            src={heroDark}
            alt={t("premium_hero.a11y.hero_dark_alt")}
            className="h-full w-full object-cover object-center md:object-[85%_center]"
            draggable="false"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_38%,transparent_0%,rgba(0,0,0,0.55)_80%)]" />
        </div>

        {/* Ultra subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.06] dark:opacity-[0.08]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)
            `,
            backgroundSize: "180px 180px",
            maskImage:
              "radial-gradient(ellipse 120% 90% at 30% 40%, black 0%, transparent 72%)",
          }}
        />

        {/* Brand glow - Emerald in Light, Lime in Dark */}
        <div className="absolute -top-44 left-[-12%] h-[540px] w-[540px] rounded-full blur-3xl bg-emerald-500/10 dark:bg-accent/20" />
      </div>

      {/* ===================== CONTENT ===================== */}
      <div className="relative z-10 w-full pt-28 pb-24 md:pt-32 md:pb-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:max-w-[1400px]">
          <div className="max-w-3xl flex flex-col gap-6 sm:gap-8 md:gap-10">
            {/* Badge */}
            <div className="inline-flex items-center gap-3 w-fit animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="flex items-center gap-2 md:gap-3 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-background/50 dark:bg-black/40 backdrop-blur-xl border border-border/50 shadow-sm">
                <span className="relative flex h-2 w-2 md:h-2.5 md:w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500/60 dark:bg-accent/60 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 md:h-2.5 md:w-2.5 rounded-full bg-emerald-600 dark:bg-accent" />
                </span>

                <span className="text-[9px] sm:text-[10px] md:text-[11px] font-extrabold uppercase tracking-[0.2em] md:tracking-[0.22em] text-foreground/90 whitespace-nowrap">
                  {t("premium_hero.badge")}
                </span>
              </div>
            </div>

            {/* Headline */}
            <div className="flex flex-col gap-3 md:gap-4 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100">
              <h1 className="uppercase italic font-black tracking-tight md:tracking-[-0.045em] leading-[0.95] md:leading-[0.9] text-[42px] sm:text-6xl md:text-7xl lg:text-[88px]">
                <span
                  className="
                    text-foreground
                    md:text-transparent
                    md:[-webkit-text-stroke:2px_#09090b]
                    dark:md:[-webkit-text-stroke:2px_white]
                    mr-1.5 md:mr-3
                  "
                >
                  {t("premium_hero.headline.prefix")}
                </span>

                <span className="text-emerald-600 dark:text-accent transition-colors duration-500">
                  {t("premium_hero.headline.accent")}
                </span>
                <span className="text-foreground">{t("premium_hero.headline.punct")}</span>
              </h1>

              <p className="text-[14px] sm:text-[15px] md:text-lg leading-relaxed text-muted-foreground max-w-xl font-medium">
                {t("premium_hero.subtitle")}
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center pt-2 animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-200">
              <button
                className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-600 to-emerald-400 dark:from-accent dark:to-[#b8dc2a] text-black font-black uppercase tracking-[0.18em] text-xs rounded-xl shadow-[0_0_20px_rgba(5,150,105,0.3)] dark:shadow-[0_0_20px_rgba(212,244,88,0.3)] hover:shadow-[0_0_30px_rgba(5,150,105,0.5)] dark:hover:shadow-[0_0_30px_rgba(212,244,88,0.5)] transition-all duration-300 hover:scale-[1.02] active:scale-95 overflow-hidden w-full sm:w-auto"
                aria-label={t("premium_hero.a11y.start_training")}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <span className="relative flex items-center gap-2">
                  {t("premium_hero.cta.primary")}
                  <ArrowRight
                    size={18}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </span>
              </button>

              <button
                className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl border border-zinc-200 dark:border-white/10 bg-white/40 dark:bg-black/20 backdrop-blur-md hover:bg-white/60 dark:hover:bg-white/10 transition-all w-full sm:w-auto"
                aria-label={t("premium_hero.a11y.watch_demo")}
              >
                <PlayCircle
                  size={18}
                  className="text-foreground/80 group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors"
                />
                <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-foreground/80">
                  {t("premium_hero.cta.secondary")}
                </span>
              </button>
            </div>

            {/* Stats Block */}
            <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 max-w-2xl animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300">
              {stats.map((s, idx) => {
                const Icon = s.icon;
                return (
                  <div
                    key={idx}
                    className="group relative overflow-hidden rounded-xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/30 backdrop-blur-md px-4 py-3 md:px-5 md:py-4 transition-all duration-300 hover:bg-white/60 dark:hover:bg-white/5 hover:border-emerald-500/30 dark:hover:border-accent/30"
                  >
                    {/* Hover Glow */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 dark:bg-accent/10 blur-2xl rounded-full -translate-y-1/2 translate-x-1/2" />
                    </div>

                    <div className="relative flex items-center gap-3 md:gap-4">
                      {/* Icon Box */}
                      <div className="shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-lg bg-emerald-500/10 dark:bg-accent/10 border border-emerald-500/20 dark:border-accent/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <Icon size={20} className="text-emerald-600 dark:text-accent" />
                      </div>

                      {/* Text Content */}
                      <div className="flex flex-col justify-center min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl md:text-2xl font-black tracking-tight text-foreground leading-none">
                            {s.value}
                          </span>
                          <span className="text-[10px] md:text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 whitespace-nowrap">
                            {s.label}
                          </span>
                        </div>
                        <p className="text-[10px] md:text-[11px] text-muted-foreground truncate opacity-80 mt-0.5">
                          {s.hint}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Nav Chips */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 opacity-80 animate-in fade-in duration-1000 delay-500">
              {quickChips.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-accent shadow-[0_0_8px_rgba(16,185,129,0.5)] dark:shadow-[0_0_8px_rgba(212,244,88,0.5)]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ===================== SCROLL INDICATOR ===================== */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none animate-in fade-in duration-1000 delay-700">
        <div className="flex flex-col items-center gap-2 opacity-70">
          <span className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-muted-foreground">
            {t("premium_hero.scroll")}
          </span>

          <div className="relative w-6 h-10 rounded-full border border-foreground/20 bg-background/20 backdrop-blur-sm">
            <span className="absolute left-1/2 top-2 -translate-x-1/2 w-[2px] h-[6px] rounded-full bg-emerald-600 dark:bg-accent animate-scrollDot" />
          </div>
        </div>
      </div>

      {/* Animation Keyframes */}
      <style>{`
        @keyframes scrollDot {
          0% { transform: translate(-50%, 0); opacity: 1; }
          50% { transform: translate(-50%, 12px); opacity: 0.4; }
          100% { transform: translate(-50%, 0); opacity: 1; }
        }
        .animate-scrollDot {
          animation: scrollDot 1.5s cubic-bezier(0.45, 0, 0.55, 1) infinite;
        }
      `}</style>
    </section>
  );
};

export default PremiumHeroSection;