"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import { Check, Circle, SkipForward } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { Button } from "@/components/ui/button";
import type { WorkoutView } from "@/features/workouts/domain/contracts";
import type { ExerciseSet } from "@/features/workouts/domain/observations";
import {
  deletePersonalWorkout,
  getWorkoutView,
  issueWorkoutDeleteTicket,
} from "@/features/workouts/server/actions";
import { AlertDialogPanel } from "@/features/workouts/ui/lifecycle-dialog";
import {
  canDeleteWorkout,
  createWorkoutTerminalController,
} from "@/features/workouts/ui/terminal-controller";
import {
  formatRecordedSetMetrics,
  localizedDayName,
  localizedExerciseName,
  privateBoundaryAuthKey,
  privateBoundaryCanReveal,
  privateBoundaryLivenessKey,
  subscribePrivateLiveness,
  workoutProgress,
} from "@/features/workouts/ui/workout-presentation";
import { WorkoutTimestamp } from "@/features/workouts/ui/workout-timestamp";

function StatusBadge({
  status,
  label,
}: {
  status: ExerciseSet["status"];
  label: string;
}) {
  const Icon =
    status === "COMPLETED"
      ? Check
      : status === "SKIPPED"
        ? SkipForward
        : Circle;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium">
      <Icon aria-hidden="true" className="size-3.5" />
      <span>{label}</span>
    </span>
  );
}

