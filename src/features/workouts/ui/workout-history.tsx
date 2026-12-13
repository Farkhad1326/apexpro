"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Play,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import type {
  WorkoutHistoryItem,
  WorkoutHistoryPage,
} from "@/features/workouts/domain/contracts";
import { getWorkoutHistory } from "@/features/workouts/server/actions";
import { createWorkoutHistoryController } from "@/features/workouts/ui/history-controller";
import {
  localizedDayName,
  privateBoundaryAuthKey,
  privateBoundaryCanReveal,
  privateBoundaryLivenessKey,
  subscribePrivateLiveness,
} from "@/features/workouts/ui/workout-presentation";
import { WorkoutTimestamp } from "@/features/workouts/ui/workout-timestamp";

type HistoryStatusFilter = "ALL" | WorkoutHistoryItem["state"];

function WorkoutStateBadge({
  state,
  label,
}: {
  state: WorkoutHistoryItem["state"];
  label: string;
}) {
  const Icon =
    state === "COMPLETED" ? CheckCircle2 : state === "CANCELLED" ? Ban : Play;
  const variant =
    state === "COMPLETED"
      ? "success"
      : state === "CANCELLED"
        ? "destructive"
        : "brand";
  return (
    <Badge variant={variant}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{label}</span>
    </Badge>
  );
}

