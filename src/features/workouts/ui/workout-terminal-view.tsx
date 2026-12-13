"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Circle,
  SkipForward,
  Trash2,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
  computeWorkoutVolume,
  formatRecordedSetMetrics,
  formatVolumeValue,
  localizedDayName,
  localizedExerciseName,
  privateBoundaryAuthKey,
  privateBoundaryCanReveal,
  privateBoundaryLivenessKey,
  subscribePrivateLiveness,
  workoutCompletionReadiness,
  workoutProgress,
} from "@/features/workouts/ui/workout-presentation";
import { WorkoutTimestamp } from "@/features/workouts/ui/workout-timestamp";

function SetStatusBadge({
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
  const variant =
    status === "COMPLETED"
      ? "success"
      : status === "SKIPPED"
        ? "warning"
        : "neutral";
  return (
    <Badge variant={variant}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{label}</span>
    </Badge>
  );
}

function TerminalStateBadge({
  state,
  label,
}: {
  state: WorkoutView["state"];
  label: string;
}) {
  const isCompleted = state === "COMPLETED";
  const Icon = isCompleted ? CheckCircle2 : Ban;
  return (
    <Badge variant={isCompleted ? "success" : "destructive"}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{label}</span>
    </Badge>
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
      <Card className="mx-auto max-w-2xl" aria-busy="true">
        <CardContent className="space-y-4 p-6">
          <p role="status" className="text-sm text-muted-foreground">
            {t("editor.revalidating")}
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
                  {t("editor.retryCheck")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    );
  }

  if (state.phase === "deleted") {
    return (
      <section aria-labelledby="workout-deleted-title">
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <h1
              id="workout-deleted-title"
              className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl"
            >
              {t("detail.deletedTitle")}
            </h1>
          </CardHeader>
          <CardContent className="space-y-5">
            <Alert variant="info" role="status">
              <AlertDescription className="text-muted-foreground">
                {t("detail.deletedNotice")}
              </AlertDescription>
            </Alert>
            <div className="flex flex-wrap gap-3">
              <a
                href={`/${locale}/my-workouts`}
                data-full-document-link="true"
                className={buttonVariants({
                  variant: "primary",
                  className: "min-h-11",
                })}
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>{t("detail.backToHistory")}</span>
              </a>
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
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (state.phase === "unavailable" || !state.workout) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="space-y-5 p-6">
          <Alert variant="destructive" role="alert">
            <AlertDescription>{t("detail.unavailable")}</AlertDescription>
          </Alert>
          <div className="flex flex-wrap gap-3">
            <a
              href={`/${locale}/my-workouts`}
              data-full-document-link="true"
              className={buttonVariants({
                variant: "primary",
                className: "min-h-11",
              })}
            >
              {t("detail.backToHistory")}
            </a>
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
          </div>
        </CardContent>
      </Card>
    );
  }

  const workout = state.workout;
  const progress = workoutProgress(workout);
  const readiness = workoutCompletionReadiness(workout);
  const volume = computeWorkoutVolume(workout);
  const deletable = canDeleteWorkout(workout);
  const busy =
    pending || state.phase === "deleting" || state.phase === "revalidating";
  const retryActive = Boolean(state.pendingDeleteRetry);

  const volumeParts: string[] = [];
  if (volume.hasKg) {
    volumeParts.push(`${formatVolumeValue(volume.kg)} ${t("units.kg")}`);
  }
  if (volume.hasLb) {
    volumeParts.push(`${formatVolumeValue(volume.lb)} ${t("units.lb")}`);
  }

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
      data-slot="workout-terminal-dossier"
      aria-labelledby="workout-terminal-title"
      aria-busy={busy}
      className="space-y-6"
    >
      {/* Post-Session Dossier Header */}
      <header className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="font-mono text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {t("detail.dossierEyebrow")}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h1
                id="workout-terminal-title"
                className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl"
              >
                {workout.title}
              </h1>
              <TerminalStateBadge
                state={workout.state}
                label={t(`states.${workout.state}`)}
              />
            </div>
            <p className="text-base font-medium text-muted-foreground">
              {localizedDayName(workout, locale)}
            </p>
          </div>

          {deletable && (
            <Button
              ref={deleteTriggerRef}
              type="button"
              variant="destructive"
              className="min-h-12 px-4"
              disabled={busy || retryActive || state.mustReconcile}
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              <span>
                {state.phase === "deleting"
                  ? t("detail.deleting")
                  : t("detail.deleteAction")}
              </span>
            </Button>
          )}
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <p role="status" className="text-sm text-muted-foreground">
            {t("detail.readOnlyNotice")}{" "}
            <span className="font-mono text-foreground tabular-nums">
              {t("editor.savedProgress", {
                done: progress.done,
                total: progress.total,
              })}
            </span>
          </p>
          {workout.skippedSetsAcknowledged && (
            <p className="inline-flex items-center gap-2 text-xs font-medium text-warning">
              <SkipForward aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{t("detail.skippedAcknowledged")}</span>
            </p>
          )}
          <dl className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs text-muted-foreground">
            <div>
              <dt className="inline font-mono tracking-[0.06em] uppercase">
                {t("detail.startedLabel")}:{" "}
              </dt>
              <dd className="inline font-mono text-foreground tabular-nums">
                <WorkoutTimestamp iso={workout.startedAt} locale={locale} />
              </dd>
            </div>
            {workout.endedAt && (
              <div>
                <dt className="inline font-mono tracking-[0.06em] uppercase">
                  {t("detail.endedLabel")}:{" "}
                </dt>
                <dd className="inline font-mono text-foreground tabular-nums">
                  <WorkoutTimestamp iso={workout.endedAt} locale={locale} />
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Summary Telemetry Tiles */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {t("detail.completedSetsLabel")}
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold text-success tabular-nums">
              {readiness.completedCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {t("detail.skippedSetsLabel")}
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold text-warning tabular-nums">
              {readiness.skippedCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {t("detail.exercisesCountLabel")}
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold text-foreground tabular-nums">
              {workout.exercises.length}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3.5">
            <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {volume.hasVolume
                ? t("detail.volumeLabel")
                : t("detail.recordedSetsLabel")}
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold text-primary tabular-nums">
              {volume.hasVolume
                ? volumeParts.join(" · ")
                : `${progress.done} / ${progress.total}`}
            </p>
          </div>
        </div>
      </header>

      {retryActive && (
        <Alert variant="warning" role="alert">
          <AlertDescription className="space-y-3">
            <p className="font-medium text-foreground">
              {t("detail.uncertainDeleteNotice")}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="destructive"
                className="min-h-12"
                disabled={busy}
                onClick={() => perform(controller.retryPendingDelete)}
              >
                {t("detail.retryExactDelete")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-12"
                disabled={busy}
                onClick={() => perform(controller.reload)}
              >
                {t("editor.checkLatestStatus")}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {state.error && !retryActive && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="space-y-3">
            <p className="font-medium">{t(`errors.${state.error}`)}</p>
            {state.mustReconcile && (
              <Button
                type="button"
                variant="outline"
                className="min-h-12"
                disabled={busy}
                onClick={() => perform(controller.reload)}
              >
                {t("editor.checkLatestStatus")}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Read-Only Structured Exercise Breakdown */}
      <ol className="space-y-4">
        {workout.exercises.map((exercise, index) => (
          <li
            key={exercise.plannedEntryId}
            className="rounded-xl border border-border bg-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold tracking-[-0.015em] text-foreground">
                {index + 1}. {localizedExerciseName(exercise, locale)}
              </h2>
              <Badge variant="mono-meta">
                {t(`trackingModes.${exercise.tracking}`)}
              </Badge>
            </div>

            <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface-raised">
              {exercise.sets.map((set) => (
                <li
                  key={set.setOrdinal}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-foreground">
                      {t("detail.setRow", { ordinal: set.setOrdinal })}
                    </span>
                    <SetStatusBadge
                      status={set.status}
                      label={t(`setStatuses.${set.status}`)}
                    />
                  </div>
                  <span className="font-mono text-sm font-medium text-foreground tabular-nums">
                    {formatRecorded(set, exercise.tracking)}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3 pt-1">
        <a
          href={`/${locale}/my-workouts`}
          data-full-document-link="true"
          className={buttonVariants({
            variant: "primary",
            className: "min-h-11",
          })}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t("detail.backToHistory")}</span>
        </a>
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
              className="min-h-12"
              disabled={busy}
              onClick={closeDeleteDialog}
            >
              {t("detail.deleteCancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-12"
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
