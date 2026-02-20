// src/client/features/legal/pages/PrivacyPolicy.jsx
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/shared/badge";
import { Card } from "@/shared/ui/shared/card";
import { Separator } from "@/shared/ui/shared/separator";
import { Button } from "@/shared/ui/shared/button";
import { Lock, Database, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export default function PrivacyPolicy() {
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
                {t("legal.privacy.badge")}
              </Badge>
              <span className="text-xs opacity-70">{t("legal.privacy.badge_note")}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t("legal.privacy.title")}
              <span className="block text-[rgba(202,255,0,0.95)]">
                {t("legal.privacy.title_highlight")}
              </span>
            </h1>

            <p className="max-w-3xl text-sm sm:text-base opacity-80 leading-relaxed">
              {t("legal.privacy.subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs opacity-75">
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                <span>{t("legal.privacy.last_updated_label")}</span>
                <span className="opacity-90 font-medium">{t("legal.privacy.last_updated_value")}</span>
              </div>
              <div className="hidden sm:block opacity-40">•</div>
              <div className="inline-flex items-center gap-2">
                <EyeOff className="h-4 w-4" />
                <span>{t("legal.privacy.privacy_note")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Separator className="opacity-40" />

      {/* CONTENT */}
      <section className="mx-auto max-w-5xl px-5 py-8 sm:py-10">
        <div className="grid gap-4">
          {/* Plain language highlights */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Lock className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                  {t("legal.privacy.highlights.h1_title")}
                </div>
                <p className="mt-2 text-xs opacity-75 leading-relaxed">
                  {t("legal.privacy.highlights.h1_body")}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Database className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                  {t("legal.privacy.highlights.h2_title")}
                </div>
                <p className="mt-2 text-xs opacity-75 leading-relaxed">
                  {t("legal.privacy.highlights.h2_body")}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <EyeOff className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                  {t("legal.privacy.highlights.h3_title")}
                </div>
                <p className="mt-2 text-xs opacity-75 leading-relaxed">
                  {t("legal.privacy.highlights.h3_body")}
                </p>
              </div>
            </div>
          </Card>

          {/* Data we collect */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.privacy.sections.collect_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.privacy.sections.collect_body")}
            </p>

            <div className="mt-4 grid md:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="text-xs font-semibold opacity-90">
                  {t("legal.privacy.sections.collect_a_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs opacity-75 leading-relaxed list-disc pl-4">
                  <li>{t("legal.privacy.sections.collect_a_b1")}</li>
                  <li>{t("legal.privacy.sections.collect_a_b2")}</li>
                  <li>{t("legal.privacy.sections.collect_a_b3")}</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="text-xs font-semibold opacity-90">
                  {t("legal.privacy.sections.collect_b_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs opacity-75 leading-relaxed list-disc pl-4">
                  <li>{t("legal.privacy.sections.collect_b_b1")}</li>
                  <li>{t("legal.privacy.sections.collect_b_b2")}</li>
                  <li>{t("legal.privacy.sections.collect_b_b3")}</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* How we use data */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.privacy.sections.use_title")}
            </h2>
            <ul className="mt-2 space-y-2 text-sm opacity-80 leading-relaxed list-disc pl-4">
              <li>{t("legal.privacy.sections.use_b1")}</li>
              <li>{t("legal.privacy.sections.use_b2")}</li>
              <li>{t("legal.privacy.sections.use_b3")}</li>
              <li>{t("legal.privacy.sections.use_b4")}</li>
            </ul>
          </Card>

          {/* Storage / Security */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.privacy.sections.storage_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.privacy.sections.storage_body")}
            </p>
            <div className="mt-3 text-xs opacity-70 leading-relaxed">
              {t("legal.privacy.sections.storage_note")}
            </div>
          </Card>

          {/* Cookies / analytics */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.privacy.sections.cookies_title")}
            </h2>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">
              {t("legal.privacy.sections.cookies_body")}
            </p>
          </Card>

          {/* Your choices */}
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-base font-bold tracking-tight">
              {t("legal.privacy.sections.choices_title")}
            </h2>
            <ul className="mt-2 space-y-2 text-sm opacity-80 leading-relaxed list-disc pl-4">
              <li>{t("legal.privacy.sections.choices_b1")}</li>
              <li>{t("legal.privacy.sections.choices_b2")}</li>
              <li>{t("legal.privacy.sections.choices_b3")}</li>
            </ul>
          </Card>

          {/* Contact */}
          <Card className="rounded-2xl p-5 bg-[rgba(202,255,0,0.08)] border border-[rgba(202,255,0,0.18)]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">
                  {t("legal.privacy.bottom_cta_title")}
                </div>
                <div className="text-xs opacity-80 mt-1">
                  {t("legal.privacy.bottom_cta_subtitle")}
                </div>
              </div>
              <div className="flex gap-3">
                <Button asChild className="rounded-2xl">
                  <Link to="/contact">
                    {t("legal.privacy.bottom_cta_contact")}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-2xl">
                  <Link to="/terms">{t("legal.privacy.bottom_cta_terms")}</Link>
                </Button>
              </div>
            </div>
          </Card>

          <div className="text-[11px] opacity-55 leading-relaxed">
            {t("legal.privacy.footer_note")}
          </div>
        </div>
      </section>
    </div>
  );
}
