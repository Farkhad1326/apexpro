import React from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Crown, ShieldCheck, Sparkles } from "lucide-react";

import { Card } from "@/shared/ui/shared/card";
import { Button } from "@/shared/ui/shared/button";

import { useAuth } from "@/client/features/auth/model/AuthContext";
import useMembership from "@/client/features/membership/hooks/useMembership";

export default function UpgradeCTA({ className = "" }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { isElite, loading } = useMembership();
  const location = useLocation();
  const navigate = useNavigate();

  const goMembership = () => {
    navigate("/membership", { state: { from: location } });
  };

  const goAuth = () => {
    navigate("/auth", { state: { from: location } });
  };

  const role = user?.role || "USER";
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";

  // Admin-lar üçün də CTA göstərmək istəsən:
  // burada sadəcə manage kimi göstəririk, gating onsuz bypassdır.
  const showElite = Boolean(isElite) || Boolean(isAdmin);

  return (
    <Card
      className={[
        "relative overflow-hidden rounded-3xl border",
        "bg-white/70 dark:bg-white/5 backdrop-blur",
        "p-5 md:p-6",
        className,
      ].join(" ")}
    >
      {/* lime glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-[320px] w-[720px] -translate-x-1/2 rounded-full blur-3xl opacity-55 dark:opacity-35
                      bg-[radial-gradient(circle_at_center,rgba(202,255,0,0.30),transparent_60%)]" />

      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border p-2 bg-white/60 dark:bg-white/5">
            <Crown className="h-5 w-5" />
          </div>

          <div>
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold bg-white/60 dark:bg-white/5">
              <Sparkles className="h-4 w-4 opacity-80" />
              {showElite
                ? t("membership.cta.badge_active")
                : t("membership.cta.badge")}
            </div>

            <div className="mt-3 text-lg md:text-xl font-extrabold tracking-tight">
              {showElite
                ? t("membership.cta.title_active")
                : t("membership.cta.title")}
            </div>

            <div className="mt-1 text-sm opacity-75">
              {showElite
                ? t("membership.cta.desc_active")
                : t("membership.cta.desc")}
            </div>

            <div className="mt-3 inline-flex items-center gap-2 text-xs opacity-80">
              <ShieldCheck className="h-4 w-4" />
              <span>{t("membership.cta.hint")}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {!user ? (
            <Button className="gap-2" onClick={goAuth}>
              {t("membership.cta.login")}
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button className="gap-2" onClick={goMembership} disabled={loading}>
              {showElite
                ? t("membership.cta.manage")
                : t("membership.cta.upgrade")}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
