import { ArrowUpRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import {
  FaqBenchClient,
  type FaqBenchLabels,
} from "@/features/home/sections/faq/faq-bench-client";
import type { Locale } from "@/i18n/locales";

export type FaqTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.faq">>
>;

export type FaqSectionProps = Readonly<{
  locale: Locale;
  t: FaqTranslator;
  defaultStopIndex?: number;
}>;

function buildFaqLabels(t: FaqTranslator): FaqBenchLabels {
  return {
    chapterIndex: t("chapterIndex"),
    heading: t("heading"),
    keyboardHint: t("keyboardHint"),
    railAriaLabel: t("railAriaLabel"),
    railHint: t("railHint"),
    benchAriaLabel: t("benchAriaLabel"),
    stops: {
      baseFree: {
        railLabel: t("stops.baseFree.railLabel"),
        categoryTag: t("stops.baseFree.categoryTag"),
        headline: t("stops.baseFree.headline"),
        explanation: t("stops.baseFree.explanation"),
        specLeft: t("stops.baseFree.specLeft"),
        specRight: t("stops.baseFree.specRight"),
      },
      cancelAnytime: {
        railLabel: t("stops.cancelAnytime.railLabel"),
        categoryTag: t("stops.cancelAnytime.categoryTag"),
        headline: t("stops.cancelAnytime.headline"),
        explanation: t("stops.cancelAnytime.explanation"),
        specLeft: t("stops.cancelAnytime.specLeft"),
        specRight: t("stops.cancelAnytime.specRight"),
      },
      nutritionAdaptive: {
        railLabel: t("stops.nutritionAdaptive.railLabel"),
        categoryTag: t("stops.nutritionAdaptive.categoryTag"),
        headline: t("stops.nutritionAdaptive.headline"),
        explanation: t("stops.nutritionAdaptive.explanation"),
        specLeft: t("stops.nutritionAdaptive.specLeft"),
        specRight: t("stops.nutritionAdaptive.specRight"),
      },
      experienceLevel: {
        railLabel: t("stops.experienceLevel.railLabel"),
        categoryTag: t("stops.experienceLevel.categoryTag"),
        headline: t("stops.experienceLevel.headline"),
        explanation: t("stops.experienceLevel.explanation"),
        specLeft: t("stops.experienceLevel.specLeft"),
        specRight: t("stops.experienceLevel.specRight"),
      },
      gymSpeed: {
        railLabel: t("stops.gymSpeed.railLabel"),
        categoryTag: t("stops.gymSpeed.categoryTag"),
        headline: t("stops.gymSpeed.headline"),
        explanation: t("stops.gymSpeed.explanation"),
        specLeft: t("stops.gymSpeed.specLeft"),
        specRight: t("stops.gymSpeed.specRight"),
      },
      coachLab: {
        railLabel: t("stops.coachLab.railLabel"),
        categoryTag: t("stops.coachLab.categoryTag"),
        headline: t("stops.coachLab.headline"),
        explanation: t("stops.coachLab.explanation"),
        specLeft: t("stops.coachLab.specLeft"),
        specRight: t("stops.coachLab.specRight"),
      },
    },
    instruments: {
      baseFree: {
        sliderLabel: t("instruments.baseFree.sliderLabel"),
        horizonPrefix: t("instruments.baseFree.horizonPrefix"),
        monthlyRateLabel: t("instruments.baseFree.monthlyRateLabel"),
        perMonthSuffix: t("instruments.baseFree.perMonthSuffix"),
        atlasLabel: t("instruments.baseFree.atlasLabel"),
        baseLogLabel: t("instruments.baseFree.baseLogLabel"),
        alwaysActiveLabel: t("instruments.baseFree.alwaysActiveLabel"),
      },
      cancelAnytime: {
        switchAriaLabel: t("instruments.cancelAnytime.switchAriaLabel"),
        activeOption: t("instruments.cancelAnytime.activeOption"),
        cancelledOption: t("instruments.cancelAnytime.cancelledOption"),
        penaltyLabel: t("instruments.cancelAnytime.penaltyLabel"),
        accessLabel: t("instruments.cancelAnytime.accessLabel"),
        accessActiveValue: t("instruments.cancelAnytime.accessActiveValue"),
        accessCancelledValue: t(
          "instruments.cancelAnytime.accessCancelledValue",
        ),
        dataLabel: t("instruments.cancelAnytime.dataLabel"),
        dataRetainedValue: t("instruments.cancelAnytime.dataRetainedValue"),
        cycleStartLabel: t("instruments.cancelAnytime.cycleStartLabel"),
        cycleEndLabel: t("instruments.cancelAnytime.cycleEndLabel"),
      },
      nutritionAdaptive: {
        toggleAriaLabel: t("instruments.nutritionAdaptive.toggleAriaLabel"),
        restDay: t("instruments.nutritionAdaptive.restDay"),
        heavyDay: t("instruments.nutritionAdaptive.heavyDay"),
        proteinLabel: t("instruments.nutritionAdaptive.proteinLabel"),
        carbsLabel: t("instruments.nutritionAdaptive.carbsLabel"),
        fatsLabel: t("instruments.nutritionAdaptive.fatsLabel"),
        baseTag: t("instruments.nutritionAdaptive.baseTag"),
        steadyTag: t("instruments.nutritionAdaptive.steadyTag"),
      },
      experienceLevel: {
        selectorAriaLabel: t("instruments.experienceLevel.selectorAriaLabel"),
        cycleHeader: t("instruments.experienceLevel.cycleHeader"),
        progressionHeader: t("instruments.experienceLevel.progressionHeader"),
        volumeHeader: t("instruments.experienceLevel.volumeHeader"),
        levels: {
          beginner: {
            label: t("instruments.experienceLevel.levels.beginner.label"),
            cycle: t("instruments.experienceLevel.levels.beginner.cycle"),
            progression: t(
              "instruments.experienceLevel.levels.beginner.progression",
            ),
            volume: t("instruments.experienceLevel.levels.beginner.volume"),
          },
          intermediate: {
            label: t("instruments.experienceLevel.levels.intermediate.label"),
            cycle: t("instruments.experienceLevel.levels.intermediate.cycle"),
            progression: t(
              "instruments.experienceLevel.levels.intermediate.progression",
            ),
            volume: t("instruments.experienceLevel.levels.intermediate.volume"),
          },
          advanced: {
            label: t("instruments.experienceLevel.levels.advanced.label"),
            cycle: t("instruments.experienceLevel.levels.advanced.cycle"),
            progression: t(
              "instruments.experienceLevel.levels.advanced.progression",
            ),
            volume: t("instruments.experienceLevel.levels.advanced.volume"),
          },
        },
      },
      gymSpeed: {
        addSetButton: t("instruments.gymSpeed.addSetButton"),
        resetSetButton: t("instruments.gymSpeed.resetSetButton"),
        setsHeader: t("instruments.gymSpeed.setsHeader"),
        tonnageHeader: t("instruments.gymSpeed.tonnageHeader"),
        oneRmHeader: t("instruments.gymSpeed.oneRmHeader"),
        latencyHeader: t("instruments.gymSpeed.latencyHeader"),
        kgUnit: t("instruments.gymSpeed.kgUnit"),
      },
      coachLab: {
        switchLabel: t("instruments.coachLab.switchLabel"),
        singleOption: t("instruments.coachLab.singleOption"),
        rosterOption: t("instruments.coachLab.rosterOption"),
        coachNodeLabel: t("instruments.coachLab.coachNodeLabel"),
        channelsHeader: t("instruments.coachLab.channelsHeader"),
      },
    },
  };
}

/**
 * Pure Server Component entry for Section 08 ("Specifications": Interactive
 * Verification Bench + Leica Vernier Calibration Rail). Owns `<section id="faq">`,
 * locked desktop proportion, localized AZ/EN copy extraction, and the verified
 * public `<a href="/{locale}/programs">` link for Stop 06.
 */
export function FaqSection({ locale, t, defaultStopIndex }: FaqSectionProps) {
  const labels = buildFaqLabels(t);
  const coachPublicActionLabel = t("instruments.coachLab.publicLinkLabel");

  const coachPublicActionSlot = (
    <a
      href={`/${locale}/programs`}
      data-full-document-link="true"
      data-slot="faq-coach-public-link"
      className="group inline-flex min-h-11 items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.12em] whitespace-nowrap text-foreground/85 uppercase transition-colors duration-(--motion-fast) hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <span>{coachPublicActionLabel}</span>
      <ArrowUpRight
        aria-hidden="true"
        className="size-3.5 transition-transform duration-(--motion-fast) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
        strokeWidth={1.75}
      />
    </a>
  );

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      data-slot="faq"
      className="relative w-full scroll-mt-20 overflow-hidden border-t border-foreground/10 bg-background lg:min-h-[clamp(680px,92svh,860px)]"
    >
      <FaqBenchClient
        labels={labels}
        coachPublicActionSlot={coachPublicActionSlot}
        {...(defaultStopIndex !== undefined ? { defaultStopIndex } : {})}
      />
    </section>
  );
}