export function WorkoutTerminalView({
  locale,
  context,
  initialWorkout,
}: {
  locale: Locale;
  context: string;
  initialWorkout: WorkoutView;
}) {
  const t = useTranslations("Workouts");
  const [pending, startTransition] = useTransition();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmInFlightRef = useRef(false);

  const [controller] = useState(() =>
    createWorkoutTerminalController({
      context,
      initialWorkout,
      issueDelete: issueWorkoutDeleteTicket,
      deleteWorkout: deletePersonalWorkout,
      loadView: getWorkoutView,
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

  const livenessActive =
    state.phase !== "deleted" && state.phase !== "unavailable";

  useEffect(() => {
    if (!livenessActive) return;
    return subscribePrivateLiveness(() => {
      void controller.revalidate();
    });
  }, [controller, livenessActive]);

  const perform = (work: () => Promise<void>) =>
    startTransition(async () => {
      await work();
    });

  if (state.concealed) {
    return (
      <section className="space-y-4 py-6" aria-busy="true">
        <p role="status" className="text-muted-foreground">
          {t("editor.revalidating")}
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
              {t("editor.retryCheck")}
            </Button>
          </div>
        )}
      </section>
    );
  }

  if (state.phase === "deleted") {
    return (
      <section
        aria-labelledby="workout-deleted-title"
        className="space-y-4 py-6"
      >
        <h1
          id="workout-deleted-title"
          className="text-2xl font-bold sm:text-3xl"
        >
          {t("detail.deletedTitle")}
        </h1>
        <p role="status" className="text-muted-foreground">
          {t("detail.deletedNotice")}
        </p>
        <div className="flex flex-wrap gap-4 pt-2">
          <a
            href={`/${locale}/my-workouts`}
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            {t("detail.backToHistory")}
          </a>
          <a
            href={`/${locale}/my-programs`}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {t("detail.backToPrograms")}
          </a>
        </div>
      </section>
    );
  }

  if (state.phase === "unavailable" || !state.workout) {
    return (
      <section className="space-y-4 py-6">
        <p role="alert" className="font-medium">
          {t("detail.unavailable")}
        </p>
        <div className="flex flex-wrap gap-4">
          <a
            href={`/${locale}/my-workouts`}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {t("detail.backToHistory")}
          </a>
          <a
            href={`/${locale}/my-programs`}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {t("detail.backToPrograms")}
          </a>
        </div>
      </section>
    );
  }

  const workout = state.workout;
  const progress = workoutProgress(workout);
  const deletable = canDeleteWorkout(workout);
  const busy =
    pending || state.phase === "deleting" || state.phase === "revalidating";
  const retryActive = Boolean(state.pendingDeleteRetry);

  const formatRecorded = (
    set: ExerciseSet,
    tracking: WorkoutView["exercises"][number]["tracking"],
  ): string => {
    const parts = formatRecordedSetMetrics(set, tracking, {
      unit: (unit) => t(`units.${unit}`),
      reps: (count) => t("prescription.repsExact", { count }),
      distanceMeters: (meters) => t("prescription.distanceMeters", { meters }),
      durationSeconds: (seconds) =>
        t("prescription.durationSeconds", { seconds }),
    });
    return parts.join(" · ") || t("detail.noRecordedValues");
  };

  const closeDeleteDialog = () => {
    if (busy || confirmInFlightRef.current) return;
    setDeleteDialogOpen(false);
  };

  return (
    <section
      aria-labelledby="workout-terminal-title"
      aria-busy={busy}
      className="space-y-6"
    >
      <header className="space-y-2 border-b pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              id="workout-terminal-title"
              className="text-2xl font-bold sm:text-3xl"
            >
              {workout.title}
            </h1>
            <span className="rounded-md border px-2.5 py-1 text-xs font-semibold">
              {t(`states.${workout.state}`)}
            </span>
          </div>
          {deletable && (
            <Button
              ref={deleteTriggerRef}
              type="button"
              variant="destructive"
              className="min-h-11 cursor-pointer"
              disabled={busy || retryActive || state.mustReconcile}
              onClick={() => setDeleteDialogOpen(true)}
            >
              {state.phase === "deleting"
                ? t("detail.deleting")
                : t("detail.deleteAction")}
            </Button>
          )}
        </div>
        <p className="text-base font-medium text-muted-foreground">
          {localizedDayName(workout, locale)}
        </p>
        <p role="status" className="text-sm text-muted-foreground">
          {t("detail.readOnlyNotice")}{" "}
          {t("editor.savedProgress", {
            done: progress.done,
            total: progress.total,
          })}
        </p>
        {workout.skippedSetsAcknowledged && (
          <p className="text-sm text-muted-foreground">
            {t("detail.skippedAcknowledged")}
          </p>
        )}
        <dl className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
          <div>
            <dt className="inline font-medium">{t("detail.startedLabel")}: </dt>
            <dd className="inline">
              <WorkoutTimestamp iso={workout.startedAt} locale={locale} />
            </dd>
          </div>
          {workout.endedAt && (
            <div>
              <dt className="inline font-medium">{t("detail.endedLabel")}: </dt>
              <dd className="inline">
                <WorkoutTimestamp iso={workout.endedAt} locale={locale} />
              </dd>
            </div>
          )}
        </dl>
      </header>

      {retryActive && (
        <div
          role="alert"
          className="space-y-3 rounded-md border border-border-strong bg-surface p-4"
        >
          <p className="font-medium">{t("detail.uncertainDeleteNotice")}</p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="destructive"
              className="min-h-11 cursor-pointer"
              disabled={busy}
              onClick={() => perform(controller.retryPendingDelete)}
            >
              {t("detail.retryExactDelete")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 cursor-pointer"
              disabled={busy}
              onClick={() => perform(controller.reload)}
            >
              {t("editor.checkLatestStatus")}
            </Button>
          </div>
        </div>
      )}

      {state.error && !retryActive && (
        <div role="alert" className="space-y-3 rounded-md border p-4">
          <p className="text-sm font-medium">{t(`errors.${state.error}`)}</p>
          {state.mustReconcile && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 cursor-pointer"
              disabled={busy}
              onClick={() => perform(controller.reload)}
            >
              {t("editor.checkLatestStatus")}
            </Button>
          )}
        </div>
      )}

      <ol className="space-y-5">
        {workout.exercises.map((exercise, index) => (
          <li
            key={exercise.plannedEntryId}
            className="rounded-md border bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {index + 1}. {localizedExerciseName(exercise, locale)}
              </h2>
              <span className="text-xs text-muted-foreground">
                {t(`trackingModes.${exercise.tracking}`)}
              </span>
            </div>
            <ul className="mt-4 divide-y">
              {exercise.sets.map((set) => (
                <li
                  key={set.setOrdinal}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-medium">
                      {t("detail.setRow", { ordinal: set.setOrdinal })}
                    </span>
                    <StatusBadge
                      status={set.status}
                      label={t(`setStatuses.${set.status}`)}
                    />
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {formatRecorded(set, exercise.tracking)}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-4">
        <a
          href={`/${locale}/my-workouts`}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("detail.backToHistory")}
        </a>
        <a
          href={`/${locale}/my-programs`}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("detail.backToPrograms")}
        </a>
      </div>

      {deletable && (
        <AlertDialogPanel
          open={deleteDialogOpen}
          titleId="workout-delete-dialog-title"
          descriptionId="workout-delete-dialog-desc"
          title={t("detail.deleteDialogTitle")}
          busy={busy}
          triggerRef={deleteTriggerRef}
          onClose={closeDeleteDialog}
        >
          <p className="text-muted-foreground">
            {t("detail.deleteDialogDescription")}
          </p>
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 cursor-pointer"
              disabled={busy}
              onClick={closeDeleteDialog}
            >
              {t("detail.deleteCancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11 cursor-pointer"
              disabled={busy}
              onClick={() => {
                if (busy || confirmInFlightRef.current) return;
                confirmInFlightRef.current = true;
                perform(async () => {
                  try {
                    await controller.deleteSession();
                    setDeleteDialogOpen(false);
                  } finally {
                    confirmInFlightRef.current = false;
                  }
                });
              }}
            >
              {busy ? t("detail.deleting") : t("detail.deleteConfirm")}
            </Button>
          </div>
        </AlertDialogPanel>
      )}
    </section>
  );
}
