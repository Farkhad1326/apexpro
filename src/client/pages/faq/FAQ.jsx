// src/client/pages/FAQsec/FAQ.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  Zap,
  ChevronRight,
  Search,
  X,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/shadcn/accordion";

import { Button } from "@/shared/ui/shadcn/button";
import { Input } from "@/shared/ui/shadcn/input";
import { Card } from "@/shared/ui/shadcn/card";
import { Badge } from "@/shared/ui/shadcn/badge";
import { Separator } from "@/shared/ui/shadcn/separator";
import { Link } from "react-router-dom";

// Local Backgrounds
import FAQLightBg from "@/client/pages/faq/images/faq_light.png";
import FAQDarkBg from "@/client/pages/faq/images/faq_dark.png";

const FAQ = () => {
  const { t } = useTranslation();
  const [q, setQ] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // ✅ Sual-Cavab Datası (i18n keys ilə)
  const faqItems = useMemo(
    () => [
      { q: t("faq.questions.q1.title"), a: t("faq.questions.q1.answer") },
      { q: t("faq.questions.q2.title"), a: t("faq.questions.q2.answer") },
      { q: t("faq.questions.q3.title"), a: t("faq.questions.q3.answer") },
      { q: t("faq.questions.q4.title"), a: t("faq.questions.q4.answer") },
    ],
    [t]
  );

  const filtered = useMemo(() => {
    const term = (q || "").trim().toLowerCase();
    if (!term) return faqItems;
    return faqItems.filter((x) => {
      const qq = (x.q || "").toLowerCase();
      const aa = (x.a || "").toLowerCase();
      return qq.includes(term) || aa.includes(term);
    });
  }, [faqItems, q]);

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* HERO */}
      <section className="relative overflow-hidden">
        {/* BG */}
        <div className="absolute inset-0 pointer-events-none">
          <img
            src={FAQLightBg}
            className="w-full h-full object-cover dark:hidden"
            alt="FAQ Background"
          />
          <img
            src={FAQDarkBg}
            className="w-full h-full object-cover hidden dark:block opacity-40"
            alt="FAQ Background Dark"
          />

          {/* Overlays */}
          <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/75 to-background" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-transparent" />

          {/* Accent glows */}
          <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[rgba(202,255,0,0.12)] blur-3xl" />
          <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[rgba(202,255,0,0.10)] blur-3xl" />
        </div>

        <div className="container relative z-10 pt-20 pb-12">
          <div className="grid lg:grid-cols-12 gap-10 items-end">
            {/* Left */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-[2px] w-12 bg-accent/90 shadow-[0_0_14px_rgba(202,255,0,0.25)]" />
                <span className="font-mono text-[11px] font-black tracking-[0.5em] text-accent uppercase italic">
                  /// {t("faq.hero.indicator")}
                </span>
              </div>

              <h1 className="text-5xl sm:text-6xl md:text-7xl font-black italic tracking-tighter leading-[0.9] uppercase text-foreground">
                APEX<span className="text-accent">FAQ</span>
              </h1>

              <p className="mt-6 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed border-l-4 border-accent/80 pl-6">
                {t("faq.hero.description")}
              </p>

              {/* Search */}
              <div className="mt-8 max-w-xl">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/70" />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={t("faq.search.placeholder")}
                    className="
                      w-full rounded-2xl bg-black/20 border-white/10
                      pl-11 pr-12 py-4 h-auto
                      text-sm text-foreground
                      placeholder:text-muted-foreground/70
                      focus-visible:ring-2 focus-visible:ring-accent/40
                    "
                  />
                  {!!q && (
                    <button
                      type="button"
                      onClick={() => setQ("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl hover:bg-white/5 transition"
                      aria-label="Clear"
                    >
                      <X className="h-4 w-4 text-muted-foreground/80" />
                    </button>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground/70">
                  <HelpCircle className="h-4 w-4 text-accent/90" />
                  <span>{t("faq.search.hint")}</span>
                </div>
              </div>
            </div>

            {/* Right: micro panel */}
            <div className="lg:col-span-5">
              <Card className="rounded-2xl p-6 bg-white/5 border-white/10 backdrop-blur-xl">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <Badge className="bg-white/10 border border-white/10 rounded-full">
                      {t("faq.grid.badge")}
                    </Badge>
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-accent" />
                      <span className="text-sm font-bold tracking-tight text-foreground">
                        {t("faq.grid.title")}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground leading-relaxed">
                      {t("faq.grid.subtitle")}
                    </div>
                  </div>

                  <div className="text-[10px] font-mono text-muted-foreground/60 uppercase tracking-[0.2em]">
                    Ver: 1.0.4 // Stable
                  </div>
                </div>

                <Separator className="my-5 opacity-30" />

                <div className="flex items-center gap-3 text-[11px] text-muted-foreground/80">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  <span>{t("faq.sidebar.secure_status")}</span>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CONTENT */}
      <section className="container relative z-10 -mt-6">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14">
          {/* LEFT: Support sticky */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28 space-y-4">
              <Card className="rounded-2xl p-6 bg-white/5 border-white/10 backdrop-blur-xl overflow-hidden">
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[rgba(202,255,0,0.10)] blur-3xl" />
                </div>

                <div className="relative">
                  <div className="flex items-center gap-4">
                    <div className="h-11 w-11 rounded-2xl flex items-center justify-center border border-[rgba(202,255,0,0.25)] bg-[rgba(202,255,0,0.10)] text-accent">
                      <MessageSquare className="h-5 w-5" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-lg font-black italic uppercase tracking-tight text-foreground">
                        {t("faq.sidebar.title_p1")}{" "}
                        <span className="text-accent">{t("faq.sidebar.title_p2")}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground/70 uppercase tracking-[0.25em] font-bold">
                        {t("faq.sidebar.description")}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <Button asChild className="w-full rounded-2xl font-black uppercase text-[11px] tracking-[0.3em]">
                      <Link to="/contact">
                        {t("faq.sidebar.button")}
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>

                  <div className="mt-4 text-[11px] text-muted-foreground/70 leading-relaxed">
                    {t("faq.sidebar.note")}
                  </div>
                </div>
              </Card>

              <Card className="rounded-2xl p-4 bg-black/10 border-white/10">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  <div className="text-[11px] text-muted-foreground/80">
                    {t("faq.sidebar.secure_status")}
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* RIGHT: Accordion */}
          <div className="lg:col-span-8">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <div className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter text-foreground">
                  {t("faq.grid.title")}
                </div>
                <div className="mt-1 text-xs text-muted-foreground/70">
                  {t("faq.grid.subtitle")}
                </div>
              </div>
            </div>

            <Accordion type="single" collapsible className="space-y-4">
              {filtered.map((item, index) => (
                <AccordionItem
                  key={`${item.q}-${index}`}
                  value={`item-${index}`}
                  className="border-none"
                >
                  <Card className="rounded-2xl bg-white/5 border-white/10 backdrop-blur-xl overflow-hidden">
                    <AccordionTrigger className="px-6 py-5 sm:px-7 sm:py-6 hover:no-underline data-[state=open]:bg-white/5">
                      <div className="flex items-center gap-4 text-left">
                        <span className="font-mono text-accent text-xs sm:text-sm font-black italic">
                          {(index + 1).toString().padStart(2, "0")}
                        </span>

                        <span className="font-black text-base sm:text-lg uppercase italic tracking-tight text-foreground leading-tight">
                          {item.q}
                        </span>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent className="px-6 pb-6 sm:px-7 sm:pb-7">
                      <div className="border-l-[6px] border-accent/80 pl-4 sm:pl-5 pt-1">
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                          {item.a}
                        </p>
                      </div>
                    </AccordionContent>
                  </Card>
                </AccordionItem>
              ))}
            </Accordion>

            {filtered.length === 0 && (
              <Card className="mt-6 rounded-2xl p-6 bg-white/5 border-white/10">
                <div className="text-sm text-muted-foreground">
                  {t("faq.search.no_results")}
                </div>
                <div className="mt-3">
                  <Button variant="outline" className="rounded-2xl" onClick={() => setQ("")}>
                    {t("faq.search.clear")}
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default FAQ;
