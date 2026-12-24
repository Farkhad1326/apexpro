import { ArrowRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import { PrivateLink } from "@/components/private-link";
import type {
  CabinetModeId,
  LoadTierId,
} from "@/features/home/sections/personal-cabinet/cabinet-data";
import {
  CabinetStageClient,
  type CabinetStageLabels,
} from "@/features/home/sections/personal-cabinet/cabinet-stage-client";
import type { Locale } from "@/i18n/locales";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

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
  defaultMode?: CabinetModeId;
  defaultLoadTier?: LoadTierId;
}>;

const PRIMARY_PILL_CTA_CLASS =
  "group inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-brand px-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none";

function buildCabinetStageLabels(
  t: PersonalCabinetTranslator,
  visuals: PersonalCabinetVisualsTranslator,
): CabinetStageLabels {
  return {
    headingLine1: t("headingLine1"),
    headingLine2: t("headingLine2"),
    subtitle: t("subtitle"),
    modeTablistLabel: t("modeTablistLabel"),
    loadTierGroupLabel: t("loadTierGroupLabel"),
    ingredientSelectorLabel: t("ingredientSelectorLabel"),
    canvasAriaLabel: t("canvasAriaLabel"),
    imageSrc: VISUAL_ASSETS.cabinetNutrition.src,
    imageAlt: visuals("cabinetNutritionAlt"),
    modes: {
      nutrition: {
        title: t("modes.nutrition.title"),
        tag: t("modes.nutrition.tag"),
      },
      prVault: {
        title: t("modes.prVault.title"),
        tag: t("modes.prVault.tag"),
      },
      coachSync: {
        title: t("modes.coachSync.title"),
        tag: t("modes.coachSync.tag"),
      },
    },
    loadTiers: {
      recovery: t("loadTiers.recovery"),
      upper: t("loadTiers.upper"),
      legs: t("loadTiers.legs"),
    },
    units: {
      kcal: t("units.kcal"),
      proteinShort: t("units.proteinShort"),
      carbsShort: t("units.carbsShort"),
      fatsShort: t("units.fatsShort"),
      weeksSummary: t("units.weeksSummary"),
      coachSummary: t("units.coachSummary"),
    },
    mobileIngredients: {
      steak: t("mobileIngredients.steak"),
      broccolini: t("mobileIngredients.broccolini"),
      avocado: t("mobileIngredients.avocado"),
      carafe: t("mobileIngredients.carafe"),
    },
    hud: {
      hotspots: {
        steak: {
          label: t("hud.hotspots.steak.label"),
          metricPrefix: t("hud.hotspots.steak.metricPrefix"),
          creatineTag: t("hud.hotspots.carafe.creatineTag"),
        },
        broccolini: {
          label: t("hud.hotspots.broccolini.label"),
          metricPrefix: t("hud.hotspots.broccolini.metricPrefix"),
          creatineTag: t("hud.hotspots.carafe.creatineTag"),
        },
        avocado: {
          label: t("hud.hotspots.avocado.label"),
          metricPrefix: t("hud.hotspots.avocado.metricPrefix"),
          creatineTag: t("hud.hotspots.carafe.creatineTag"),
        },
        carafe: {
          label: t("hud.hotspots.carafe.label"),
          metricPrefix: t("hud.hotspots.carafe.metricPrefix"),
          creatineTag: t("hud.hotspots.carafe.creatineTag"),
        },
      },
      prVault: {
        squatLabel: t("hud.prVault.squatLabel"),
        rdlLabel: t("hud.prVault.rdlLabel"),
        consistencyLabel: t("hud.prVault.consistencyLabel"),
        progressionDeltaLabel: t("hud.prVault.progressionDeltaLabel"),
      },
      coachSync: {
        athleteNodeLabel: t("hud.coachSync.athleteNodeLabel"),
        coachNodeLabel: t("hud.coachSync.coachNodeLabel"),
        lockStatusLabel: t("hud.coachSync.lockStatusLabel"),
      },
    },
  };
}

/**
 * Pure Server Component entry for Section 05 (Personal Cabinet & Living
 * Nutrition Engine). Owns `<section id="personal-cabinet">`, AZ/EN copy
 * extraction, and the single full-document `<PrivateLink href="/profile">` CTA.
 */
export function PersonalCabinetSection({
  locale,
  t,
  visuals,
  defaultMode,
  defaultLoadTier,
}: PersonalCabinetSectionProps) {
  const labels = buildCabinetStageLabels(t, visuals);

  const primaryCta = (
    <PrivateLink
      href="/profile"
      locale={locale}
      data-slot="personal-cabinet-cta"
      className={PRIMARY_PILL_CTA_CLASS}
    >
      <span>{t("cta")}</span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
        strokeWidth={2.2}
      />
    </PrivateLink>
  );

  return (
    <section
      id="personal-cabinet"
      aria-labelledby="personal-cabinet-heading"
      data-slot="personal-cabinet"
      className="relative w-full scroll-mt-20 border-t border-border bg-background"
    >
      <CabinetStageClient
        labels={labels}
        primaryCta={primaryCta}
        {...(defaultMode ? { defaultMode } : {})}
        {...(defaultLoadTier ? { defaultLoadTier } : {})}
      />
    </section>
  );
}
