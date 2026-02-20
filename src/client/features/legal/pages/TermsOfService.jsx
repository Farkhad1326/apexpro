// src/client/features/legal/pages/TermsOfService.jsx
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/shared/badge";
import { Card } from "@/shared/ui/shared/card";
import { Separator } from "@/shared/ui/shared/separator";
import { Button } from "@/shared/ui/shared/button";
import { ShieldCheck, ArrowRight, Scale, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";

export default function TermsOfService() {
  const { t } = useTranslation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[rgba(202,255,0,0.12)] blur-3xl" />
          <div className="absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-[rgba(202,255,0,0.10)] blur-3xl" />
        </div>

        <div className="mx-auto max-w-5xl px-5 pt-10 pb-8 sm:pt-14 sm:pb-10">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2">
              <Badge className="bg-[rgba(202,255,0,0.14)] text-[rgba(202,255,0,0.95)] border border-[rgba(202,255,0,0.25)]">
                {t("legal.terms.badge")}
              </Badge>
              <span className="text-xs opacity-70">{t("legal.terms.badge_note")}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t("legal.terms.title")}
              <span className="block text-[rgba(202,255,0,0.95)]">
                {t("legal.terms.title_highlight")}
              </span>
            </h1>

            <p className="max-w-3xl text-sm sm:text-base opacity-80 leading-relaxed">
              {t("legal.terms.subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs opacity-75">
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                <span>{t("legal.terms.last_updated_label")}</span>
                <span className="opacity-90 font-medium">{t("legal.terms.last_updated_value")}</span>
              </div>
              <div className="hidden sm:block opacity-40">•</div>
              <div className="inline-flex items-center gap-2">
                <Scale className="h-4 w-4" />
                <span>{t("legal.terms.scope_note")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Separator className="opacity-40" />

      {/* CONTENT */}
      <section className="mx-auto max-w-5xl px-5 py-8 sm:py-10">
        <div className="grid gap-4">
          {/* Quick summary */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl flex items-center justify-center border border-[rgba(202,255,0,0.25)] bg-[rgba(202,255,0,0.10)] text-[rgba(202,255,0,0.95)]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold">{t("legal.terms.summary_title")}</div>
                <ul className="mt-2 space-y-1 text-xs opacity-80 leading-relaxed list-disc pl-4">
                  <li>{t("legal.terms.summary.b1")}</li>
                  <li>{t("legal.terms.summary.b2")}</li>
                  <li>{t("legal.terms.summary.b3")}</li>
                  <li>{t("legal.terms.summary.b4")}</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Sections */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.terms.sections.acceptance_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.terms.sections.acceptance_body")}
            </p>
          </Card>

          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.terms.sections.account_title")}
            </h2>
            <ul className="mt-2 space-y-2 text-sm opacity-80 leading-relaxed list-disc pl-4">
              <li>{t("legal.terms.sections.account_b1")}</li>
              <li>{t("legal.terms.sections.account_b2")}</li>
              <li>{t("legal.terms.sections.account_b3")}</li>
            </ul>
          </Card>

          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.terms.sections.use_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.terms.sections.use_body")}
            </p>
            <div className="mt-3 grid sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="text-xs font-semibold opacity-90">
                  {t("legal.terms.sections.use_allowed_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs opacity-75 leading-relaxed list-disc pl-4">
                  <li>{t("legal.terms.sections.use_allowed_b1")}</li>
                  <li>{t("legal.terms.sections.use_allowed_b2")}</li>
                  <li>{t("legal.terms.sections.use_allowed_b3")}</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="text-xs font-semibold opacity-90">
                  {t("legal.terms.sections.use_not_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs opacity-75 leading-relaxed list-disc pl-4">
                  <li>{t("legal.terms.sections.use_not_b1")}</li>
                  <li>{t("legal.terms.sections.use_not_b2")}</li>
                  <li>{t("legal.terms.sections.use_not_b3")}</li>
                </ul>
              </div>
            </div>
          </Card>

          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.terms.sections.store_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.terms.sections.store_body")}
            </p>
            <p className="mt-3 text-xs opacity-70 leading-relaxed">
              {t("legal.terms.sections.store_refunds_note")}{" "}
              <span className="opacity-90 font-medium">
                {t("legal.terms.sections.store_refunds_note_hint")}
              </span>
            </p>
          </Card>

          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.terms.sections.disclaimer_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.terms.sections.disclaimer_body")}
            </p>
          </Card>

          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.terms.sections.liability_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.terms.sections.liability_body")}
            </p>
          </Card>

          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.terms.sections.changes_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.terms.sections.changes_body")}
            </p>
          </Card>

          {/* Footer CTA */}
          <Card className="rounded-2xl p-5 bg-[rgba(202,255,0,0.08)] border border-[rgba(202,255,0,0.18)]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">
                  {t("legal.terms.bottom_cta_title")}
                </div>
                <div className="text-xs opacity-80 mt-1">
                  {t("legal.terms.bottom_cta_subtitle")}
                </div>
              </div>
              <div className="flex gap-3">
                <Button asChild className="rounded-2xl">
                  <Link to="/privacy">
                    {t("legal.terms.bottom_cta_privacy")}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-2xl">
                  <Link to="/contact">{t("legal.terms.bottom_cta_contact")}</Link>
                </Button>
              </div>
            </div>
          </Card>

          <div className="text-[11px] opacity-55 leading-relaxed">
            {t("legal.terms.footer_note")}
          </div>
        </div>
      </section>
    </div>
  );
}
