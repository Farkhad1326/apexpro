import { ArrowRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import type {
  BillingCadence,
  PricingTierId,
} from "@/features/home/sections/pricing/pricing-data";
import {
  PricingStageClient,
  type PricingStageLabels,
} from "@/features/home/sections/pricing/pricing-stage-client";
import type { Locale } from "@/i18n/locales";

export type PricingTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.pricing">>
>;

export type PricingSectionProps = Readonly<{
  locale: Locale;
  t: PricingTranslator;
  defaultTierId?: PricingTierId;
  defaultCadence?: BillingCadence;
}>;

const PRIMARY_PILL_CTA_CLASS =
  "group inline-flex min-h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-3 rounded-full bg-brand py-1.5 pr-1.5 pl-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none sm:w-auto";

function buildPricingLabels(t: PricingTranslator): PricingStageLabels {
  return {
    chapterIndex: t("chapterIndex"),
    heading: t("heading"),
    billingGroupLabel: t("billingGroupLabel"),
    billing: {
      monthly: t("billing.monthly"),
      annual: t("billing.annual"),
      annualBadge: t("billing.annualBadge"),
    },
    tiersTablistLabel: t("tiersTablistLabel"),
    modulesGroupLabel: t("modulesGroupLabel"),
    canvasAriaLabel: t("canvasAriaLabel"),
    perMonthSuffix: t("perMonthSuffix"),
    perYearSuffix: t("perYearSuffix"),
    microNote: t("microNote"),
    depthLabels: {
      w04: t("depthLabels.w04"),
      w16: t("depthLabels.w16"),
      w52: t("depthLabels.w52"),
    },
    statusBadges: {
      active: t("statusBadges.active"),
      baseline: t("statusBadges.baseline"),
      unlocksInAthlete: t("statusBadges.unlocksInAthlete"),
      nextPhaseCoach: t("statusBadges.nextPhaseCoach"),
      pinnedHint: t("statusBadges.pinnedHint"),
    },
    tiers: {
      base: {
        title: t("tiers.base.title"),
        tag: t("tiers.base.tag"),
        priceLabel: t("tiers.base.priceLabel"),
        cta: t("tiers.base.cta"),
      },
      athlete: {
        title: t("tiers.athlete.title"),
        tag: t("tiers.athlete.tag"),
        priceLabel: t("tiers.athlete.priceLabel"),
        cta: t("tiers.athlete.cta"),
      },
      coach: {
        title: t("tiers.coach.title"),
        tag: t("tiers.coach.tag"),
        priceLabel: t("tiers.coach.priceLabel"),
        cta: t("tiers.coach.cta"),
      },
    },
    modules: {
      atlas: {
        shortLabel: t("modules.atlas.shortLabel"),
        fullName: t("modules.atlas.fullName"),
        spec: t("modules.atlas.spec"),
      },
      builder: {
        shortLabel: t("modules.builder.shortLabel"),
        fullName: t("modules.builder.fullName"),
        spec: t("modules.builder.spec"),
      },
      nutrition: {
        shortLabel: t("modules.nutrition.shortLabel"),
        fullName: t("modules.nutrition.fullName"),
        spec: t("modules.nutrition.spec"),
      },
      vault: {
        shortLabel: t("modules.vault.shortLabel"),
        fullName: t("modules.vault.fullName"),
        spec: t("modules.vault.spec"),
      },
      coachSync: {
        shortLabel: t("modules.coachSync.shortLabel"),
        fullName: t("modules.coachSync.fullName"),
        spec: t("modules.coachSync.spec"),
      },
    },
  };
}

function renderPublicTierCta(
  tierId: PricingTierId,
  locale: Locale,
  label: string,
) {
  return (
    <a
      href={`/${locale}/programs`}
      data-full-document-link="true"
      data-slot="pricing-primary-cta"
      data-cta-tier={tierId}
      className={PRIMARY_PILL_CTA_CLASS}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className="inline-flex size-9 items-center justify-center rounded-full bg-primary-foreground/12 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
      >
        <ArrowRight className="size-4" strokeWidth={2.2} />
      </span>
    </a>
  );
}

/**
 * Pure Server Component entry for Section 07 ("System Access / Pricing":
 * 3D System Capacity & Module Morph Field). Owns `<section id="pricing">`,
 * locked desktop vertical proportion, localized AZ/EN copy extraction, and
 * valid public full-document `<a href="/{locale}/programs">` CTAs.
 */
export function PricingSection({
  locale,
  t,
  defaultTierId,
  defaultCadence,
}: PricingSectionProps) {
  const labels = buildPricingLabels(t);

  const ctaSlots = {
    base: renderPublicTierCta("base", locale, labels.tiers.base.cta),
    athlete: renderPublicTierCta("athlete", locale, labels.tiers.athlete.cta),
    coach: renderPublicTierCta("coach", locale, labels.tiers.coach.cta),
  } as const;

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      data-slot="pricing"
      className="relative w-full scroll-mt-20 overflow-hidden border-t border-foreground/10 bg-background lg:min-h-[clamp(760px,100svh,940px)]"
    >
      <PricingStageClient
        labels={labels}
        ctaSlots={ctaSlots}
        {...(defaultTierId ? { defaultTierId } : {})}
        {...(defaultCadence ? { defaultCadence } : {})}
      />
    </section>
  );
}
