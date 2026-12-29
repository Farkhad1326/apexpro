import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell } from "@/components/app-shell/app-shell";
import { isLocale } from "@/i18n/locales";
import { ClosingCtaSection } from "@/features/home/sections/closing-cta";
import { EcosystemMapSection } from "@/features/home/sections/ecosystem";
import { ExerciseAtlasSection } from "@/features/home/sections/exercise-atlas";
import { FaqSection } from "@/features/home/sections/faq";
import { HeroSection } from "@/features/home/sections/hero-section";
import { PersonalCabinetSection } from "@/features/home/sections/personal-cabinet";
import { PricingSection } from "@/features/home/sections/pricing";
import { ProofOfLoadSection } from "@/features/home/sections/proof-of-load";
import { TrainingArchitectureSection } from "@/features/home/sections/training-architecture";
import {
  ScrollManifesto,
  type ManifestoStatement,
} from "@/features/home/ui/scroll-manifesto";

type Props = Readonly<{ params: Promise<{ locale: string }> }>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Home" });
  return {
    title: `${t("brand")} | ${t("metaTitle")}`,
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}`,
      languages: { az: "/az", en: "/en", "x-default": "/az" },
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("Home");
  const ecosystemT = await getTranslations("Home.ecosystemMap");
  const trainingT = await getTranslations("Home.trainingArchitecture");
  const atlasT = await getTranslations("Home.exerciseAtlas");
  const cabinetT = await getTranslations("Home.personalCabinet");
  const proofT = await getTranslations("Home.proofOfLoad");
  const pricingT = await getTranslations("Home.pricing");
  const faqT = await getTranslations("Home.faq");
  const closingT = await getTranslations("Home.closing");
  const visuals = await getTranslations("Visuals");

  const manifestoStatements: readonly ManifestoStatement[] = [
    {
      id: "line-1",
      tokens: [
        { text: t("manifesto.s1.w1") },
        { text: t("manifesto.s1.w2") },
        { text: t("manifesto.s1.w3"), accent: true },
        { text: t("manifesto.s1.w4") },
        { text: t("manifesto.s1.w5") },
      ],
    },
    {
      id: "line-2",
      tokens: [
        { text: t("manifesto.s2.w1") },
        { text: t("manifesto.s2.w2") },
        { text: t("manifesto.s2.w3") },
        { text: t("manifesto.s2.w4"), accent: true },
        { text: t("manifesto.s2.w5") },
      ],
    },
    {
      id: "line-3",
      tokens: [
        { text: t("manifesto.s3.w1") },
        { text: t("manifesto.s3.w2") },
        { text: t("manifesto.s3.w3") },
        { text: t("manifesto.s3.w4"), accent: true },
      ],
    },
  ];

  const tickerItems = [
    t("manifesto.ticker.item1"),
    t("manifesto.ticker.item2"),
    t("manifesto.ticker.item3"),
    t("manifesto.ticker.item4"),
    t("manifesto.ticker.item5"),
  ] as const;

  return (
    <AppShell
      locale={locale}
      path="/"
      activeNav="home"
      navVariant="public"
      fullBleed
    >
      {/* Act 1 — Kinetic Aperture Hero (Nike Lab Chiaroscuro x Porsche Design) */}
      <HeroSection
        locale={locale}
        labels={{
          headlineLine1: t("hero.headlineLine1"),
          headlineLine2: t("hero.headlineLine2"),
          modeGroupLabel: t("hero.modeGroupLabel"),
          modes: {
            strength: {
              label: t("hero.modes.strength.label"),
              description: t("hero.modes.strength.description"),
            },
            hypertrophy: {
              label: t("hero.modes.hypertrophy.label"),
              description: t("hero.modes.hypertrophy.description"),
            },
            performance: {
              label: t("hero.modes.performance.label"),
              description: t("hero.modes.performance.description"),
            },
          },
          startTraining: t("hero.startTraining"),
          exploreExercises: t("hero.exploreExercises"),
          scrollCue: t("hero.scrollCue"),
          heroAlt: visuals("heroEditorialAlt"),
          backdropAlt: visuals("studioBackdrop"),
        }}
      />

      {/* Section 02: Unified Ecosystem (Editorial Photography Showcase & Live Specimens) */}
      <EcosystemMapSection locale={locale} t={ecosystemT} visuals={visuals} />

      {/* Section 03: Training Architecture (Ready Programs ↔ Routine Builder Workbench) */}
      <TrainingArchitectureSection
        locale={locale}
        t={trainingT}
        visuals={visuals}
      />

      {/* Act 4 — Scroll-Reveal Manifesto + Kinetic Ticker */}
      <ScrollManifesto
        ariaLabel={t("manifesto.sectionLabel")}
        statements={manifestoStatements}
        tickerItems={tickerItems}
      />

      {/* Section 04 — Exercise Atlas: Scroll-Scrubbed <canvas> Biomechanics Stage */}
      <ExerciseAtlasSection locale={locale} t={atlasT} visuals={visuals} />

      {/* Section 05 — Personal Cabinet & Living Nutrition Engine */}
      <PersonalCabinetSection locale={locale} t={cabinetT} visuals={visuals} />

      {/* Section 06 — Proof of Load: Swiss Architectural Performance Ledger */}
      <ProofOfLoadSection locale={locale} t={proofT} visuals={visuals} />

      {/* Section 07 — System Access: 3D System Capacity & Module Morph Field */}
      <PricingSection locale={locale} t={pricingT} />

      {/* Section 08 — Specifications: Interactive Verification Bench + Leica Vernier Rail */}
      <FaqSection locale={locale} t={faqT} />

      {/* Section 09 — Closing CTA: The Tension Horizon */}
      <ClosingCtaSection locale={locale} t={closingT} />
    </AppShell>
  );
}
