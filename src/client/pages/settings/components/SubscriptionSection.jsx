/* eslint-disable no-unused-vars */
import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  Crown,
  CheckCircle2,
  CreditCard,
  Calendar,
  Zap,
  ArrowUpRight,
} from "lucide-react";

import { useAuth } from "@/client/features/auth/model/AuthContext";
import useMembership from "@/client/features/membership/model/useMembership";

const SubscriptionSection = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // fallback üçün (səndə user.role / user.subscription da ola bilər)
  const { user } = useAuth();

  // ✅ canonical source
  const { membership, isElite: hookIsElite, cancel, loading, email } = useMembership();

  // ---- tier/status normalize (elite/tactical/free) ----
  const tier = useMemo(() => {
    const raw =
      membership?.tier ||
      user?.subscription ||
      user?.role ||
      (membership?.isElite ? "elite" : "free");

    return String(raw || "free").toLowerCase();
  }, [membership, user]);

  const status = String(membership?.status || "none").toLowerCase(); // "active" | "canceled" | "none"
  const isElite = Boolean(hookIsElite || tier === "elite");
  const isTactical = tier === "tactical";
  const isFree = !email || tier === "free" || status === "none";

  const isActive = status === "active";
  const isCanceled = status === "canceled";

  // ---- dates (from membership record) ----
  const formatDate = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "long",
      day: "2-digit",
    }).format(d);
  };

  const cycleLabel = useMemo(() => {
    const s = membership?.currentPeriodStart;
    const e = membership?.currentPeriodEnd;
    if (!s || !e) return "Monthly Cycle"; // mövcud yazını saxlayıram
    const ds = new Date(s);
    const de = new Date(e);
    const days = (de - ds) / (1000 * 60 * 60 * 24);
    if (!Number.isFinite(days)) return "Monthly Cycle";
    return days > 300 ? "Yearly Cycle" : "Monthly Cycle";
  }, [membership]);

  const nextPayment = useMemo(() => {
    // active plan varsa növbəti ödəniş period end-dir
    if (!isActive) return "—";
    return formatDate(membership?.currentPeriodEnd);
  }, [isActive, membership]);

  const planTitle = useMemo(() => {
    if (isElite) return "Apex Elite";
    if (isTactical) return "Apex Tactical";
    // free
    return "Apex Free";
  }, [isElite, isTactical]);

  const features = [
    "main_settings.subscription.features.exclusive_workouts",
    "main_settings.subscription.features.ai_tracking",
    "main_settings.subscription.features.priority_support",
    "main_settings.subscription.features.no_ads",
  ];

  const ui = useMemo(() => {
    if (isElite) {
      return {
        accentText: "text-amber-500",
        dot: "bg-amber-500 shadow-[0_0_18px_rgba(245,158,11,0.55)]",
        aura: "bg-amber-500/18",
      };
    }
    if (isTactical) {
      return {
        accentText: "text-sky-400",
        dot: "bg-sky-400 shadow-[0_0_18px_rgba(56,189,248,0.55)]",
        aura: "bg-sky-400/16",
      };
    }
    return {
      accentText: "text-[#D4F458]",
      dot: "bg-[#D4F458] shadow-[0_0_18px_rgba(212,244,88,0.55)]",
      aura: "bg-[#D4F458]/14",
    };
  }, [isElite, isTactical]);

  const glassShell =
    "relative overflow-hidden rounded-[2.5rem] border bg-white/55 dark:bg-white/[0.05] backdrop-blur-xl shadow-[0_18px_60px_-26px_rgba(0,0,0,0.45)]";

  const chip =
    "inline-flex items-center gap-2 rounded-full border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-4 py-2";

  const onManage = () => navigate("/membership");

  const onCancel = async () => {
    if (loading) return;
    await cancel(); // LS update
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h3 className="text-3xl sm:text-4xl font-black italic uppercase tracking-tighter text-zinc-950 dark:text-white">
            {t("main_settings.subscription.title")}
          </h3>
          <div className="mt-2 flex items-center gap-3">
            <span className="h-[2px] w-10 rounded-full bg-[#D4F458]" />
            <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em]">
              {t("main_settings.subscription.subtitle")}
            </p>
          </div>
        </div>

        {/* Status pill: active / canceled */}
        {(isActive || isCanceled) && (
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35 }}
            className={[
              "relative overflow-hidden rounded-full px-5 py-2 border",
              "border-zinc-200/70 dark:border-white/10",
              "bg-white/60 dark:bg-white/[0.03]",
              "flex items-center gap-2",
            ].join(" ")}
          >
            <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(255,255,255,0.22)_35%,transparent_70%)] opacity-40" />
            {isElite && <Crown size={14} fill="currentColor" className={`relative z-10 ${ui.accentText}`} />}
            <span className="relative z-10 text-[10px] font-black uppercase tracking-[0.2em] text-zinc-700 dark:text-zinc-200">
              {isActive ? t("main_settings.subscription.active_status") : "CANCELED"}
            </span>
          </motion.div>
        )}
      </div>

      {/* Main Plan Card */}
      <div className={[glassShell, "border-zinc-200/70 dark:border-white/10", "p-6 md:p-10"].join(" ")}>
        {/* Background accents */}
        <div className="pointer-events-none absolute inset-0">
          <div className={["absolute -top-40 -right-40 h-80 w-80 rounded-full blur-2xl opacity-80", ui.aura].join(" ")} />
          <div className="absolute -bottom-44 -left-44 h-96 w-96 rounded-full bg-zinc-900/5 dark:bg-white/5 blur-2xl" />
          <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(212,244,88,0.08)_35%,transparent_70%)] opacity-60" />
          <div className="absolute -right-24 top-10 h-48 w-96 rotate-[-18deg] rounded-[3rem] bg-white/30 dark:bg-white/[0.06] blur-xl opacity-60" />
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row justify-between gap-10">
          {/* Left content */}
          <div className="space-y-7 flex-1">
            <div className="flex items-center justify-between gap-4">
              <div className={chip}>
                <div className={["h-2 w-2 rounded-full", ui.dot].join(" ")} />
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-600 dark:text-zinc-300">
                  {t("main_settings.subscription.current_plan")}
                </span>
              </div>

              <div className="hidden md:block h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-[#D4F458]/45 to-transparent" />
            </div>

            <div>
              <h4 className="text-5xl md:text-6xl font-black italic uppercase tracking-tighter leading-none text-zinc-950 dark:text-white">
                {planTitle}
              </h4>
              <div className="mt-4 h-[2px] w-40 rounded-full bg-gradient-to-r from-transparent via-black/20 dark:via-white/25 to-transparent" />
            </div>

            {/* Features (UI same; logic only) */}
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {features.map((feat, i) => (
                <li
                  key={i}
                  className={[
                    "flex items-center gap-3 text-[10px] font-black uppercase tracking-widest",
                    isFree ? "text-zinc-500/70 dark:text-zinc-400/60" : "text-zinc-600 dark:text-zinc-400",
                  ].join(" ")}
                >
                  <CheckCircle2 size={16} className={isElite ? "text-amber-500" : isTactical ? "text-sky-400" : "text-[#D4F458]"} />
                  {t(feat)}
                </li>
              ))}
            </ul>
          </div>

          {/* Right actions */}
          <div className="flex flex-col justify-end gap-4 min-w-[260px]">
            {/* Active paid plans -> Manage + Cancel */}
            {isActive && !isFree ? (
              <>
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={loading}
                  onClick={onManage}
                  className={[
                    "group relative h-14 w-full rounded-2xl overflow-hidden",
                    "border border-zinc-200/70 dark:border-white/10",
                    "bg-white/65 dark:bg-white/[0.04] backdrop-blur-xl",
                    "shadow-xl",
                    "disabled:opacity-60 disabled:cursor-not-allowed",
                  ].join(" ")}
                >
                  <div className="absolute inset-0 bg-zinc-950 dark:bg-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative z-10 h-full flex items-center justify-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-950 dark:text-white group-hover:text-white dark:group-hover:text-black transition-colors">
                      {t("main_settings.subscription.manage_billing")}
                    </span>
                    <CreditCard
                      size={14}
                      className="text-zinc-700 dark:text-zinc-300 group-hover:text-white dark:group-hover:text-black transition-colors"
                    />
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  disabled={loading}
                  onClick={onCancel}
                  className={[
                    "h-14 w-full rounded-2xl",
                    "border border-white/10 dark:border-white/10",
                    "bg-transparent",
                    "text-zinc-600 dark:text-zinc-400",
                    "font-black uppercase tracking-widest text-[10px]",
                    "transition-all hover:text-red-500 hover:border-red-500/30",
                    "disabled:opacity-60 disabled:cursor-not-allowed",
                  ].join(" ")}
                >
                  {t("main_settings.subscription.cancel_sub")}
                </motion.button>
              </>
            ) : (
              // Free OR canceled -> Upgrade (go to purchase flow)
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading}
                onClick={onManage}
                className={[
                  "group relative h-14 w-full rounded-2xl overflow-hidden",
                  "border border-black/10 dark:border-white/10",
                  "bg-[#D4F458] text-black",
                  "font-black uppercase tracking-widest text-[11px]",
                  "shadow-xl shadow-[#D4F458]/20",
                  "disabled:opacity-60 disabled:cursor-not-allowed",
                ].join(" ")}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {t("main_settings.subscription.upgrade_btn")} <ArrowUpRight size={16} />
                </span>
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute inset-0 bg-white/10" />
                  <div className="absolute -left-1/2 top-0 h-full w-1/2 bg-white/25 skew-x-[-20deg] animate-[shimmer_1.2s_ease-in-out_infinite]" />
                </div>
              </motion.button>
            )}

            {/* tiny status strip */}
            <div className="rounded-2xl border border-zinc-200/70 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
                  APEXPRO
                </span>
                <span className={["h-2 w-2 rounded-full", ui.dot].join(" ")} />
              </div>
              <div className="mt-3 h-2 w-full rounded-full bg-zinc-200/70 dark:bg-white/10 overflow-hidden">
                <div
                  className={[
                    "h-full rounded-full",
                    isElite ? "w-[88%] bg-amber-500" : isTactical ? "w-[66%] bg-sky-400" : "w-[35%] bg-[#D4F458]",
                  ].join(" ")}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={[glassShell, "border-zinc-200/70 dark:border-white/10 p-6"].join(" ")}>
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-24 -left-24 h-48 w-48 rounded-full bg-[#D4F458]/10 blur-2xl opacity-70" />
            <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_20%,rgba(255,255,255,0.45)_0%,transparent_60%)] opacity-70" />
          </div>

          <div className="relative z-10 flex items-center gap-6">
            <div className="h-12 w-12 rounded-2xl border border-zinc-200/70 dark:border-white/10 bg-white/65 dark:bg-white/[0.03] grid place-items-center text-zinc-600 dark:text-zinc-300">
              <Calendar size={20} />
            </div>

            <div className="flex-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400 block mb-1">
                {t("main_settings.subscription.billing_period")}
              </span>
              <span className="text-sm font-black uppercase italic text-zinc-950 dark:text-white">
                {cycleLabel}
              </span>
            </div>
          </div>
        </div>

        <div className={[glassShell, "border-zinc-200/70 dark:border-white/10 p-6"].join(" ")}>
          <div className="pointer-events-none absolute inset-0">
            <div className={["absolute -top-24 -right-24 h-48 w-48 rounded-full blur-2xl opacity-70", ui.aura].join(" ")} />
            <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_20%,rgba(255,255,255,0.45)_0%,transparent_60%)] opacity-70" />
          </div>

          <div className="relative z-10 flex items-center gap-6">
            <div className="h-12 w-12 rounded-2xl border border-zinc-200/70 dark:border-white/10 bg-white/65 dark:bg-white/[0.03] grid place-items-center text-zinc-600 dark:text-zinc-300">
              <Zap size={20} />
            </div>

            <div className="flex-1">
              <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400 block mb-1">
                {t("main_settings.subscription.next_payment")}
              </span>
              <span className="text-sm font-black uppercase italic text-zinc-950 dark:text-white">
                {nextPayment}
              </span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-120%) skewX(-20deg); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translateX(220%) skewX(-20deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default SubscriptionSection;