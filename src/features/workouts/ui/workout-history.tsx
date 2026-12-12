"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import { Ban, CheckCircle2, Play } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { Button, buttonVariants } from "@/components/ui/button";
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

function WorkoutStateBadge({
  state,
  label,
}: {
  state: WorkoutHistoryItem["state"];
  label: string;
}) {
  const Icon =
    state === "COMPLETED" ? CheckCircle2 : state === "CANCELLED" ? Ban : Play;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold">
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{label}</span>
    </span>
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
      <section className="space-y-4 py-6" aria-busy="true">
        <p role="status" className="text-muted-foreground">
          {t("history.revalidating")}
        </p>
        {state.error && (
          <div className="space-y-3">
            <p role="alert">{t(`errors.${state.error}`)}</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 cursor-pointer"
              onClick={() => perform(controller.revalidate)}
            >
              {t("history.retryCheck")}
            </Button>
          </div>
        )}
      </section>
    );
  }

  const busy =
    pending || state.phase === "loading" || state.phase === "revalidating";
  const hasPrevious = state.pageIndex > 0;
  const hasNext = state.nextCursor !== null;

  return (
    <div className="space-y-8" aria-busy={busy}>
      <header className="space-y-2 border-b pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold sm:text-3xl">
            {t("history.title")}
          </h1>
          <a
            href={`/${locale}/my-programs`}
            className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
          >
            {t("detail.backToPrograms")}
          </a>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t("history.subtitle")}
        </p>
      </header>

      {state.activeWorkout && (
        <section
          aria-labelledby="active-workout-banner-title"
          className="space-y-3 rounded-md border border-border-strong bg-surface p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  id="active-workout-banner-title"
                  className="text-lg font-semibold"
                >
                  {t("history.activeHeading")}
                </h2>
                <WorkoutStateBadge
                  state="IN_PROGRESS"
                  label={t("states.IN_PROGRESS")}
                />
              </div>
              <p className="font-medium">
                {state.activeWorkout.programTitle} ·{" "}
                {localizedDayName(state.activeWorkout, locale)}
              </p>
              <p className="text-sm text-muted-foreground">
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
              className={buttonVariants({
                className: "min-h-11 cursor-pointer",
              })}
            >
              {t("history.resumeAction")}
            </a>
          </div>
        </section>
      )}

      {state.error && (
        <div role="alert" className="space-y-3 rounded-md border p-4">
          <p className="text-sm font-medium">{t(`errors.${state.error}`)}</p>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 cursor-pointer"
            disabled={busy}
            onClick={() => perform(controller.reload)}
          >
            {t("history.retryLoad")}
          </Button>
        </div>
      )}

      {state.items.length === 0 ? (
        <section className="space-y-4 rounded-md border bg-surface p-6">
          <p className="font-medium">{t("history.emptyTitle")}</p>
          <p className="text-sm text-muted-foreground">
            {t("history.emptyDescription")}
          </p>
          <div>
            <a
              href={`/${locale}/my-programs`}
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11 cursor-pointer",
              })}
            >
              {t("history.emptyAction")}
            </a>
          </div>
        </section>
      ) : (
        <section aria-label={t("history.listLabel")} className="space-y-4">
          <ol className="space-y-4">
            {state.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-md border bg-surface p-4 sm:p-5"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base font-semibold break-words sm:text-lg">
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
                  <p className="text-xs text-muted-foreground">
                    <span>
                      {t("history.startedPrefix")}{" "}
                      <WorkoutTimestamp iso={item.startedAt} locale={locale} />
                    </span>
                    {item.endedAt && (
                      <>
                        {" · "}
                        <span>
                          {t("history.endedPrefix")}{" "}
                          <WorkoutTimestamp
                            iso={item.endedAt}
                            locale={locale}
                          />
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("history.setsSummary", {
                      completed: item.completedSetsCount,
                      skipped: item.skippedSetsCount,
                      total: item.totalSetsCount,
                    })}
                  </p>
                </div>
                <a
                  href={`/${locale}/my-workouts/${encodeURIComponent(item.id)}`}
                  className={buttonVariants({
                    variant:
                      item.state === "IN_PROGRESS" ? "default" : "outline",
                    className: "min-h-11 cursor-pointer",
                  })}
                >
                  {item.state === "IN_PROGRESS"
                    ? t("history.resumeAction")
                    : t("history.openAction")}
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}

      {(hasPrevious || hasNext) && (
        <nav
          aria-label={t("history.pagination")}
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
        >
          <Button
            type="button"
            variant="outline"
            className="min-h-11 cursor-pointer"
            disabled={busy || !hasPrevious}
            onClick={() => perform(controller.previousPage)}
          >
            {t("history.previousPage")}
          </Button>
          <span role="status" className="text-sm text-muted-foreground">
            {t("history.pageLabel", { page: state.pageIndex + 1 })}
          </span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 cursor-pointer"
            disabled={busy || !hasNext}
            onClick={() => perform(controller.nextPage)}
          >
            {t("history.nextPage")}
          </Button>
        </nav>
      )}
    </div>
  );
}
