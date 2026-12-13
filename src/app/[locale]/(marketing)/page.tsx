import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell } from "@/components/app-shell/app-shell";
import { PrivateLink } from "@/components/private-link";
import { buttonVariants } from "@/components/ui/button";
import { isLocale } from "@/i18n/locales";
import { VISUAL_ASSETS } from "@/lib/visual-assets";
import {
  HeroHardwareParallax,
  KineticFieldStage,
} from "@/features/home/ui/kinetic-field-stage";
import { BentoGrid, type BentoPillarItem } from "@/features/home/ui/bento-grid";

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
  const visuals = await getTranslations("Visuals");

  const heroPlates = VISUAL_ASSETS.heroBarbellPlates;

  const bentoPillars: readonly BentoPillarItem[] = [
    {
      index: "01",
      eyebrow: t("bento.strength.eyebrow"),
      title: t("bento.strength.title"),
      description: t("bento.strength.description"),
      metric: t("bento.strength.metric"),
      assetId: "bentoStrength",
      alt: visuals("bentoStrength"),
    },
    {
      index: "02",
      eyebrow: t("bento.conditioning.eyebrow"),
      title: t("bento.conditioning.title"),
      description: t("bento.conditioning.description"),
      metric: t("bento.conditioning.metric"),
      assetId: "bentoConditioning",
      alt: visuals("bentoConditioning"),
    },
    {
      index: "03",
      eyebrow: t("bento.biometrics.eyebrow"),
      title: t("bento.biometrics.title"),
      description: t("bento.biometrics.description"),
      metric: t("bento.biometrics.metric"),
      assetId: "bentoBiometrics",
      alt: visuals("bentoBiometrics"),
    },
  ];

  const telemetryLabels = {
    index: "04",
    eyebrow: t("telemetry.eyebrow"),
    title: t("telemetry.title"),
    description: t("telemetry.description"),
    ephemeralBadge: t("telemetry.ephemeralBadge"),
    loadLabel: t("telemetry.loadLabel"),
    repsLabel: t("telemetry.repsLabel"),
    unitKg: t("telemetry.unitKg"),
    unitReps: t("telemetry.unitReps"),
    decreaseLoad: t("telemetry.decreaseLoad"),
    increaseLoad: t("telemetry.increaseLoad"),
    decreaseReps: t("telemetry.decreaseReps"),
    increaseReps: t("telemetry.increaseReps"),
    volumeLabel: t("telemetry.volumeLabel"),
    oneRmLabel: t("telemetry.oneRmLabel"),
    epleyHint: t("telemetry.epleyHint"),
    simulateAction: t("telemetry.simulateAction"),
    loggedAction: t("telemetry.loggedAction"),
    loggedStatus: t("telemetry.loggedStatus"),
    readyStatus: t("telemetry.readyStatus"),
  } as const;

  const flowSteps = [
    {
      number: "01",
      title: t("flow.catalog.title"),
      description: t("flow.catalog.description"),
      cta: t("flow.catalog.cta"),
      href: `/${locale}/exercises`,
      isPrivate: false,
    },
    {
      number: "02",
      title: t("flow.programs.title"),
      description: t("flow.programs.description"),
      cta: t("flow.programs.cta"),
      href: `/${locale}/programs`,
      isPrivate: false,
    },
    {
      number: "03",
      title: t("flow.cockpit.title"),
      description: t("flow.cockpit.description"),
      cta: t("flow.cockpit.cta"),
      href: "/sign-in",
      isPrivate: true,
    },
  ] as const;

  return (
    <AppShell locale={locale} path="/" activeNav="home" fullBleed>
      {/* Act 1 — Glass-Free Spatial Obsidian Hero */}
      <KineticFieldStage backdropAlt={visuals("studioBackdrop")}>
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-6 lg:col-span-6">
            <p className="inline-flex items-center gap-2 font-mono text-[0.6875rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary"
              />
              <span>{t("hero.eyebrow")}</span>
            </p>

            <h1 className="font-display text-[clamp(3.25rem,8vw,6.5rem)] leading-[0.94] font-bold tracking-[-0.04em] text-foreground">
              {t("brand")}
            </h1>

            <p
              data-slot="hero-subhead"
              className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              {t("hero.subhead")}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <PrivateLink
                href="/sign-in"
                locale={locale}
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "min-h-11",
                })}
              >
                <span>{t("hero.startTraining")}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </PrivateLink>

              <a
                href={`/${locale}/exercises`}
                data-full-document-link="true"
                className={buttonVariants({
                  variant: "secondary",
                  size: "lg",
                  className: "min-h-11",
                })}
              >
                {t("hero.exerciseLibrary")}
              </a>
            </div>

            <dl className="grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
              <div>
                <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {t("hero.specs.architectureLabel")}
                </dt>
                <dd className="mt-1 font-mono text-xs font-medium text-foreground">
                  {t("hero.specs.architectureValue")}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {t("hero.specs.telemetryLabel")}
                </dt>
                <dd className="mt-1 font-mono text-xs font-medium text-foreground">
                  {t("hero.specs.telemetryValue")}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {t("hero.specs.languagesLabel")}
                </dt>
                <dd className="mt-1 font-mono text-xs font-medium text-foreground">
                  {t("hero.specs.languagesValue")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative flex items-center justify-center lg:col-span-6">
            <HeroHardwareParallax>
              <Image
                src={heroPlates.src}
                alt={visuals("heroBarbellPlates")}
                width={heroPlates.width}
                height={heroPlates.height}
                preload
                sizes="(max-width: 1024px) 92vw, 48vw"
                className="h-auto w-full max-w-[34rem] object-contain drop-shadow-[0_28px_48px_rgba(0,0,0,0.72)]"
              />
            </HeroHardwareParallax>
          </div>
        </div>
      </KineticFieldStage>

      {/* Act 2 — Architectural 1px Hairline Bento Grid + Telemetry Playground */}
      <section
        aria-labelledby="home-bento-heading"
        className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-20"
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
              {t("bento.eyebrow")}
            </p>
            <h2
              id="home-bento-heading"
              className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground"
            >
              {t("bento.title")}
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            {t("bento.subtitle")}
          </p>
        </div>

        <BentoGrid pillars={bentoPillars} telemetryLabels={telemetryLabels} />
      </section>

      {/* Act 3 — Precision System Flow Strip */}
      <section
        aria-labelledby="home-flow-heading"
        className="border-t border-border bg-surface/40"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-20">
          <div className="mb-8 space-y-2">
            <p className="font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
              {t("flow.eyebrow")}
            </p>
            <h2
              id="home-flow-heading"
              className="font-display text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.12] font-bold tracking-[-0.03em] text-foreground"
            >
              {t("flow.title")}
            </h2>
          </div>

          <ol className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
            {flowSteps.map((step) => (
              <li
                key={step.number}
                className="flex flex-col justify-between gap-6 bg-surface p-6 sm:p-7"
              >
                <div className="space-y-3">
                  <span className="inline-block font-mono text-xs font-semibold tracking-[0.12em] text-primary tabular-nums">
                    {step.number}
                  </span>
                  <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>

                <div className="pt-2">
                  {step.isPrivate ? (
                    <PrivateLink
                      href={step.href}
                      locale={locale}
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
                    >
                      <span>{step.cta}</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </PrivateLink>
                  ) : (
                    <a
                      href={step.href}
                      data-full-document-link="true"
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
                    >
                      <span>{step.cta}</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </AppShell>
  );
}
