// src/client/features/legal/pages/PrivacyPolicy.jsx
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/shadcn/badge";
import { Card } from "@/shared/ui/shadcn/card";
import { Separator } from "@/shared/ui/shadcn/separator";
import { Button } from "@/shared/ui/shadcn/button";
import {
  Lock,
  Database,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function PrivacyPolicy() {
  const { t } = useTranslation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white transition-colors duration-500">
      {/* HERO */}
      <section className="relative overflow-hidden pt-28 sm:pt-32">
        {/* Ambient + tech grid */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[rgba(202,255,0,0.18)] blur-3xl dark:bg-[rgba(202,255,0,0.10)]" />
          <div className="absolute -bottom-56 left-1/2 h-[680px] w-[680px] -translate-x-1/2 rounded-full bg-[rgba(120,119,198,0.16)] blur-3xl dark:bg-white/5" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(0,0,0,0.06),transparent_55%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.08),transparent_55%)]" />

          <div className="absolute inset-0 opacity-[0.16] dark:opacity-[0.10]">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.06)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:22px_22px]" />
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-5 pb-10">
          <div className="flex flex-col gap-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col sm:flex-row sm:items-center gap-3"
            >
              {/* Protocol pill */}
              <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-4 py-2 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/60">
                <ShieldCheck className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                <span className="text-[10px] font-black uppercase tracking-[0.42em] text-zinc-700 dark:text-[rgba(202,255,0,0.95)]">
                  {t("legal.privacy.badge")}
                </span>
              </span>

              <span className="text-xs text-zinc-700/80 dark:text-white/70">
                {t("legal.privacy.badge_note")}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 }}
              className="text-[3.0rem] sm:text-[4.3rem] font-black italic uppercase tracking-tight leading-[0.9]"
            >
              <span className="block">{t("legal.privacy.title")}</span>

              {/* Stroke highlight line (Nike-ish) */}
              <span
                className="block text-transparent mt-2
                [-webkit-text-stroke:1.5px_rgba(0,0,0,0.18)]
                dark:[-webkit-text-stroke:1.5px_rgba(255,255,255,0.12)]"
              >
                {t("legal.privacy.title_highlight")}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.12 }}
              className="max-w-3xl text-sm sm:text-base text-zinc-700 dark:text-white/75 leading-relaxed"
            >
              {t("legal.privacy.subtitle")}
            </motion.p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs text-zinc-700/80 dark:text-white/70">
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                <span>{t("legal.privacy.last_updated_label")}</span>
                <span className="font-semibold text-zinc-950 dark:text-white">
                  {t("legal.privacy.last_updated_value")}
                </span>
              </div>

              <div className="hidden sm:block opacity-40">•</div>

              <div className="inline-flex items-center gap-2">
                <EyeOff className="h-4 w-4" />
                <span>{t("legal.privacy.privacy_note")}</span>
              </div>
            </div>

            {/* micro divider */}
            <div className="mt-6 h-px w-full max-w-4xl bg-gradient-to-r from-transparent via-black/10 to-transparent dark:via-white/10" />
          </div>
        </div>
      </section>

      <Separator className="opacity-40" />

      {/* CONTENT */}
      <section className="mx-auto max-w-5xl px-5 py-10">
        <div className="grid gap-4">
          {/* Plain language highlights */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-white/70 dark:border-white/10 dark:bg-white/5">
                <FileText className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
              </span>
              <div className="text-[10px] font-black uppercase tracking-[0.42em] text-zinc-700 dark:text-white/70">
                {t("legal.privacy.highlights.title")}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-black/10 bg-white/70 p-4 dark:border-white/10 dark:bg-black/20">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Lock className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                  {t("legal.privacy.highlights.h1_title")}
                </div>
                <p className="mt-2 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed">
                  {t("legal.privacy.highlights.h1_body")}
                </p>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white/70 p-4 dark:border-white/10 dark:bg-black/20">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Database className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                  {t("legal.privacy.highlights.h2_title")}
                </div>
                <p className="mt-2 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed">
                  {t("legal.privacy.highlights.h2_body")}
                </p>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white/70 p-4 dark:border-white/10 dark:bg-black/20">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <EyeOff className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                  {t("legal.privacy.highlights.h3_title")}
                </div>
                <p className="mt-2 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed">
                  {t("legal.privacy.highlights.h3_body")}
                </p>
              </div>
            </div>
          </Card>

          {/* Data we collect */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.privacy.sections.collect_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.privacy.sections.collect_body")}
            </p>

            <div className="mt-4 grid md:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-black/10 bg-white/70 p-4 dark:border-white/10 dark:bg-black/20">
                <div className="text-xs font-semibold text-zinc-950/90 dark:text-white/85">
                  {t("legal.privacy.sections.collect_a_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
                  <li>{t("legal.privacy.sections.collect_a_b1")}</li>
                  <li>{t("legal.privacy.sections.collect_a_b2")}</li>
                  <li>{t("legal.privacy.sections.collect_a_b3")}</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white/70 p-4 dark:border-white/10 dark:bg-black/20">
                <div className="text-xs font-semibold text-zinc-950/90 dark:text-white/85">
                  {t("legal.privacy.sections.collect_b_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
                  <li>{t("legal.privacy.sections.collect_b_b1")}</li>
                  <li>{t("legal.privacy.sections.collect_b_b2")}</li>
                  <li>{t("legal.privacy.sections.collect_b_b3")}</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* How we use data */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.privacy.sections.use_title")}
            </h2>
            <ul className="mt-2 space-y-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
              <li>{t("legal.privacy.sections.use_b1")}</li>
              <li>{t("legal.privacy.sections.use_b2")}</li>
              <li>{t("legal.privacy.sections.use_b3")}</li>
              <li>{t("legal.privacy.sections.use_b4")}</li>
            </ul>
          </Card>

          {/* Storage / Security */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.privacy.sections.storage_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.privacy.sections.storage_body")}
            </p>
            <div className="mt-3 text-xs text-zinc-700/70 dark:text-white/60 leading-relaxed">
              {t("legal.privacy.sections.storage_note")}
            </div>
          </Card>

          {/* Cookies / analytics */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.privacy.sections.cookies_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.privacy.sections.cookies_body")}
            </p>
          </Card>

          {/* Your choices */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.privacy.sections.choices_title")}
            </h2>
            <ul className="mt-2 space-y-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
              <li>{t("legal.privacy.sections.choices_b1")}</li>
              <li>{t("legal.privacy.sections.choices_b2")}</li>
              <li>{t("legal.privacy.sections.choices_b3")}</li>
            </ul>
          </Card>

          {/* Contact CTA */}
          <Card className="rounded-[2rem] p-5 border border-[rgba(202,255,0,0.22)] bg-[rgba(202,255,0,0.10)]">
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

          <div className="text-[11px] text-zinc-700/60 dark:text-white/55 leading-relaxed">
            {t("legal.privacy.footer_note")}
          </div>
        </div>
      </section>

      {/* Ghost text */}
      <div className="pointer-events-none absolute top-1/2 left-0 w-full whitespace-nowrap select-none opacity-[0.035] dark:opacity-[0.012] font-black italic uppercase text-[22vw] text-zinc-950 dark:text-white">
        {t("legal.privacy.ghost_text")}
      </div>
    </div>
  );
}