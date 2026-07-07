// src/client/features/legal/pages/TermsOfService.jsx
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/shared/badge";
import { Card } from "@/shared/ui/shared/card";
import { Separator } from "@/shared/ui/shared/separator";
import { Button } from "@/shared/ui/shared/button";
import {
  ShieldCheck,
  ArrowRight,
  Scale,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function TermsOfService() {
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
              <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-4 py-2 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/60">
                <ShieldCheck className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                <span className="text-[10px] font-black uppercase tracking-[0.42em] text-zinc-700 dark:text-[rgba(202,255,0,0.95)]">
                  {t("legal.terms.badge")}
                </span>
              </span>

              <span className="text-xs text-zinc-700/80 dark:text-white/70">
                {t("legal.terms.badge_note")}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 }}
              className="text-[2.9rem] sm:text-[4.2rem] font-black italic uppercase tracking-tight leading-[0.9]"
            >
              <span className="block">{t("legal.terms.title")}</span>
              <span
                className="block text-transparent mt-2
                [-webkit-text-stroke:1.5px_rgba(0,0,0,0.18)]
                dark:[-webkit-text-stroke:1.5px_rgba(255,255,255,0.12)]"
              >
                {t("legal.terms.title_highlight")}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.12 }}
              className="max-w-3xl text-sm sm:text-base text-zinc-700 dark:text-white/75 leading-relaxed"
            >
              {t("legal.terms.subtitle")}
            </motion.p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs text-zinc-700/80 dark:text-white/70">
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[rgba(202,255,0,0.95)]" />
                <span>{t("legal.terms.last_updated_label")}</span>
                <span className="font-semibold text-zinc-950 dark:text-white">
                  {t("legal.terms.last_updated_value")}
                </span>
              </div>

              <div className="hidden sm:block opacity-40">•</div>

              <div className="inline-flex items-center gap-2">
                <Scale className="h-4 w-4" />
                <span>{t("legal.terms.scope_note")}</span>
              </div>
            </div>

            <div className="mt-6 h-px w-full max-w-4xl bg-gradient-to-r from-transparent via-black/10 to-transparent dark:via-white/10" />
          </div>
        </div>
      </section>

      <Separator className="opacity-40" />

      {/* CONTENT */}
      <section className="mx-auto max-w-5xl px-5 py-10">
        <div className="grid gap-4">
          {/* Quick summary */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl flex items-center justify-center border border-[rgba(202,255,0,0.25)] bg-[rgba(202,255,0,0.10)] text-[rgba(202,255,0,0.95)]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold">
                  {t("legal.terms.summary_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
                  <li>{t("legal.terms.summary.b1")}</li>
                  <li>{t("legal.terms.summary.b2")}</li>
                  <li>{t("legal.terms.summary.b3")}</li>
                  <li>{t("legal.terms.summary.b4")}</li>
                </ul>
              </div>
            </div>

            {/* footer label */}
            <div className="mt-4 flex items-center justify-between text-[10px] font-black uppercase tracking-[0.34em] text-zinc-700/70 dark:text-white/55">
              <span>{t("legal.terms.summary_footer_left")}</span>
              <span className="text-[rgba(202,255,0,0.95)]">
                {t("legal.terms.summary_footer_right")}
              </span>
            </div>
          </Card>

          {/* Acceptance */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.terms.sections.acceptance_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.terms.sections.acceptance_body")}
            </p>
          </Card>

          {/* Account */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.terms.sections.account_title")}
            </h2>
            <ul className="mt-2 space-y-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
              <li>{t("legal.terms.sections.account_b1")}</li>
              <li>{t("legal.terms.sections.account_b2")}</li>
              <li>{t("legal.terms.sections.account_b3")}</li>
            </ul>
          </Card>

          {/* Use */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.terms.sections.use_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.terms.sections.use_body")}
            </p>

            <div className="mt-4 grid sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-black/10 bg-white/70 p-4 dark:border-white/10 dark:bg-black/20">
                <div className="text-xs font-semibold text-zinc-950/90 dark:text-white/85">
                  {t("legal.terms.sections.use_allowed_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
                  <li>{t("legal.terms.sections.use_allowed_b1")}</li>
                  <li>{t("legal.terms.sections.use_allowed_b2")}</li>
                  <li>{t("legal.terms.sections.use_allowed_b3")}</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white/70 p-4 dark:border-white/10 dark:bg-black/20">
                <div className="text-xs font-semibold text-zinc-950/90 dark:text-white/85">
                  {t("legal.terms.sections.use_not_title")}
                </div>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700/80 dark:text-white/70 leading-relaxed list-disc pl-4">
                  <li>{t("legal.terms.sections.use_not_b1")}</li>
                  <li>{t("legal.terms.sections.use_not_b2")}</li>
                  <li>{t("legal.terms.sections.use_not_b3")}</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* Store */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.terms.sections.store_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.terms.sections.store_body")}
            </p>
            <p className="mt-3 text-xs text-zinc-700/70 dark:text-white/60 leading-relaxed">
              {t("legal.terms.sections.store_refunds_note")}{" "}
              <span className="font-semibold text-zinc-950 dark:text-white">
                {t("legal.terms.sections.store_refunds_note_hint")}
              </span>
            </p>
          </Card>

          {/* Disclaimer */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.terms.sections.disclaimer_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.terms.sections.disclaimer_body")}
            </p>
          </Card>

          {/* Liability */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.terms.sections.liability_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.terms.sections.liability_body")}
            </p>
          </Card>

          {/* Changes */}
          <Card className="rounded-[2rem] p-5 border border-black/10 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/55">
            <h2 className="text-base font-black uppercase tracking-wide italic">
              {t("legal.terms.sections.changes_title")}
            </h2>
            <p className="mt-2 text-sm text-zinc-700/80 dark:text-white/70 leading-relaxed">
              {t("legal.terms.sections.changes_body")}
            </p>
          </Card>

          {/* Footer CTA */}
          <Card className="rounded-[2rem] p-5 bg-[rgba(202,255,0,0.10)] border border-[rgba(202,255,0,0.22)]">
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

          <div className="text-[11px] text-zinc-700/60 dark:text-white/55 leading-relaxed">
            {t("legal.terms.footer_note")}
          </div>
        </div>
      </section>

      {/* Ghost text */}
      <div className="pointer-events-none absolute top-1/2 left-0 w-full whitespace-nowrap select-none opacity-[0.035] dark:opacity-[0.012] font-black italic uppercase text-[22vw] text-zinc-950 dark:text-white">
        {t("legal.terms.ghost_text")}
      </div>
    </div>
  );
}