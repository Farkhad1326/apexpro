import React from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useLocation } from "react-router-dom";
import { Lock, Crown, ArrowRight, ArrowLeft } from "lucide-react";

import { Card } from "@/shared/ui/shared/card";
import { Button } from "@/shared/ui/shared/button";

/**
 * PaywallCard (Nike/GymShark hybrid vibe)
 * - Light/Dark friendly
 * - Safe navigation with optional "from"
 *
 * Props:
 * - title?: string
 * - description?: string
 * - to?: string (default "/membership")
 * - from?: location-like object (optional)
 */
export default function PaywallCard({
  title,
  description,
  to = "/membership",
  from,
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  // Prefer explicit `from`, otherwise use current location
  const fromLoc = from || location;

  const fallbackBack = "/dashboard";
  const backPath =
    fromLoc?.state?.from?.pathname
      ? `${fromLoc.state.from.pathname}${fromLoc.state.from.search || ""}`
      : fallbackBack;

  const safeTitle = title || t("membership.paywall.title");
  const safeDesc = description || t("membership.paywall.desc");

  const handleGoMembership = () => {
    navigate(to, { state: { from: fromLoc } });
  };

  const handleBack = () => {
    navigate(backPath, { replace: true });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="relative overflow-hidden rounded-3xl border bg-white/70 dark:bg-white/5 backdrop-blur p-6 md:p-8">
        {/* lime glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[320px] w-[680px] -translate-x-1/2 rounded-full blur-3xl opacity-60 dark:opacity-35
                        bg-[radial-gradient(circle_at_center,rgba(202,255,0,0.32),transparent_60%)]" />

        <div className="relative">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl border p-3 bg-white/60 dark:bg-white/5">
              <Lock className="h-6 w-6" />
            </div>

            <div className="flex-1">
              <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold bg-white/60 dark:bg-white/5">
                <Crown className="h-4 w-4" />
                {t("membership.paywall.badge")}
              </div>

              <h2 className="mt-3 text-xl md:text-2xl font-extrabold tracking-tight">
                {safeTitle}
              </h2>

              <p className="mt-2 text-sm md:text-base opacity-80 leading-relaxed">
                {safeDesc}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button className="gap-2" onClick={handleGoMembership}>
                  {t("membership.paywall.cta_primary")}
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <Button variant="outline" className="gap-2" onClick={handleBack}>
                  <ArrowLeft className="h-4 w-4" />
                  {t("membership.paywall.cta_secondary")}
                </Button>
              </div>

              <div className="mt-5 text-xs opacity-70">
                {t("membership.paywall.hint")}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
