/* eslint-disable no-unused-vars */
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, ArrowRight, Scale, Ruler, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { cx } from "@/client/features/store/lib/helpers";

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

const BmiScanner = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [height, setHeight] = useState(180);
  const [weight, setWeight] = useState(75);

  const { bmiText, statusKey, color, glow, border, accent, pct } = useMemo(() => {
    const h = clamp(Number(height) || 0, 140, 220);
    const w = clamp(Number(weight) || 0, 40, 160);

    const heightM = h / 100;
    const raw = heightM > 0 ? w / (heightM * heightM) : 0;
    const bmi = Number.isFinite(raw) ? raw : 0;

    let key = "healthy";
    // ✅ RƏNG DƏYİŞİKLİYİ: Light rejimdə Emerald, Dark rejimdə Lime
    let col = "text-emerald-600 dark:text-[#D4F458]";
    let glw = "shadow-[0_0_70px_rgba(16,185,129,0.14)] dark:shadow-[0_0_70px_rgba(212,244,88,0.14)]";
    let brd = "border-emerald-500/30 dark:border-[#D4F458]/30";
    let acc = "bg-emerald-600 dark:bg-[#D4F458]";

    if (bmi < 18.5) {
      key = "underweight";
      col = "text-sky-500";
      glw = "shadow-[0_0_70px_rgba(56,189,248,0.14)]";
      brd = "border-sky-500/30";
      acc = "bg-sky-500";
    } else if (bmi >= 25 && bmi < 30) {
      key = "overweight";
      col = "text-amber-400";
      glw = "shadow-[0_0_70px_rgba(251,191,36,0.14)]";
      brd = "border-amber-400/30";
      acc = "bg-amber-400";
    } else if (bmi >= 30) {
      key = "obese";
      col = "text-rose-600";
      glw = "shadow-[0_0_70px_rgba(244,63,94,0.14)]";
      brd = "border-rose-600/30";
      acc = "bg-rose-600";
    }

    // Gauge range: 12..40 (practical visual clamp)
    const minB = 12;
    const maxB = 40;
    const p = clamp((bmi - minB) / (maxB - minB), 0, 1);

    return {
      bmiText: bmi.toFixed(1),
      statusKey: key,
      color: col,
      glow: glw,
      border: brd,
      accent: acc,
      pct: p,
    };
  }, [height, weight]);

  const statusLabel = t(`bmi_scanner.status.${statusKey}`);

  const controls = [
    {
      key: "height",
      label: t("bmi_scanner.height_label", "Height"),
      val: height,
      set: setHeight,
      min: 140,
      max: 220,
      unit: t("bmi_scanner.unit_cm", "CM"),
      Icon: Ruler,
    },
    {
      key: "weight",
      label: t("bmi_scanner.weight_label", "Weight"),
      val: weight,
      set: setWeight,
      min: 40,
      max: 160,
      unit: t("bmi_scanner.unit_kg", "KG"),
      Icon: Scale,
    },
  ];

  // Gauge geometry
  const r = 74;
  const c = 2 * Math.PI * r;
  const dash = c * 0.72;
  const offset = dash * (1 - pct);

  // Needle sweep (relative to "up" direction)
  const needleDeg = -130 + pct * 260;

  return (
    <section className="relative py-24 overflow-hidden bg-transparent">
      {/* Ambient background (light-mode friendly) */}
      <div className="pointer-events-none absolute inset-0">
        {/* lime/emerald glow */}
        <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-emerald-500/10 dark:bg-[#D4F458]/10 blur-3xl" />
        {/* soft violet glow to match your mock */}
        <div className="absolute -bottom-56 left-1/2 h-[680px] w-[680px] -translate-x-1/2 rounded-full bg-[rgba(120,119,198,0.18)] blur-3xl dark:bg-white/5" />
        {/* top vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(0,0,0,0.06),transparent_55%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.08),transparent_55%)]" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="flex flex-col lg:flex-row items-start justify-between gap-14 lg:gap-8 max-w-7xl mx-auto">
          {/* LEFT */}
          <div className="flex-1 w-full max-w-2xl">
            <div className="flex items-center gap-3 mb-10">
              {/* keep pill dark like your mock */}
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/60 px-4 py-2 backdrop-blur-xl">
                <Zap size={14} className="text-emerald-500 dark:text-[#D4F458] fill-current" />
                <span className="text-[10px] font-black uppercase tracking-[0.42em] text-emerald-500 dark:text-[#D4F458]">
                  {t("bmi_scanner.badge", "QUICK SCAN")}
                </span>
              </span>

              <span className="hidden md:inline-flex text-[10px] font-black uppercase tracking-[0.42em] text-zinc-700 dark:text-zinc-500">
                {t("bmi_scanner.subtitle", "TRAIN SMARTER. MOVE SHARPER.")}
              </span>
            </div>

            <h2 className="text-[3.3rem] sm:text-[4.2rem] md:text-[5.4rem] font-black italic uppercase tracking-tight leading-[0.86]">
              <span className="text-zinc-950 dark:text-white block">
                {t("bmi_scanner.title_line1", "KNOW YOUR")}
              </span>
              <span
                className={cx(
                  "text-transparent block mt-2",
                  "[-webkit-text-stroke:1px_rgba(0,0,0,0.18)] dark:[-webkit-text-stroke:1px_rgba(255,255,255,0.22)]"
                )}
              >
                {t("bmi_scanner.title_line2", "BASELINE.")}
              </span>
            </h2>

            <div className="mt-8 max-w-xl">
              <p className="text-zinc-700 dark:text-zinc-400 font-semibold tracking-wide text-sm leading-relaxed">
                {t(
                  "bmi_scanner.desc",
                  "A fast body-mass check to set a clearer starting point — then we route you into the right protocol."
                )}
              </p>
            </div>

            {/* Controls */}
            <div className="mt-12 space-y-10">
              {controls.map((item) => {
                const pctLocal = ((item.val - item.min) / (item.max - item.min)) * 100;
                const left = clamp(pctLocal, 0, 100);

                return (
                  <div key={item.key} className="group">
                    <div className="flex items-end justify-between gap-6 mb-4">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/60">
                          <item.Icon size={16} className="text-zinc-950/80 dark:text-white/80" />
                        </span>
                        <div>
                          <div className="text-[11px] font-black uppercase tracking-[0.36em] text-zinc-600 group-hover:text-zinc-950 dark:text-zinc-500 dark:group-hover:text-white/90 transition-colors">
                            {item.label}
                          </div>
                          <div className="text-xs text-zinc-600 dark:text-zinc-500">
                            {item.min}–{item.max} {item.unit}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-4xl md:text-5xl font-black italic tracking-tight text-zinc-950 dark:text-white leading-none">
                          {item.val}
                          <span className="ml-2 text-[10px] font-black uppercase tracking-[0.28em] text-zinc-600 dark:text-zinc-500 italic">
                            {item.unit}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="relative">
                      <div className="relative h-2 w-full rounded-full bg-zinc-200/80 border border-black/5 overflow-hidden dark:bg-zinc-900/70 dark:border-white/5">
                        {/* Fill */}
                        <motion.div
                          className="absolute inset-y-0 left-0 bg-emerald-500 dark:bg-gradient-to-r dark:from-[#D4F458] dark:to-white/60"
                          animate={{ width: `${left}%` }}
                          transition={{ duration: 0.18 }}
                        />
                        {/* Thumb */}
                        <motion.div
                          className="absolute top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] ring-2 ring-black/10 dark:shadow-[0_10px_30px_rgba(0,0,0,0.55)] dark:ring-white/10"
                          animate={{ left: `${left}%` }}
                          transition={{ duration: 0.18 }}
                          style={{ transform: "translate(-50%, -50%)" }}
                        />
                        <input
                          type="range"
                          min={item.min}
                          max={item.max}
                          value={item.val}
                          onChange={(e) => item.set(Number(e.target.value))}
                          aria-label={item.label}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>

                      <div className="pointer-events-none absolute -bottom-6 left-0 right-0 h-px bg-gradient-to-r from-transparent via-black/10 to-transparent dark:via-white/10" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT — keep dark card (matches your mock) */}
          <div className="lg:w-[34%] w-full max-w-[380px]">
            <div
              className={cx(
                "relative rounded-[2.75rem] border bg-zinc-950/75 backdrop-blur-2xl overflow-hidden",
                "shadow-[0_40px_120px_rgba(0,0,0,0.25)] dark:shadow-[0_40px_120px_rgba(0,0,0,0.55)]",
                border,
                glow
              )}
            >
              {/* Tech grid */}
              <div className="pointer-events-none absolute inset-0 opacity-[0.22]">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:18px_18px]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(16,185,129,0.10),transparent_45%)] dark:bg-[radial-gradient(circle_at_30%_20%,rgba(212,244,88,0.10),transparent_45%)]" />
              </div>

              {/* Scan line */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-25">
                <motion.div
                  animate={{ y: ["-10%", "110%", "-10%"] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: "linear" }}
                  className="absolute left-0 right-0 h-[2px] bg-emerald-500 dark:bg-[#D4F458]"
                />
              </div>

              <div className="relative px-8 pt-10 pb-8">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.42em] text-zinc-500">
                      {t("bmi_scanner.index_label", "BMI SCORE")}
                    </div>
                    <div className="mt-2 text-xs text-zinc-400">
                      {t("bmi_scanner.index_subtitle", "Body Mass Index")}
                    </div>
                  </div>

                  <span
                    className={cx(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[10px] font-black uppercase tracking-[0.26em] bg-black/40",
                      border,
                      color
                    )}
                  >
                    <Activity size={14} className="animate-pulse" />
                    {statusLabel}
                  </span>
                </div>

                {/* Gauge */}
                <div className="mt-10 flex items-center justify-center">
                  <div className="relative h-[220px] w-[220px]">
                    {/* Arc */}
                    <svg viewBox="0 0 200 200" className="h-full w-full -rotate-[135deg]">
                      {/* Track (use currentColor so we can control via class) */}
                      <circle
                        cx="100"
                        cy="100"
                        r={r}
                        fill="none"
                        stroke="currentColor"
                        className="text-white/10"
                        strokeWidth="14"
                        strokeLinecap="round"
                        strokeDasharray={`${dash} ${c}`}
                      />
                      {/* Progress */}
                      <motion.circle
                        cx="100"
                        cy="100"
                        r={r}
                        fill="none"
                        stroke="currentColor"
                        className={cx(color)}
                        strokeWidth="14"
                        strokeLinecap="round"
                        strokeDasharray={`${dash} ${c}`}
                        animate={{ strokeDashoffset: offset }}
                        initial={false}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        style={{ strokeDashoffset: offset }}
                      />
                    </svg>

                    {/* ✅ Precise needle (SVG pivot at 100,100) */}
                    <motion.svg viewBox="0 0 200 200" className="absolute inset-0">
                      <motion.g
                        animate={{ rotate: needleDeg }}
                        initial={false}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        style={{ transformOrigin: "100px 100px" }}
                      >
                        {/* Needle shadow */}
                        <line
                          x1="100"
                          y1="104"
                          x2="100"
                          y2="30"
                          stroke="rgba(0,0,0,0.35)"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        {/* Needle body */}
                        <line
                          x1="100"
                          y1="104"
                          x2="100"
                          y2="30"
                          stroke="rgba(255,255,255,0.88)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        {/* Tip triangle */}
                        <path
                          d="M100 24 L94 34 L106 34 Z"
                          fill="rgba(255,255,255,0.90)"
                        />
                      </motion.g>
                    </motion.svg>

                    {/* Center cap */}
                    <div
                      className={cx(
                        "absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white/10",
                        accent
                      )}
                    />
                    <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-md" />

                    {/* Center number */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={bmiText}
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 1.04 }}
                          transition={{ duration: 0.18 }}
                          className={cx("text-[4.8rem] font-black italic tracking-tight leading-none", color)}
                        >
                          {bmiText}
                        </motion.div>
                      </AnimatePresence>

                      <div className="mt-2 text-[10px] font-black uppercase tracking-[0.34em] text-zinc-500">
                        {t("bmi_scanner.gauge_hint", "RANGE 12–40")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Input summary */}
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                    <div className="text-[10px] font-black uppercase tracking-[0.34em] text-zinc-500">
                      {t("bmi_scanner.height_label", "Height")}
                    </div>
                    <div className="mt-1 text-lg font-black italic text-white">
                      {height}{" "}
                      <span className="text-[10px] font-black uppercase tracking-[0.28em] text-zinc-500 italic">
                        {t("bmi_scanner.unit_cm", "CM")}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                    <div className="text-[10px] font-black uppercase tracking-[0.34em] text-zinc-500">
                      {t("bmi_scanner.weight_label", "Weight")}
                    </div>
                    <div className="mt-1 text-lg font-black italic text-white">
                      {weight}{" "}
                      <span className="text-[10px] font-black uppercase tracking-[0.28em] text-zinc-500 italic">
                        {t("bmi_scanner.unit_kg", "KG")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* CTA */}
                <div className="mt-8">
                  <button
                    onClick={() => navigate("/assessment")}
                    className={cx(
                      "group relative w-full h-14 rounded-2xl overflow-hidden",
                      "bg-white text-black font-black uppercase tracking-[0.22em] text-[10px]",
                      "shadow-[0_25px_60px_rgba(0,0,0,0.55)]",
                      "transition-transform active:scale-[0.98] hover:scale-[1.02]"
                    )}
                  >
                    <div className="relative w-full h-full">
                      <div className="absolute inset-0 flex items-center justify-center gap-2 transition-transform duration-500 group-hover:-translate-y-full">
                        {t("bmi_scanner.cta", "START PROTOCOL")}
                        <ArrowRight size={14} />
                      </div>

                      <div className="absolute inset-0 flex items-center justify-center gap-2 translate-y-full group-hover:translate-y-0 transition-transform duration-500 bg-emerald-500 dark:bg-[#D4F458] text-black">
                        {t("bmi_scanner.cta_hover", "INITIALIZE SCAN")}{" "}
                        <Zap size={14} fill="currentColor" />
                      </div>
                    </div>
                  </button>

                  <p className="mt-4 text-xs text-zinc-500 leading-relaxed">
                    {t(
                      "bmi_scanner.note",
                      "BMI is a screening metric. For health decisions, consult a professional."
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Background cinematic text */}
      <div className="absolute -bottom-10 left-0 w-full whitespace-nowrap opacity-[0.015] select-none pointer-events-none">
        <span className="text-[20vw] font-black italic uppercase leading-none text-black dark:text-white">
          {t("bmi_scanner.bg_text", "PERFORMANCE. RESILIENCE. POWER.")}
        </span>
      </div>
    </section>
  );
};

export default BmiScanner;