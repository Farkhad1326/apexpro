import React from "react";
import { useTranslation } from "react-i18next";
import { Sparkles, Crown, ArrowRight } from "lucide-react";

import { Button } from "@/shared/ui/shared/button";

function formatPrice(plan) {
  const dollars = (Number(plan?.priceCents || 0) / 100) || 0;
  const currency = plan?.currency || "USD";
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(dollars);
  } catch {
    return `${dollars} ${currency}`;
  }
}

export default function PlanCard({
  plan,
  loading = false,
  onSelect,
  recommended = false,
}) {
  const { t } = useTranslation();

  if (!plan) return null;

  const price = formatPrice(plan);

  const interval =
    plan?.interval === "year"
      ? t("membership.plans.interval.year")
      : t("membership.plans.interval.month");

  const handleClick = async (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();

    if (loading) return;
    if (typeof onSelect !== "function") return;

    try {
      await onSelect(plan.id);
    } catch (err) {
      if (import.meta?.env?.DEV) {
        // eslint-disable-next-line no-console
        console.error("[PlanCard] onSelect failed:", err);
      }
    }
  };

  return (
    <div
      className={[
        "relative overflow-hidden rounded-3xl border p-6",
        "bg-white/70 dark:bg-white/5 backdrop-blur",
        recommended ? "border-black/15 dark:border-white/20" : "border-black/10 dark:border-white/10",
      ].join(" ")}
    >
      {/* subtle accent for recommended */}
      {recommended ? (
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[320px] w-[720px] -translate-x-1/2 rounded-full blur-3xl opacity-55 dark:opacity-35
                        bg-[radial-gradient(circle_at_center,rgba(202,255,0,0.28),transparent_60%)]" />
      ) : null}

      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-2xl border p-2 bg-white/60 dark:bg-white/5">
                <Crown className="h-5 w-5" />
              </div>
              <div className="text-sm font-semibold opacity-90">{plan.name}</div>
            </div>

            <div className="mt-3 text-3xl font-extrabold tracking-tight">
              {price}
              <span className="ml-2 text-sm font-semibold opacity-70">
                / {interval}
              </span>
            </div>

            <div className="mt-2 text-sm opacity-75">
              {plan?.interval === "year"
                ? t("membership.planCard.yearly_note")
                : t("membership.planCard.monthly_note")}
            </div>
          </div>

          {recommended ? (
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold bg-white/60 dark:bg-white/5">
              <Sparkles className="h-4 w-4 opacity-80" />
              {t("membership.plans.recommended")}
            </div>
          ) : null}
        </div>

        <div className="mt-5 grid gap-2">
          <div className="text-xs opacity-75">
            • {t("membership.planCard.bullet_1")}
          </div>
          <div className="text-xs opacity-75">
            • {t("membership.planCard.bullet_2")}
          </div>
          <div className="text-xs opacity-75">
            • {t("membership.planCard.bullet_3")}
          </div>
        </div>

        <Button
          type="button"
          className="mt-6 w-full gap-2"
          disabled={Boolean(loading)}
          onClick={handleClick}
        >
          {loading ? t("membership.actions.loading") : t("membership.actions.upgrade")}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
