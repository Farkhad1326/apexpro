import { ArrowRight } from "lucide-react";
import type { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { PrivateLink } from "@/components/private-link";
import type {
  EcosystemModuleId,
  EcosystemStageLabels,
} from "@/features/home/sections/ecosystem/ecosystem-data";
import { EcosystemStageClient } from "@/features/home/sections/ecosystem/ecosystem-stage-client";
import type { Locale } from "@/i18n/locales";

export type EcosystemTranslator = Awaited<
  ReturnType<typeof getTranslations<"Home.ecosystemMap">>
>;

export type EcosystemVisualsTranslator = Awaited<
  ReturnType<typeof getTranslations<"Visuals">>
>;

export type EcosystemMapSectionProps = Readonly<{
  locale: Locale;
  t: EcosystemTranslator;
  visuals: EcosystemVisualsTranslator;
  defaultModuleId?: EcosystemModuleId;
}>;

const PRIMARY_PILL_CTA_CLASS =
  "group inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-brand px-6 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none";

function buildEcosystemLabels(
  t: EcosystemTranslator,
  visuals: EcosystemVisualsTranslator,
): EcosystemStageLabels {
  return {
    headingLine1: t("headingLine1"),
    headingLine2: t("headingLine2"),
    tablistLabel: t("tablistLabel"),
    canvasAriaLabel: t("canvasAriaLabel"),
    scrollCue: t("scrollCue"),
    swipeHint: t("swipeHint"),
    statusLabels: {
      live: t("statusLabels.live"),
      roadmap: t("statusLabels.roadmap"),
    },
    roadmapPill: t("actions.roadmapPill"),
    jumpNextLive: t("actions.jumpNextLive"),
    artifactAlts: {
      programs: visuals("ecosystemProgramsAlt"),
      builder: visuals("ecosystemBuilderAlt"),
      exercises: visuals("ecosystemAtlasAlt"),
      nutrition: visuals("ecosystemNutritionAlt"),
      cabinet: visuals("ecosystemCabinetAlt"),
      store: visuals("ecosystemStoreAlt"),
    },
    modules: {
      programs: {
        title: t("modules.programs.title"),
        subtitle: t("modules.programs.subtitle"),
        specLine: t("modules.programs.specLine"),
        calloutTitle: t("modules.programs.calloutTitle"),
        calloutMeta: t("modules.programs.calloutMeta"),
      },
      builder: {
        title: t("modules.builder.title"),
        subtitle: t("modules.builder.subtitle"),
        specLine: t("modules.builder.specLine"),
        calloutTitle: t("modules.builder.calloutTitle"),
        calloutMeta: t("modules.builder.calloutMeta"),
      },
      exercises: {
        title: t("modules.exercises.title"),
        subtitle: t("modules.exercises.subtitle"),
        specLine: t("modules.exercises.specLine"),
        calloutTitle: t("modules.exercises.calloutTitle"),
        calloutMeta: t("modules.exercises.calloutMeta"),
      },
      nutrition: {
        title: t("modules.nutrition.title"),
        subtitle: t("modules.nutrition.subtitle"),
        specLine: t("modules.nutrition.specLine"),
        calloutTitle: t("modules.nutrition.calloutTitle"),
        calloutMeta: t("modules.nutrition.calloutMeta"),
      },
      cabinet: {
        title: t("modules.cabinet.title"),
        subtitle: t("modules.cabinet.subtitle"),
        specLine: t("modules.cabinet.specLine"),
        calloutTitle: t("modules.cabinet.calloutTitle"),
        calloutMeta: t("modules.cabinet.calloutMeta"),
      },
      store: {
        title: t("modules.store.title"),
        subtitle: t("modules.store.subtitle"),
        specLine: t("modules.store.specLine"),
        calloutTitle: t("modules.store.calloutTitle"),
        calloutMeta: t("modules.store.calloutMeta"),
      },
    },
  };
}

function ActionArrow() {
  return (
    <ArrowRight
      aria-hidden="true"
      className="size-4 transition-transform duration-(--motion-standard) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 motion-reduce:transform-none"
      strokeWidth={2.2}
    />
  );
}

export function EcosystemMapSection({
  locale,
  t,
  visuals,
  defaultModuleId = "programs",
}: EcosystemMapSectionProps) {
  const labels = buildEcosystemLabels(t, visuals);

  const actionSlots: Readonly<Partial<Record<EcosystemModuleId, ReactNode>>> = {
    programs: (
      <a
        href={`/${locale}/programs`}
        data-full-document-link="true"
        data-slot="ecosystem-action-programs"
        className={PRIMARY_PILL_CTA_CLASS}
      >
        <span>{t("actions.openPrograms")}</span>
        <ActionArrow />
      </a>
    ),
    builder: (
      <PrivateLink
        href="/my-programs"
        locale={locale}
        data-slot="ecosystem-action-builder"
        className={PRIMARY_PILL_CTA_CLASS}
      >
        <span>{t("actions.openBuilder")}</span>
        <ActionArrow />
      </PrivateLink>
    ),
    exercises: (
      <a
        href={`/${locale}/exercises`}
        data-full-document-link="true"
        data-slot="ecosystem-action-exercises"
        className={PRIMARY_PILL_CTA_CLASS}
      >
        <span>{t("actions.openExercises")}</span>
        <ActionArrow />
      </a>
    ),
    cabinet: (
      <PrivateLink
        href="/profile"
        locale={locale}
        data-slot="ecosystem-action-cabinet"
        className={PRIMARY_PILL_CTA_CLASS}
      >
        <span>{t("actions.openCabinet")}</span>
        <ActionArrow />
      </PrivateLink>
    ),
  };

  return (
    <section
      id="ecosystem"
      aria-labelledby="ecosystem-heading"
      data-slot="ecosystem"
      className="relative w-full scroll-mt-20 border-t border-border bg-background"
    >
      <EcosystemStageClient
        labels={labels}
        actionSlots={actionSlots}
        defaultModuleId={defaultModuleId}
      />
    </section>
  );
}
