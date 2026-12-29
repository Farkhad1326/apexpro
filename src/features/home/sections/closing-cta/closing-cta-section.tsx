import type { getTranslations } from "next-intl/server";
import {
  TensionHorizonClient,
  type ClosingCtaLabels,
} from "@/features/home/sections/closing-cta/tension-horizon-client";
import type { Locale } from "@/i18n/locales";

export type ClosingCtaTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.closing">>
>;

export type ClosingCtaSectionProps = Readonly<{
  locale: Locale;
  t: ClosingCtaTranslator;
}>;

function buildClosingCtaLabels(t: ClosingCtaTranslator): ClosingCtaLabels {
  return {
    chapterIndex: t("chapterIndex"),
    heading: t("heading"),
    specLeft: t("specLeft"),
    kgUnit: t("kgUnit"),
    lockoutLabel: t("lockoutLabel"),
    primaryCta: t("primaryCta"),
    factBase: t("factBase"),
    factNoCard: t("factNoCard"),
    factCancel: t("factCancel"),
    secondaryCta: t("secondaryCta"),
    barbellAriaLabel: t("barbellAriaLabel"),
  };
}

/**
 * Pure Server Component entry for Section 09 ("Closing CTA": The Tension Horizon).
 * Owns `<section id="start">`, loads localized AZ/EN copy, and binds the two
 * verified full-document routes (`/{locale}/sign-up` and `/{locale}/exercises`).
 */
export function ClosingCtaSection({ locale, t }: ClosingCtaSectionProps) {
  const labels = buildClosingCtaLabels(t);

  return (
    <section
      id="start"
      aria-labelledby="closing-cta-heading"
      data-slot="closing-cta"
      className="relative w-full scroll-mt-20 overflow-x-clip border-t border-foreground/10 bg-background"
    >
      <TensionHorizonClient
        labels={labels}
        primaryHref={`/${locale}/sign-up`}
        secondaryHref={`/${locale}/exercises`}
      />
    </section>
  );
}
