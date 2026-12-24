import { ArrowUpRight } from "lucide-react";
import { PrivateLink } from "@/components/private-link";
import {
  HeroApertureStage,
  type HeroApertureLabels,
} from "@/features/home/ui/hero-aperture-stage";
import { MagneticButton } from "@/features/home/ui/magnetic-button";
import type { Locale } from "@/i18n/locales";

export type HeroSectionProps = Readonly<{
  locale: Locale;
  labels: HeroApertureLabels &
    Readonly<{
      startTraining: string;
    }>;
}>;

/**
 * Server Component shell for the "Kinetic Aperture" Hero Section.
 * Keeps PrivateLink strictly on the Server Component boundary while passing the
 * single high-contrast Kinetic Lime ignition CTA into the interactive optical stage.
 */
export function HeroSection({ locale, labels }: HeroSectionProps) {
  const { startTraining, ...stageLabels } = labels;

  return (
    <HeroApertureStage locale={locale} labels={stageLabels}>
      <MagneticButton className="w-full sm:w-auto">
        <PrivateLink
          href="/sign-in"
          locale={locale}
          className="group inline-flex min-h-12 w-full cursor-pointer items-center justify-between gap-3.5 rounded-full bg-primary py-1.5 pr-1.5 pl-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-primary/90 active:scale-[0.98] sm:w-auto sm:justify-center"
        >
          <span>{startTraining}</span>
          <span
            aria-hidden="true"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-foreground/12 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
          >
            <ArrowUpRight className="size-4" strokeWidth={2} />
          </span>
        </PrivateLink>
      </MagneticButton>
    </HeroApertureStage>
  );
}
