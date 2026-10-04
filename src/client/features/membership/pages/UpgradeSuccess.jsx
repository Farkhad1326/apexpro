import React from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, ArrowRight, Salad, Activity } from "lucide-react";

import { Card } from "@/shared/ui/shadcn/card";
import { Button } from "@/shared/ui/shadcn/button";

export default function UpgradeSuccess() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const target =
    location?.state?.from?.pathname
      ? `${location.state.from.pathname}${location.state.from.search || ""}`
      : "/dashboard";

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full blur-3xl opacity-60 dark:opacity-40
                        bg-[radial-gradient(circle_at_center,rgba(202,255,0,0.35),transparent_60%)]" />
      </div>

      <div className="mx-auto max-w-4xl px-6 py-10">
        <Card className="rounded-3xl border bg-white/70 dark:bg-white/5 backdrop-blur p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold bg-white/60 dark:bg-white/5">
                <CheckCircle2 className="h-4 w-4" />
                {t("membership.success.kicker")}
              </div>

              <h1 className="mt-4 text-3xl md:text-4xl font-extrabold tracking-tight">
                {t("membership.success.title")}
              </h1>
              <p className="mt-3 text-sm md:text-base opacity-80">
                {t("membership.success.desc")}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button className="gap-2" onClick={() => navigate(target, { replace: true })}>
                  {t("membership.actions.continue")}
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <Button variant="outline" onClick={() => navigate("/dashboard", { replace: true })}>
                  {t("membership.actions.go_dashboard")}
                </Button>
              </div>
            </div>

            <div className="w-full md:w-[360px] space-y-3">
              <Card className="rounded-2xl border bg-white/60 dark:bg-white/5 p-4">
                <div className="flex items-center gap-2">
                  <Salad className="h-5 w-5" />
                  <div className="text-sm font-semibold">{t("membership.success.quick.nutrition")}</div>
                </div>
                <Button
                  className="mt-3 w-full"
                  onClick={() => navigate("/dashboard/diet", { replace: true })}
                >
                  {t("membership.success.quick.open")}
                </Button>
              </Card>

              <Card className="rounded-2xl border bg-white/60 dark:bg-white/5 p-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  <div className="text-sm font-semibold">{t("membership.success.quick.progress")}</div>
                </div>
                <Button
                  className="mt-3 w-full"
                  onClick={() => navigate("/dashboard/progress", { replace: true })}
                >
                  {t("membership.success.quick.open")}
                </Button>
              </Card>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
