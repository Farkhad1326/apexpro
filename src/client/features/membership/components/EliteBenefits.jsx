import React from "react";
import { useTranslation } from "react-i18next";
import { Salad, Activity, BarChart3, ShieldCheck, Zap } from "lucide-react";

function Benefit({ icon: Icon, title, desc }) {
  return (
    <div className="rounded-2xl border bg-white/70 dark:bg-white/5 backdrop-blur p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl border p-2 bg-white/60 dark:bg-white/5">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-semibold">{title}</div>
          <div className="mt-1 text-sm opacity-75 leading-relaxed">{desc}</div>
        </div>
      </div>
    </div>
  );
}

export default function EliteBenefits() {
  const { t } = useTranslation();

  return (
    <div className="mt-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="text-base md:text-lg font-bold tracking-tight">
            {t("membership.benefits.title")}
          </h3>
          <p className="mt-1 text-sm opacity-75">
            {t("membership.benefits.subtitle")}
          </p>
        </div>

        <div className="hidden md:inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold bg-white/70 dark:bg-white/5">
          <Zap className="h-4 w-4 opacity-80" />
          {t("membership.benefits.tag")}
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Benefit
          icon={Salad}
          title={t("membership.benefits.items.nutrition.title")}
          desc={t("membership.benefits.items.nutrition.desc")}
        />
        <Benefit
          icon={Activity}
          title={t("membership.benefits.items.progress.title")}
          desc={t("membership.benefits.items.progress.desc")}
        />
        <Benefit
          icon={BarChart3}
          title={t("membership.benefits.items.insights.title")}
          desc={t("membership.benefits.items.insights.desc")}
        />
        <Benefit
          icon={ShieldCheck}
          title={t("membership.benefits.items.account.title")}
          desc={t("membership.benefits.items.account.desc")}
        />
      </div>
    </div>
  );
}
