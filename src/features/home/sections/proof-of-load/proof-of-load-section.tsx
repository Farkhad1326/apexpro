import { ArrowRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import type { ProofProfileId } from "@/features/home/sections/proof-of-load/proof-data";
import {
  ProofLidarClient,
  type ProofLidarLabels,
} from "@/features/home/sections/proof-of-load/proof-lidar-client";
import type { Locale } from "@/i18n/locales";

export type ProofOfLoadTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.proofOfLoad">>
>;
export type ProofOfLoadVisualsTranslator = Awaited<
  ReturnType<typeof getTranslations<"Visuals">>
>;

export type ProofOfLoadSectionProps = Readonly<{
  locale: Locale;
  t: ProofOfLoadTranslator;
  visuals: ProofOfLoadVisualsTranslator;
  defaultProfileId?: ProofProfileId;
  defaultProgress?: number;
}>;

const PRIMARY_PILL_CTA_CLASS =
  "group inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-brand px-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none";

function buildProofLidarLabels(
  t: ProofOfLoadTranslator,
  visuals: ProofOfLoadVisualsTranslator,
): ProofLidarLabels {
  return {
    chapterIndex: t("chapterIndex"),
    headingLine1: t("headingLine1"),
    headingLine2: t("headingLine2"),
    profilesTablistLabel: t("profilesTablistLabel"),
    canvasAriaLabel: t("canvasAriaLabel"),
    weekPrefix: t("weekPrefix"),
    sessionsUnit: t("sessionsUnit"),
    weightLabel: t("weightLabel"),
    disclaimer: t("disclaimer"),
    hud: {
      sliderLabel: t("hud.sliderLabel"),
      reconstructionLabel: t("hud.reconstructionLabel"),
      weekShortPrefix: t("hud.weekShortPrefix"),
      weekPrefix: t("weekPrefix"),
      reducedModeGroupLabel: t("hud.reducedModeGroupLabel"),
    },
    profiles: {
      "profile-01": {
        title: t("profiles.profile01.title"),
        meta: t("profiles.profile01.meta"),
        beforeAlt: visuals("proofBlock01BeforeAlt"),
        afterAlt: visuals("proofBlock01AfterAlt"),
      },
      "profile-02": {
        title: t("profiles.profile02.title"),
        meta: t("profiles.profile02.meta"),
        beforeAlt: visuals("proofBlock02BeforeAlt"),
        afterAlt: visuals("proofBlock02AfterAlt"),
      },
      "profile-03": {
        title: t("profiles.profile03.title"),
        meta: t("profiles.profile03.meta"),
        beforeAlt: visuals("proofBlock03BeforeAlt"),
        afterAlt: visuals("proofBlock03AfterAlt"),
      },
    },
  };
}

/**
 * Pure Server Component entry for Section 06 ("Proof of Load": 3D Lidar
 * Reconstruction: Particle to Reality). Owns `<section id="proof-of-load">`,
 * locked monumental desktop viewport height (`0px` CLS, zero scroll-jacking),
 * localized AZ/EN copy extraction, and the full-document `/programs` CTA.
 */
export function ProofOfLoadSection({
  locale,
  t,
  visuals,
  defaultProfileId,
  defaultProgress,
}: ProofOfLoadSectionProps) {
  const labels = buildProofLidarLabels(t, visuals);

  const primaryCta = (
    <a
      href={`/${locale}/programs`}
      data-full-document-link="true"
      data-slot="proof-of-load-cta"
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
      id="proof-of-load"
      aria-labelledby="proof-of-load-heading"
      data-slot="proof-of-load"
      className="relative w-full scroll-mt-20 overflow-hidden bg-background lg:h-[clamp(700px,100svh,900px)]"
    >
      <ProofLidarClient
        labels={labels}
        primaryCta={primaryCta}
        {...(defaultProfileId ? { defaultProfileId } : {})}
        {...(defaultProgress !== undefined ? { defaultProgress } : {})}
      />
    </section>
  );
}
