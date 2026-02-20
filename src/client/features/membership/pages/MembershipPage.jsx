import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LogIn,
  ArrowRight,
  Sparkles,
  BadgeCheck,
  CreditCard,
  Zap,
} from "lucide-react";

import { Card } from "@/shared/ui/shared/card";
import { Button } from "@/shared/ui/shared/button";

import { useAuth } from "@/client/features/auth/model/AuthContext";
import useMembership from "@/client/features/membership/model/useMembership";
import { PLANS, PLAN_IDS } from "@/client/features/membership/model/membership.constants";

import EliteBadge from "@/client/features/membership/components/EliteBadge";
import EliteBenefits from "@/client/features/membership/components/EliteBenefits";
import PlanCard from "@/client/features/membership/components/PlanCard";

function SoftDivider() {
  return <div className="h-px w-full bg-black/10 dark:bg-white/10" />;
}

export default function MembershipPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isElite, membership, upgrade, cancel, refresh, loading } = useMembership();
  const location = useLocation();
  const navigate = useNavigate();

  const [busyPlanId, setBusyPlanId] = useState(null);
  const [error, setError] = useState("");

  const plans = useMemo(() => {
    return [
      PLANS?.[PLAN_IDS.ELITE_MONTHLY],
      PLANS?.[PLAN_IDS.ELITE_YEARLY],
    ].filter(Boolean);
  }, []);

  const fromPath =
    location?.state?.from?.pathname
      ? `${location.state.from.pathname}${location.state.from.search || ""}`
      : "/dashboard";

  // Not logged in → allow page, but show login CTA
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <Card className="p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl border p-2 bg-white/60 dark:bg-white/5">
              <LogIn className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-semibold">
                {t("membership.login.title")}
              </h1>
              <p className="mt-2 text-sm opacity-75">
                {t("membership.login.desc")}
              </p>

              <Button
                className="mt-5 gap-2"
                onClick={() => navigate("/auth", { state: { from: location } })}
              >
                {t("membership.login.cta")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const handleSelectPlan = async (planId) => {
    try {
      setError("");
      setBusyPlanId(planId);

      const result = await upgrade(planId);
      const after = await refresh();

      const ok =
        Boolean(result?.isElite) ||
        Boolean(after?.membership?.isElite) ||
        Boolean(after?.isElite);

      if (!ok) {
        setError(t("membership.errors.upgrade_failed"));
        return;
      }

      navigate("/membership/success", {
        state: { from: location?.state?.from || { pathname: fromPath } },
      });
    } catch {
      setError(t("membership.errors.upgrade_failed"));
    } finally {
      setBusyPlanId(null);
    }
  };

  const handleCancel = async () => {
    try {
      setError("");
      setBusyPlanId("cancel");
      await cancel();
      await refresh();
    } catch {
      setError(t("membership.errors.cancel_failed"));
    } finally {
      setBusyPlanId(null);
    }
  };

  return (
    <div className="relative">
      {/* Performance-style background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full blur-3xl opacity-60 dark:opacity-40
                        bg-[radial-gradient(circle_at_center,rgba(202,255,0,0.35),transparent_60%)]" />
        <div className="absolute inset-0 opacity-[0.06] dark:opacity-[0.08]"
             style={{
               backgroundImage:
                 "linear-gradient(to right, rgba(0,0,0,0.8) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.8) 1px, transparent 1px)",
               backgroundSize: "48px 48px",
             }}
        />
      </div>

      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* HERO */}
        <div className="rounded-3xl border bg-white/70 dark:bg-white/5 backdrop-blur p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold bg-white/60 dark:bg-white/5">
                <Sparkles className="h-4 w-4" />
                {t("membership.hero.kicker")}
              </div>

              <h1 className="mt-4 text-3xl md:text-4xl font-extrabold tracking-tight">
                {t("membership.hero.title")}
              </h1>

              <p className="mt-3 text-sm md:text-base opacity-80 leading-relaxed">
                {t("membership.hero.subtitle")}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {isElite ? (
                  <EliteBadge />
                ) : (
                  <div className="rounded-full border px-3 py-1 text-xs font-semibold bg-white/60 dark:bg-white/5">
                    {t("membership.status.free")}
                  </div>
                )}

                <div className="inline-flex items-center gap-2 text-xs opacity-80">
                  <ShieldCheck className="h-4 w-4" />
                  <span>{t("membership.hero.trust_line")}</span>
                </div>
              </div>

              {error ? (
                <div className="mt-5 rounded-2xl border p-3 text-sm bg-white/60 dark:bg-white/5">
                  {error}
                </div>
              ) : null}
            </div>

            {/* Right-side mini status card */}
            <Card className="w-full md:w-[360px] p-5 rounded-3xl bg-white/70 dark:bg-white/5 backdrop-blur">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  <div>
                    <div className="text-sm font-semibold">
                      {t("membership.account.title")}
                    </div>
                    <div className="text-xs opacity-70">
                      {user?.email || "-"}
                    </div>
                  </div>
                </div>

                {isElite ? (
                  <div className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold bg-white/60 dark:bg-white/5">
                    <BadgeCheck className="h-4 w-4" />
                    {t("membership.status.elite")}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold bg-white/60 dark:bg-white/5">
                    {t("membership.status.free")}
                  </div>
                )}
              </div>

              <SoftDivider />

              <div className="mt-4 text-xs opacity-75">
                {membership?.status
                  ? `${t("membership.account.status")}: ${membership.status}`
                  : null}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => navigate(fromPath)}>
                  {t("membership.actions.back")}
                </Button>

                {isElite ? (
                  <Button
                    variant="outline"
                    disabled={busyPlanId === "cancel"}
                    onClick={handleCancel}
                    className="gap-2"
                  >
                    {busyPlanId === "cancel"
                      ? t("membership.actions.loading")
                      : t("membership.actions.cancel")}
                  </Button>
                ) : null}
              </div>
            </Card>
          </div>
        </div>

        {/* PLANS */}
        <div className="mt-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg md:text-xl font-bold tracking-tight">
                {t("membership.plans.title")}
              </h2>
              <p className="mt-1 text-sm opacity-75">
                {t("membership.plans.subtitle")}
              </p>
            </div>

            {loading ? (
              <div className="text-xs opacity-70">{t("membership.actions.loading")}</div>
            ) : null}
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {plans.map((p, idx) => (
              <div key={p.id} className="relative">
                {/* subtle glow for recommended */}
                {idx === 0 ? (
                  <div className="pointer-events-none absolute -inset-1 rounded-3xl blur-xl opacity-40 dark:opacity-30
                                  bg-[radial-gradient(circle_at_top,rgba(202,255,0,0.45),transparent_60%)]" />
                ) : null}

                <div className="relative">
                  <PlanCard
                    plan={p}
                    recommended={idx === 0}
                    loading={busyPlanId === p.id}
                    onSelect={handleSelectPlan}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-3xl border bg-white/70 dark:bg-white/5 backdrop-blur p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl border p-2 bg-white/60 dark:bg-white/5">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">
                  {t("membership.perks.title")}
                </div>
                <p className="mt-1 text-sm opacity-75">
                  {t("membership.perks.desc")}
                </p>
              </div>
            </div>

            {/* Existing benefits component */}
            <EliteBenefits />
          </div>
        </div>
      </div>
    </div>
  );
}
