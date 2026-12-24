import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import { PrivateLink } from "@/components/private-link";
import type { TrainingModeId } from "@/features/home/sections/training-architecture/anatomy-zones";
import {
  SculptStageClient,
  type SculptStageLabels,
} from "@/features/home/sections/training-architecture/sculpt-stage-client";
import type { Locale } from "@/i18n/locales";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

export type TrainingArchitectureTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.trainingArchitecture">>
>;
export type TrainingVisualsTranslator = Awaited<
  ReturnType<typeof getTranslations<"Visuals">>
>;

export type TrainingArchitectureSectionProps = Readonly<{
  locale: Locale;
  t: TrainingArchitectureTranslator;
  visuals: TrainingVisualsTranslator;
  defaultMode?: TrainingModeId;
}>;

const PRIMARY_PILL_CTA_CLASS =
  "group inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-brand px-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none";

const SECONDARY_QUIET_LINK_CLASS =
  "inline-flex min-h-11 items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.12em] whitespace-nowrap text-muted-foreground uppercase transition-colors duration-(--motion-fast) hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand motion-reduce:transition-none";

function buildSculptStageLabels(
  t: TrainingArchitectureTranslator,
  visuals: TrainingVisualsTranslator,
): SculptStageLabels {
  return {
    headingLine1: t("headingLine1"),
    headingLine2: t("headingLine2"),
    modesLabel: t("modesLabel"),
    modes: {
      fullBody: t("modes.fullBody"),
      upperLower: t("modes.upperLower"),
      strengthPeak: t("modes.strengthPeak"),
      custom: t("modes.custom"),
    },
    whisperLine1: t("whisperLine1"),
    whisperLine2: t("whisperLine2"),
    sculptureAriaLabel: t("sculptureAriaLabel"),
    imageSrc: VISUAL_ASSETS.trainingAnatomy.src,
    imageAlt: visuals("trainingAnatomyAlt"),
    callouts: {
      muscles: {
        chest: t("muscles.chest"),
        upperBack: t("muscles.upperBack"),
        arms: t("muscles.arms"),
        core: t("muscles.core"),
        quads: t("muscles.quads"),
      },
      exercises: {
        barbellBench: t("exercises.barbellBench"),
        inclineDbPress: t("exercises.inclineDbPress"),
        weightedDip: t("exercises.weightedDip"),
        weightedPullup: t("exercises.weightedPullup"),
        chestSupportedRow: t("exercises.chestSupportedRow"),
        pendlayRow: t("exercises.pendlayRow"),
        backSquat: t("exercises.backSquat"),
        hackSquat: t("exercises.hackSquat"),
        bulgarianSplitSquat: t("exercises.bulgarianSplitSquat"),
        inclineCurl: t("exercises.inclineCurl"),
        overheadTriceps: t("exercises.overheadTriceps"),
        hammerCurl: t("exercises.hammerCurl"),
        hangingLegRaise: t("exercises.hangingLegRaise"),
        abWheelRollout: t("exercises.abWheelRollout"),
        cableWoodchop: t("exercises.cableWoodchop"),
      },
      setsUnit: t("setsUnit"),
      setsPerWeek: t("setsPerWeek"),
      calloutsGroupLabel: t("calloutsGroupLabel"),
      inspector: {
        weeklyVolume: t("inspector.weeklyVolume"),
        assignedLifts: t("inspector.assignedLifts"),
        cycleLift: t("inspector.cycleLift"),
        decreaseSets: t("inspector.decreaseSets"),
        increaseSets: t("inspector.increaseSets"),
        close: t("inspector.close"),
        customActiveNote: t("inspector.customActiveNote"),
        zoneSelectorLabel: t("inspector.zoneSelectorLabel"),
      },
    },
  };
}

/**
 * Pure Server Component entry for Section 03 (Training Architecture:
 * "Sculpt The Load" Interactive 3D Particle Anatomy).
 * Owns `<section id="training-architecture">`, locked desktop stage height
 * (`0px` CLS), AZ/EN copy extraction, and full-document public/private links.
 */
export function TrainingArchitectureSection({
  locale,
  t,
  visuals,
  defaultMode,
}: TrainingArchitectureSectionProps) {
  const labels = buildSculptStageLabels(t, visuals);

  const programsPrimaryCta = (
    <a
      href={`/${locale}/programs`}
      data-full-document-link="true"
      data-slot="training-arch-cta-programs"
      className={PRIMARY_PILL_CTA_CLASS}
    >
      <span>{t("actions.explorePrograms")}</span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
        strokeWidth={2.2}
      />
    </a>
  );

  const builderPrimaryCta = (
    <PrivateLink
      href="/my-programs"
      locale={locale}
      data-slot="training-arch-cta-builder"
      className={PRIMARY_PILL_CTA_CLASS}
    >
      <span>{t("actions.openBuilder")}</span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
        strokeWidth={2.2}
      />
    </PrivateLink>
  );

  const programsSecondaryLink = (
    <a
      href={`/${locale}/programs`}
      data-full-document-link="true"
      data-slot="training-arch-secondary-programs"
      className={SECONDARY_QUIET_LINK_CLASS}
    >
      <span>{t("actions.explorePrograms")}</span>
      <ArrowUpRight
        className="size-3.5"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </a>
  );

  const builderSecondaryLink = (
    <PrivateLink
      href="/my-programs"
      locale={locale}
      data-slot="training-arch-secondary-builder"
      className={SECONDARY_QUIET_LINK_CLASS}
    >
      <span>{t("actions.openBuilder")}</span>
      <ArrowUpRight
        className="size-3.5"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </PrivateLink>
  );

  return (
    <section
      id="training-architecture"
      aria-labelledby="training-architecture-heading"
      data-slot="training-architecture"
      className="relative w-full scroll-mt-20 overflow-hidden bg-background lg:h-[clamp(660px,92svh,840px)]"
    >
      <SculptStageClient
        labels={labels}
        programsPrimaryCta={programsPrimaryCta}
        builderPrimaryCta={builderPrimaryCta}
        programsSecondaryLink={programsSecondaryLink}
        builderSecondaryLink={builderSecondaryLink}
        {...(defaultMode ? { defaultMode } : {})}
      />
    </section>
  );
}
