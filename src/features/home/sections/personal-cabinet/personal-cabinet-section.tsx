import { ArrowRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import type { TrainingDayId } from "@/features/home/sections/personal-cabinet/nutrition-math";
import {
  NutritionStageClient,
  type NutritionStageLabels,
} from "@/features/home/sections/personal-cabinet/nutrition-stage-client";
import type { Locale } from "@/i18n/locales";

export type PersonalCabinetTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.personalCabinet">>
>;
export type PersonalCabinetVisualsTranslator = Awaited<
  ReturnType<typeof getTranslations<"Visuals">>
>;

export type PersonalCabinetSectionProps = Readonly<{
  locale: Locale;
  t: PersonalCabinetTranslator;
  visuals: PersonalCabinetVisualsTranslator;
  defaultDay?: TrainingDayId;
}>;

const PRIMARY_PILL_CTA_CLASS =
  "group inline-flex min-h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-brand px-7 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none lg:w-auto";

function buildNutritionStageLabels(
  t: PersonalCabinetTranslator,
  visuals: PersonalCabinetVisualsTranslator,
): NutritionStageLabels {
  return {
    chapterIndex: t("chapterIndex"),
    headingLine1: t("headingLine1"),
    headingLine2: t("headingLine2"),
    subtitle: t("subtitle"),
    dayTablistLabel: t("dayTablistLabel"),
    macroGroupLabel: t("macroGroupLabel"),
    ringAriaLabel: t("ringAriaLabel"),
    kcalUnit: t("units.kcal"),
    waterLabel: t("units.waterLabel"),
    creatineLabel: t("units.creatineLabel"),
    energyShareSuffix: t("units.energyShareSuffix"),
    ringHint: t("units.ringHint"),
    days: {
      recovery: {
        label: t("days.recovery.label"),
        meal: t("days.recovery.meal"),
        bowlAlt: visuals("nutritionRecoveryBowlAlt"),
      },
      upper: {
        label: t("days.upper.label"),
        meal: t("days.upper.meal"),
        bowlAlt: visuals("nutritionUpperBowlAlt"),
      },
      heavy: {
        label: t("days.heavy.label"),
        meal: t("days.heavy.meal"),
        bowlAlt: visuals("nutritionHeavyBowlAlt"),
      },
    },
    macros: {
      protein: {
        shortLabel: t("macros.protein.shortLabel"),
        fullLabel: t("macros.protein.fullLabel"),
      },
      carbs: {
        shortLabel: t("macros.carbs.shortLabel"),
        fullLabel: t("macros.carbs.fullLabel"),
      },
      fats: {
        shortLabel: t("macros.fats.shortLabel"),
        fullLabel: t("macros.fats.fullLabel"),
      },
    },
  };
}

/**
 * Pure Server Component entry for Section 05 (Adaptive Nutrition — Optical
 * Macro Aperture). Owns `<section id="personal-cabinet">`, AZ/EN copy
 * extraction, and the verified public full-document `/programs` CTA.
 */
export function PersonalCabinetSection({
  locale,
  t,
  visuals,
  defaultDay,
}: PersonalCabinetSectionProps) {
  const labels = buildNutritionStageLabels(t, visuals);

  const primaryCta = (
    <a
      href={`/${locale}/programs`}
      data-full-document-link="true"
      data-slot="personal-cabinet-cta"
      className={PRIMARY_PILL_CTA_CLASS}
    >
      <span>{t("cta")}</span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
        strokeWidth={2.2}
      />
    </a>
  );

  return (
    <section
      id="personal-cabinet"
      aria-labelledby="personal-cabinet-heading"
      data-slot="personal-cabinet"
      className="relative w-full scroll-mt-24 border-t border-border bg-background"
    >
      <NutritionStageClient
        labels={labels}
        primaryCta={primaryCta}
        {...(defaultDay ? { defaultDay } : {})}
      />
    </section>
  );
}
