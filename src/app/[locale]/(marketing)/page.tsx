import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell } from "@/components/app-shell/app-shell";
import { PrivateLink } from "@/components/private-link";
import { isLocale } from "@/i18n/locales";
import { EcosystemMapSection } from "@/features/home/sections/ecosystem";
import { ExerciseAtlasSection } from "@/features/home/sections/exercise-atlas";
import { HeroSection } from "@/features/home/sections/hero-section";
import { PersonalCabinetSection } from "@/features/home/sections/personal-cabinet";
import { ProofOfLoadSection } from "@/features/home/sections/proof-of-load";
import { TrainingArchitectureSection } from "@/features/home/sections/training-architecture";
import { MagneticButton } from "@/features/home/ui/magnetic-button";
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

      {/* Act 6 — Kinetic Horizon Closing CTA */}
      <section
        aria-labelledby="closing-horizon-heading"
        data-slot="closing-horizon"
        className="relative overflow-hidden border-t border-border bg-background py-28 sm:py-36"
      >
        <div
          aria-hidden="true"
          className="kinetic-horizon-glow pointer-events-none absolute inset-0"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start gap-8 px-5 sm:px-8">
          <h2
            id="closing-horizon-heading"
            className="max-w-3xl font-display text-[clamp(2.25rem,5.5vw,4.5rem)] leading-[0.98] font-bold tracking-[-0.04em] text-foreground text-balance"
          >
            {t("closing.heading")}
          </h2>

          <p className="max-w-xl text-base leading-relaxed text-foreground/75 sm:text-lg">
            {t("closing.subtitle")}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <MagneticButton>
              <PrivateLink
                href="/sign-in"
                locale={locale}
                className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-primary py-1.5 pr-1.5 pl-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-primary/90 active:scale-[0.98]"
              >
                <span>{t("hero.startTraining")}</span>
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 items-center justify-center rounded-full bg-primary-foreground/12 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                >
                  <ArrowUpRight className="size-4" strokeWidth={2} />
                </span>
              </PrivateLink>
            </MagneticButton>

            <a
              href={`/${locale}/programs`}
              data-full-document-link="true"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border-strong bg-surface/85 px-6 text-sm font-semibold whitespace-nowrap text-foreground transition-colors duration-(--motion-fast) hover:border-foreground/60 hover:bg-surface-raised"
            >
              <span>{t("closing.browsePrograms")}</span>
              <ArrowUpRight
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
