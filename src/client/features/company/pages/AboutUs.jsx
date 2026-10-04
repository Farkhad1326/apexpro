// src/client/features/company/pages/AboutUs.jsx
import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Shield, Zap, Target, Users } from "lucide-react";

import { Button } from "@/shared/ui/shadcn/button";
import { Card } from "@/shared/ui/shadcn/card";
import { Badge } from "@/shared/ui/shadcn/badge";
import { Separator } from "@/shared/ui/shadcn/separator";

export default function AboutUs() {
  const { t } = useTranslation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const values = [
    {
      icon: <Target className="h-5 w-5" />,
      title: t("company.about.values.performance_title"),
      desc: t("company.about.values.performance_desc"),
    },
    {
      icon: <Zap className="h-5 w-5" />,
      title: t("company.about.values.simplicity_title"),
      desc: t("company.about.values.simplicity_desc"),
    },
    {
      icon: <Shield className="h-5 w-5" />,
      title: t("company.about.values.integrity_title"),
      desc: t("company.about.values.integrity_desc"),
    },
    {
      icon: <Users className="h-5 w-5" />,
      title: t("company.about.values.community_title"),
      desc: t("company.about.values.community_desc"),
    },
  ];

  return (
    <div className="relative">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          {/* subtle glow */}
          <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[rgba(202,255,0,0.12)] blur-3xl" />
          <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[rgba(202,255,0,0.10)] blur-3xl" />
        </div>

        <div className="mx-auto max-w-6xl px-5 pt-10 pb-8 sm:pt-14 sm:pb-10">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2">
              <Badge className="bg-[rgba(202,255,0,0.14)] text-[rgba(202,255,0,0.95)] border border-[rgba(202,255,0,0.25)]">
                {t("company.about.badge")}
              </Badge>
              <span className="text-xs opacity-70">{t("company.about.badge_note")}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {t("company.about.title")}
              <span className="block text-[rgba(202,255,0,0.95)]">
                {t("company.about.title_highlight")}
              </span>
            </h1>

            <p className="max-w-2xl text-sm sm:text-base opacity-80 leading-relaxed">
              {t("company.about.subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button asChild className="rounded-2xl">
                <Link to="/contact">
                  {t("company.about.cta_primary")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>

              <Button asChild variant="outline" className="rounded-2xl">
                <Link to="/workouts">{t("company.about.cta_secondary")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Separator className="opacity-40" />

      {/* STATS */}
      <section className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="rounded-2xl p-4 bg-white/5 border-white/10">
            <div className="text-xs opacity-70">{t("company.about.stats.s1_label")}</div>
            <div className="mt-1 text-xl font-bold">{t("company.about.stats.s1_value")}</div>
          </Card>
          <Card className="rounded-2xl p-4 bg-white/5 border-white/10">
            <div className="text-xs opacity-70">{t("company.about.stats.s2_label")}</div>
            <div className="mt-1 text-xl font-bold">{t("company.about.stats.s2_value")}</div>
          </Card>
          <Card className="rounded-2xl p-4 bg-white/5 border-white/10">
            <div className="text-xs opacity-70">{t("company.about.stats.s3_label")}</div>
            <div className="mt-1 text-xl font-bold">{t("company.about.stats.s3_value")}</div>
          </Card>
          <Card className="rounded-2xl p-4 bg-white/5 border-white/10">
            <div className="text-xs opacity-70">{t("company.about.stats.s4_label")}</div>
            <div className="mt-1 text-xl font-bold">{t("company.about.stats.s4_value")}</div>
          </Card>
        </div>
      </section>

      {/* MISSION / VALUES */}
      <section className="mx-auto max-w-6xl px-5 pb-12">
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-lg font-bold tracking-tight">
              {t("company.about.mission_title")}
            </h2>
            <p className="mt-3 text-sm opacity-80 leading-relaxed">
              {t("company.about.mission_body")}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <Badge variant="secondary" className="rounded-full bg-white/10 border-white/10">
                {t("company.about.tags.tag1")}
              </Badge>
              <Badge variant="secondary" className="rounded-full bg-white/10 border-white/10">
                {t("company.about.tags.tag2")}
              </Badge>
              <Badge variant="secondary" className="rounded-full bg-white/10 border-white/10">
                {t("company.about.tags.tag3")}
              </Badge>
            </div>
          </Card>

          <Card className="rounded-2xl p-5 bg-white/5 border-white/10">
            <h2 className="text-lg font-bold tracking-tight">
              {t("company.about.values_title")}
            </h2>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {values.map((v) => (
                <div
                  key={v.title}
                  className="rounded-2xl border border-white/10 bg-black/20 p-4"
                >
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-xl flex items-center justify-center border border-[rgba(202,255,0,0.25)] bg-[rgba(202,255,0,0.10)] text-[rgba(202,255,0,0.95)]">
                      {v.icon}
                    </div>
                    <div className="font-semibold text-sm">{v.title}</div>
                  </div>
                  <p className="mt-2 text-xs opacity-75 leading-relaxed">{v.desc}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* BOTTOM CTA */}
        <Card className="mt-4 rounded-2xl p-5 bg-[rgba(202,255,0,0.08)] border border-[rgba(202,255,0,0.18)]">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">
                {t("company.about.bottom_cta_title")}
              </div>
              <div className="text-xs opacity-80 mt-1">
                {t("company.about.bottom_cta_subtitle")}
              </div>
            </div>
            <div className="flex gap-3">
              <Button asChild className="rounded-2xl">
                <Link to="/store">
                  {t("company.about.bottom_cta_store")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-2xl">
                <Link to="/blog">{t("company.about.bottom_cta_blog")}</Link>
              </Button>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
