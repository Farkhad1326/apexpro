import { ArrowRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import type { AtlasLiftId } from "@/features/home/sections/exercise-atlas/atlas-kinematics";
import {
  AtlasStageClient,
  type AtlasStageLabels,
} from "@/features/home/sections/exercise-atlas/atlas-stage-client";
import type { Locale } from "@/i18n/locales";
import { VISUAL_ASSETS } from "@/lib/visual-assets";

export type ExerciseAtlasTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.exerciseAtlas">>
>;
export type ExerciseAtlasVisualsTranslator = Awaited<
  ReturnType<typeof getTranslations<"Visuals">>
>;

export type ExerciseAtlasSectionProps = Readonly<{
  locale: Locale;
  t: ExerciseAtlasTranslator;
  visuals: ExerciseAtlasVisualsTranslator;
  defaultLift?: AtlasLiftId;
}>;

const PRIMARY_PILL_CTA_CLASS =
  "group inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-brand px-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none";

function buildAtlasStageLabels(
  t: ExerciseAtlasTranslator,
  visuals: ExerciseAtlasVisualsTranslator,
): AtlasStageLabels {
  return {
    headingLine1: t("headingLine1"),
    headingLine2: t("headingLine2"),
    liftSelectorLabel: t("liftSelectorLabel"),
    canvasAriaLabel: t("canvasAriaLabel"),
    playRep: t("controls.playRep"),
    pauseRep: t("controls.pauseRep"),
    scrubberAriaLabel: t("controls.scrubberAriaLabel"),
    phases: {
      eccentric: t("phases.eccentric"),
      depth: t("phases.depth"),
      concentric: t("phases.concentric"),
    },
    posterSrcByLift: {
      squat: VISUAL_ASSETS.atlasSquat.src,
      rdl: VISUAL_ASSETS.atlasRdl.src,
      incline: VISUAL_ASSETS.atlasIncline.src,
      pullup: VISUAL_ASSETS.atlasPullup.src,
    },
    posterAltByLift: {
      squat: visuals("atlasSquatAlt"),
      rdl: visuals("atlasRdlAlt"),
      incline: visuals("atlasInclineAlt"),
      pullup: visuals("atlasPullupAlt"),
    },
    lifts: {
      squat: {
        name: t("lifts.squat.name"),
        equipmentLine: t("lifts.squat.equipmentLine"),
        trackingLine: t("lifts.squat.trackingLine"),
        mobileSummary: t("lifts.squat.mobileSummary"),
        overlay: {
          angleLabel: t("lifts.squat.angleLabel"),
          callouts: {
            primary: t("lifts.squat.callouts.primary"),
            synergist: t("lifts.squat.callouts.synergist"),
            tempo: t("lifts.squat.callouts.tempo"),
          },
        },
      },
      rdl: {
        name: t("lifts.rdl.name"),
        equipmentLine: t("lifts.rdl.equipmentLine"),
        trackingLine: t("lifts.rdl.trackingLine"),
        mobileSummary: t("lifts.rdl.mobileSummary"),
        overlay: {
          angleLabel: t("lifts.rdl.angleLabel"),
          callouts: {
            primary: t("lifts.rdl.callouts.primary"),
            synergist: t("lifts.rdl.callouts.synergist"),
            tempo: t("lifts.rdl.callouts.tempo"),
          },
        },
      },
      incline: {
        name: t("lifts.incline.name"),
        equipmentLine: t("lifts.incline.equipmentLine"),
        trackingLine: t("lifts.incline.trackingLine"),
        mobileSummary: t("lifts.incline.mobileSummary"),
        overlay: {
          angleLabel: t("lifts.incline.angleLabel"),
          callouts: {
            primary: t("lifts.incline.callouts.primary"),
            synergist: t("lifts.incline.callouts.synergist"),
            tempo: t("lifts.incline.callouts.tempo"),
          },
        },
      },
      pullup: {
        name: t("lifts.pullup.name"),
        equipmentLine: t("lifts.pullup.equipmentLine"),
        trackingLine: t("lifts.pullup.trackingLine"),
        mobileSummary: t("lifts.pullup.mobileSummary"),
        overlay: {
          angleLabel: t("lifts.pullup.angleLabel"),
          callouts: {
            primary: t("lifts.pullup.callouts.primary"),
            synergist: t("lifts.pullup.callouts.synergist"),
            tempo: t("lifts.pullup.callouts.tempo"),
          },
        },
      },
    },
  };
}

/**
 * Pure Server Component entry for Section 04 (Exercise Atlas: "Master The
 * Mechanics"). Owns `<section id="exercise-atlas">`, i18n extraction, and the
 * single solid `#C8FF00` full-document link to `/{locale}/exercises`.
 */
export function ExerciseAtlasSection({
  locale,
  t,
  visuals,
  defaultLift,
}: ExerciseAtlasSectionProps) {
  const labels = buildAtlasStageLabels(t, visuals);

  const primaryCta = (
    <a
      href={`/${locale}/exercises`}
      data-full-document-link="true"
      data-slot="exercise-atlas-cta"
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
      id="exercise-atlas"
      aria-labelledby="exercise-atlas-heading"
      data-slot="exercise-atlas"
      className="relative w-full scroll-mt-20 bg-background"
    >
      <AtlasStageClient
        labels={labels}
        primaryCta={primaryCta}
        {...(defaultLift ? { defaultLift } : {})}
      />
    </section>
  );
}