export function WorkoutHistory({
  locale,
  context,
  initialPage,
}: {
  locale: Locale;
  context: string;
  initialPage: WorkoutHistoryPage;
}) {
  const t = useTranslations("Workouts");
  const [pending, startTransition] = useTransition();
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>("ALL");
  const [controller] = useState(() =>
    createWorkoutHistoryController({
      context,
      initialPage,
      loadPage: getWorkoutHistory,
      livenessKey: privateBoundaryLivenessKey,
      authKey: privateBoundaryAuthKey,
      canReveal: privateBoundaryCanReveal,
    }),
  );

  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );

  useEffect(() => {
    return subscribePrivateLiveness(() => {
      void controller.revalidate();
    });
  }, [controller]);

  const perform = (work: () => Promise<void>) =>
    startTransition(async () => {
      await work();
    });

  if (state.concealed) {
    return (
      <Card className="mx-auto max-w-2xl" aria-busy="true">
        <CardContent className="space-y-4 p-6">
          <p role="status" className="text-sm text-muted-foreground">
            {t("history.revalidating")}
          </p>
          {state.error && (
            <Alert variant="destructive" role="alert">
              <AlertDescription className="space-y-3">
                <p>{t(`errors.${state.error}`)}</p>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => perform(controller.revalidate)}
                >
                  {t("history.retryCheck")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    );
  }

  const busy =
    pending || state.phase === "loading" || state.phase === "revalidating";
  const hasPrevious = state.pageIndex > 0;
  const hasNext = state.nextCursor !== null;

  const completedCount = state.items.filter(
    (item) => item.state === "COMPLETED",
  ).length;
  const cancelledCount = state.items.filter(
    (item) => item.state === "CANCELLED",
  ).length;
  const inProgressCount = state.items.filter(
    (item) => item.state === "IN_PROGRESS",
  ).length;

  const filterOptions: ReadonlyArray<{
    value: HistoryStatusFilter;
    label: string;
    count: number;
  }> = [
    { value: "ALL", label: t("history.filterAll"), count: state.items.length },
    {
      value: "COMPLETED",
      label: t("states.COMPLETED"),
      count: completedCount,
    },
    {
      value: "CANCELLED",
      label: t("states.CANCELLED"),
      count: cancelledCount,
    },
    ...(inProgressCount > 0
      ? [
          {
            value: "IN_PROGRESS" as const,
            label: t("states.IN_PROGRESS"),
            count: inProgressCount,
          },
        ]
      : []),
  ];

  const activeFilter: HistoryStatusFilter =
    statusFilter === "IN_PROGRESS" && inProgressCount === 0
      ? "ALL"
      : statusFilter;

  const visibleItems =
    activeFilter === "ALL"
      ? state.items
      : state.items.filter((item) => item.state === activeFilter);

  return (
    <div data-slot="workout-history" className="space-y-7" aria-busy={busy}>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {t("history.eyebrow")}
          </p>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
            {t("history.title")}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {t("history.subtitle")}
          </p>
        </div>
        <a
          href={`/${locale}/my-programs`}
          data-full-document-link="true"
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11",
          })}
        >
          {t("detail.backToPrograms")}
        </a>
      </header>

      {/* Prominent Kinetic Lime Active Session Resume Banner */}
      {state.activeWorkout && (
        <section
          data-slot="active-workout-banner"
          aria-labelledby="active-workout-banner-title"
          className="rounded-xl border border-primary/60 border-l-4 border-l-primary bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  id="active-workout-banner-title"
                  className="font-display text-lg font-semibold tracking-[-0.015em] text-foreground"
                >
                  {t("history.activeHeading")}
                </h2>
                <Badge variant="brand">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-primary"
                  />
                  <span>{t("states.IN_PROGRESS")}</span>
                </Badge>
              </div>
              <p className="font-medium text-foreground">
                {state.activeWorkout.programTitle} ·{" "}
                <span className="text-muted-foreground">
                  {localizedDayName(state.activeWorkout, locale)}
                </span>
              </p>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {t("history.startedPrefix")}{" "}
                <WorkoutTimestamp
                  iso={state.activeWorkout.startedAt}
                  locale={locale}
                />{" "}
                ·{" "}
                {t("history.setsSummary", {
                  completed: state.activeWorkout.completedSetsCount,
                  skipped: state.activeWorkout.skippedSetsCount,
                  total: state.activeWorkout.totalSetsCount,
                })}
              </p>
            </div>
            <a
              href={`/${locale}/my-workouts/${encodeURIComponent(state.activeWorkout.id)}`}
              data-full-document-link="true"
              className={buttonVariants({
                variant: "primary",
                size: "lg",
                className: "min-h-12 w-full sm:w-auto",
              })}
            >
              <Play className="size-4" aria-hidden="true" />
              <span>{t("history.resumeAction")}</span>
            </a>
          </div>
        </section>
      )}

      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="space-y-3">
            <p className="font-medium">{t(`errors.${state.error}`)}</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => perform(controller.reload)}
            >
              {t("history.retryLoad")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* In-Memory Status Filter Strip */}
      {state.items.length > 0 && (
        <div
          role="group"
          aria-label={t("history.filterLabel")}
          className="flex flex-wrap items-center gap-2"
        >
          {filterOptions.map((option) => {
            const selected = activeFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setStatusFilter(option.value)}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  selected
                    ? "border-primary bg-surface-raised text-foreground"
                    : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                <span>{option.label}</span>
                <span
                  className={cn(
                    "rounded-full border px-1.5 py-0.5 font-mono text-[0.6875rem] tabular-nums",
                    selected
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground",
                  )}
                >
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {state.items.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="size-5" />}
          title={t("history.emptyTitle")}
          description={t("history.emptyDescription")}
          action={
            <a
              href={`/${locale}/my-programs`}
              data-full-document-link="true"
              className={buttonVariants({
                variant: "primary",
                className: "min-h-11",
              })}
            >
              {t("history.emptyAction")}
            </a>
          }
        />
      ) : visibleItems.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="size-5" />}
          title={t("history.filterEmptyTitle")}
          description={t("history.filterEmptyDescription")}
          action={
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setStatusFilter("ALL")}
            >
              {t("history.resetFilter")}
            </Button>
          }
        />
      ) : (
        <section aria-label={t("history.listLabel")} className="space-y-4">
          <ol className="space-y-3.5">
            {visibleItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5 transition-colors duration-(--motion-fast) hover:border-border-strong"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-foreground break-words sm:text-lg">
                      {item.programTitle}
                    </h2>
                    <WorkoutStateBadge
                      state={item.state}
                      label={t(`states.${item.state}`)}
                    />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {localizedDayName(item, locale)}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground tabular-nums">
                    <span>
                      {t("history.startedPrefix")}{" "}
                      <WorkoutTimestamp iso={item.startedAt} locale={locale} />
                    </span>
                    {item.endedAt && (
                      <span>
                        {t("history.endedPrefix")}{" "}
                        <WorkoutTimestamp iso={item.endedAt} locale={locale} />
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-foreground/90 tabular-nums">
                    {t("history.setsSummary", {
                      completed: item.completedSetsCount,
                      skipped: item.skippedSetsCount,
                      total: item.totalSetsCount,
                    })}
                  </p>
                </div>
                <a
                  href={`/${locale}/my-workouts/${encodeURIComponent(item.id)}`}
                  data-full-document-link="true"
                  className={buttonVariants({
                    variant:
                      item.state === "IN_PROGRESS" ? "primary" : "outline",
                    className: "min-h-11",
                  })}
                >
                  <span>
                    {item.state === "IN_PROGRESS"
                      ? t("history.resumeAction")
                      : t("history.openAction")}
                  </span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}

      {(hasPrevious || hasNext) && (
        <nav
          aria-label={t("history.pagination")}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"
        >
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={busy || !hasPrevious}
            onClick={() => perform(controller.previousPage)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span>{t("history.previousPage")}</span>
          </Button>
          <span
            role="status"
            className="font-mono text-xs font-medium text-muted-foreground tabular-nums"
          >
            {t("history.pageLabel", { page: state.pageIndex + 1 })}
          </span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={busy || !hasNext}
            onClick={() => perform(controller.nextPage)}
          >
            <span>{t("history.nextPage")}</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </nav>
      )}
    </div>
  );
}
