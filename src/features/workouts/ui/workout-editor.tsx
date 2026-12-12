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
import {
  cancelPersonalWorkout,
  completePersonalWorkout,
  getWorkoutView,
  issueWorkoutCancelTicket,
  issueWorkoutCompleteTicket,
  issueWorkoutSaveTicket,
  savePersonalWorkoutExercise,
} from "@/features/workouts/server/actions";
import {
  anyDraftDirty,
  createWorkoutEditorController,
  dirtyEntryIds,
  exerciseDraftSets,
  type DraftSet,
  type SetFieldErrorKey,
  type WorkoutExercise,
} from "@/features/workouts/ui/editor-controller";
import { AlertDialogPanel } from "@/features/workouts/ui/lifecycle-dialog";
import {
  exerciseProgress,
  formatRecordedSetMetrics,
  isPrivateBoundaryInvalidated,
  localizedDayName,
  localizedExerciseName,
  privateBoundaryAuthKey,
  privateBoundaryCanReveal,
  privateBoundaryLivenessKey,
  subscribePrivateLiveness,
  workoutCompletionReadiness,
  workoutProgress,
} from "@/features/workouts/ui/workout-presentation";
import { WorkoutTerminalView } from "@/features/workouts/ui/workout-terminal-view";

const inputClass =
  "min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50";

function StatusIcon({ status }: { status: DraftSet["status"] }) {
  const Icon =
    status === "COMPLETED"
      ? Check
      : status === "SKIPPED"
        ? SkipForward
        : Circle;
  return <Icon aria-hidden="true" className="size-4 shrink-0" />;
}

function PrescriptionSummary({ exercise }: { exercise: WorkoutExercise }) {
  const t = useTranslations("Workouts");
  const p = exercise.planned;
  const items: string[] = [];
  if (p.sets !== null) items.push(t("prescription.sets", { count: p.sets }));
  if (p.repsMin !== null && p.repsMax !== null) {
    items.push(
      p.repsMin === p.repsMax
        ? t("prescription.repsExact", { count: p.repsMin })
        : t("prescription.repsRange", { min: p.repsMin, max: p.repsMax }),
    );
  }
  if (p.distanceMeters !== null)
    items.push(t("prescription.distanceMeters", { meters: p.distanceMeters }));
  if (p.durationSeconds !== null)
    items.push(
      t("prescription.durationSeconds", { seconds: p.durationSeconds }),
    );
  if (p.load !== null && p.loadUnit !== null)
    items.push(
      t("prescription.load", {
        value: p.load,
        unit: t(`units.${p.loadUnit}`),
      }),
    );
  if (p.assistance !== null && p.loadUnit !== null)
    items.push(
      t("prescription.assistance", {
        value: p.assistance,
        unit: t(`units.${p.loadUnit}`),
      }),
    );
  if (p.restSeconds !== null)
    items.push(t("prescription.restSeconds", { seconds: p.restSeconds }));
  if (p.targetRir !== null)
    items.push(t("prescription.targetRir", { rir: p.targetRir }));

  return (
    <div className="rounded-md border bg-background p-3 text-sm">
      <p className="font-medium">{t("prescription.heading")}</p>
      <p className="mt-1 text-muted-foreground">{items.join(" · ")}</p>
    </div>
  );
}

function SetFieldset({
  exercise,
  draft,
  errors,
  locked,
  onUpdate,
}: {
  exercise: WorkoutExercise;
  draft: DraftSet;
  errors: ReadonlyArray<SetFieldErrorKey>;
  locked: boolean;
  onUpdate: (patch: Partial<Omit<DraftSet, "setOrdinal">>) => void;
}) {
  const t = useTranslations("Workouts");
  const baseId = `set-${exercise.plannedEntryId}-${draft.setOrdinal}`;
  const isSkipped = draft.status === "SKIPPED";
  const tracking = exercise.tracking;
  const usesReps =
    tracking === "reps" ||
    tracking === "load_reps" ||
    tracking === "assisted_reps";
  const usesDuration =
    tracking === "duration" || tracking === "distance_duration";

  return (
    <fieldset
      className="space-y-4 rounded-md border bg-surface p-4"
      disabled={locked}
    >
      <legend className="flex items-center gap-2 px-1 text-base font-semibold">
        <span>{t("editor.setLegend", { ordinal: draft.setOrdinal })}</span>
        <span className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium">
          <StatusIcon status={draft.status} />
          <span>{t(`setStatuses.${draft.status}`)}</span>
        </span>
      </legend>

      <div>
        <span className="mb-2 block text-sm font-medium">
          {t("editor.statusLabel")}
        </span>
        <div className="flex flex-wrap gap-2">
          {(["PENDING", "COMPLETED", "SKIPPED"] as const).map((status) => {
            const active = draft.status === status;
            return (
              <Button
                key={status}
                type="button"
                variant={active ? "default" : "outline"}
                className="min-h-11 cursor-pointer"
                aria-pressed={active}
                onClick={() => onUpdate({ status })}
              >
                <StatusIcon status={status} />
                <span>{t(`setStatuses.${status}`)}</span>
              </Button>
            );
          })}
        </div>
      </div>

      {isSkipped ? (
        <p className="text-sm text-muted-foreground">
          {t("editor.skippedNote")}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {tracking === "load_reps" && (
            <div className="space-y-1">
              <label
                className="block text-sm font-medium"
                htmlFor={`${baseId}-load`}
              >
                {t("editor.loadLabel")}
              </label>
              <input
                id={`${baseId}-load`}
                type="text"
                inputMode="decimal"
                className={inputClass}
                value={draft.load}
                aria-invalid={errors.includes("load") || undefined}
                aria-describedby={
                  errors.includes("load") ? `${baseId}-load-err` : undefined
                }
                onChange={(e) => onUpdate({ load: e.target.value })}
              />
              {errors.includes("load") && (
                <p
                  id={`${baseId}-load-err`}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {t("editor.fieldErrors.load")}
                </p>
              )}
            </div>
          )}

          {tracking === "assisted_reps" && (
            <div className="space-y-1">
              <label
                className="block text-sm font-medium"
                htmlFor={`${baseId}-assistance`}
              >
                {t("editor.assistanceLabel")}
              </label>
              <input
                id={`${baseId}-assistance`}
                type="text"
                inputMode="decimal"
                className={inputClass}
                value={draft.assistance}
                aria-invalid={errors.includes("assistance") || undefined}
                aria-describedby={
                  errors.includes("assistance")
                    ? `${baseId}-assistance-err`
                    : undefined
                }
                onChange={(e) => onUpdate({ assistance: e.target.value })}
              />
              {errors.includes("assistance") && (
                <p
                  id={`${baseId}-assistance-err`}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {t("editor.fieldErrors.assistance")}
                </p>
              )}
            </div>
          )}

          {(tracking === "load_reps" || tracking === "assisted_reps") && (
            <div className="space-y-1">
              <label
                className="block text-sm font-medium"
                htmlFor={`${baseId}-unit`}
              >
                {t("editor.loadUnitLabel")}
              </label>
              <select
                id={`${baseId}-unit`}
                className={inputClass}
                value={draft.loadUnit}
                aria-invalid={errors.includes("loadUnit") || undefined}
                onChange={(e) =>
                  onUpdate({ loadUnit: e.target.value as "kg" | "lb" })
                }
              >
                <option value="kg">{t("units.kg")}</option>
                <option value="lb">{t("units.lb")}</option>
              </select>
              {errors.includes("loadUnit") && (
                <p role="alert" className="text-sm text-destructive">
                  {t("editor.fieldErrors.loadUnit")}
                </p>
              )}
            </div>
          )}

          {usesReps && (
            <div className="space-y-1">
              <label
                className="block text-sm font-medium"
                htmlFor={`${baseId}-reps`}
              >
                {t("editor.repsLabel")}
              </label>
              <input
                id={`${baseId}-reps`}
                type="text"
                inputMode="numeric"
                className={inputClass}
                value={draft.reps}
                aria-invalid={errors.includes("reps") || undefined}
                aria-describedby={
                  errors.includes("reps") ? `${baseId}-reps-err` : undefined
                }
                onChange={(e) => onUpdate({ reps: e.target.value })}
              />
              {errors.includes("reps") && (
                <p
                  id={`${baseId}-reps-err`}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {t("editor.fieldErrors.reps")}
                </p>
              )}
            </div>
          )}

          {tracking === "distance_duration" && (
            <div className="space-y-1">
              <label
                className="block text-sm font-medium"
                htmlFor={`${baseId}-distance`}
              >
                {t("editor.distanceLabel")}
              </label>
              <input
                id={`${baseId}-distance`}
                type="text"
                inputMode="decimal"
                className={inputClass}
                value={draft.distanceMeters}
                aria-invalid={errors.includes("distanceMeters") || undefined}
                aria-describedby={
                  errors.includes("distanceMeters")
                    ? `${baseId}-distance-err`
                    : undefined
                }
                onChange={(e) => onUpdate({ distanceMeters: e.target.value })}
              />
              {errors.includes("distanceMeters") && (
                <p
                  id={`${baseId}-distance-err`}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {t("editor.fieldErrors.distanceMeters")}
                </p>
              )}
            </div>
          )}

          {usesDuration && (
            <div className="space-y-1">
              <label
                className="block text-sm font-medium"
                htmlFor={`${baseId}-duration`}
              >
                {t("editor.durationLabel")}
              </label>
              <input
                id={`${baseId}-duration`}
                type="text"
                inputMode="numeric"
                className={inputClass}
                value={draft.durationSeconds}
                aria-invalid={errors.includes("durationSeconds") || undefined}
                aria-describedby={
                  errors.includes("durationSeconds")
                    ? `${baseId}-duration-err`
                    : undefined
                }
                onChange={(e) => onUpdate({ durationSeconds: e.target.value })}
              />
              {errors.includes("durationSeconds") && (
                <p
                  id={`${baseId}-duration-err`}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {t("editor.fieldErrors.durationSeconds")}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {draft.status === "PENDING" && (
        <p className="text-xs text-muted-foreground">
          {t("editor.pendingHint")}
        </p>
      )}
      {errors.includes("pendingHasValues") && (
        <p role="alert" className="text-sm text-destructive">
          {t("editor.fieldErrors.pendingHasValues")}
        </p>
      )}
    </fieldset>
  );
}

export function ConflictReviewBanner({
  exercise,
  busy = false,
  onKeepDraft,
  onDiscardDraft,
}: {
  exercise: WorkoutExercise;
  busy?: boolean;
  onKeepDraft: () => void;
  onDiscardDraft: () => void;
}) {
  const t = useTranslations("Workouts");
  const metricFormat = {
    unit: (unit: "kg" | "lb") => t(`units.${unit}`),
    reps: (count: number) => t("prescription.repsExact", { count }),
    distanceMeters: (meters: string) =>
      t("prescription.distanceMeters", { meters }),
    durationSeconds: (seconds: number) =>
      t("prescription.durationSeconds", { seconds }),
  };

  return (
    <div
      role="alert"
      className="space-y-3 rounded-md border border-border-strong bg-surface p-4"
    >
      <p className="font-semibold">{t("editor.conflictTitle")}</p>
      <p className="text-sm text-muted-foreground">
        {t("editor.conflictNotice")}
      </p>
      <ul className="space-y-1 text-sm text-muted-foreground">
        {exercise.sets.map((s) => {
          const metrics = formatRecordedSetMetrics(
            s,
            exercise.tracking,
            metricFormat,
          );
          return (
            <li key={s.setOrdinal}>
              {[
                `${t("editor.setLegend", { ordinal: s.setOrdinal })}: ${t(`setStatuses.${s.status}`)}`,
                ...metrics,
              ].join(" · ")}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          className="min-h-11 cursor-pointer"
          disabled={busy}
          onClick={onKeepDraft}
        >
          {t("editor.keepDraft")}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 cursor-pointer"
          disabled={busy}
          onClick={onDiscardDraft}
        >
          {t("editor.useServerValues")}
        </Button>
      </div>
    </div>
  );
}

export function WorkoutWorkspace({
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
  const [dialogMode, setDialogMode] = useState<"complete" | "cancel" | null>(
    null,
  );
  const [skippedAck, setSkippedAck] = useState(false);
  const completeTriggerRef = useRef<HTMLButtonElement>(null);
  const cancelTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmInFlightRef = useRef(false);

  const [controller] = useState(() =>
    createWorkoutEditorController({
      context,
      initialWorkout,
      issueSave: issueWorkoutSaveTicket,
      saveExercise: savePersonalWorkoutExercise,
      issueComplete: issueWorkoutCompleteTicket,
      completeWorkout: completePersonalWorkout,
      issueCancel: issueWorkoutCancelTicket,
      cancelWorkout: cancelPersonalWorkout,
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
    state.concealed ||
    (state.workout.state === "IN_PROGRESS" &&
      state.phase !== "terminal" &&
      state.phase !== "unavailable");

  useEffect(() => {
    if (!livenessActive) return;
    return subscribePrivateLiveness(() => {
      void controller.revalidate();
    });
  }, [controller, livenessActive]);

  const hasAnyDirty = anyDraftDirty(state);
  useEffect(() => {
    if (
      !hasAnyDirty ||
      state.phase === "unavailable" ||
      state.phase === "terminal" ||
      state.workout.state !== "IN_PROGRESS"
    )
      return;
    const warn = (event: BeforeUnloadEvent) => {
      if (isPrivateBoundaryInvalidated()) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasAnyDirty, state.phase, state.workout.state]);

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

  if (state.phase === "unavailable") {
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

  if (state.workout.state !== "IN_PROGRESS" || state.phase === "terminal") {
    return (
      <WorkoutTerminalView
        key={`${context}:${state.workout.id}:${state.workout.state}`}
        locale={locale}
        context={context}
        initialWorkout={state.workout}
      />
    );
  }

  const active = state.workout.exercises[state.activeExerciseIndex];
  if (!active) return null;

  const busy =
    pending ||
    state.phase === "issuing" ||
    state.phase === "saving" ||
    state.phase === "completing" ||
    state.phase === "cancelling" ||
    state.phase === "revalidating";
  const progress = workoutProgress(state.workout);
  const readiness = workoutCompletionReadiness(state.workout);
  const dirtyIds = dirtyEntryIds(state);
  const dirtyExercises = state.workout.exercises.filter((exercise) =>
    dirtyIds.includes(exercise.plannedEntryId),
  );
  const unsavedCount = dirtyIds.length;
  const activeDrafts = exerciseDraftSets(state, active);
  const totalExercises = state.workout.exercises.length;
  const activePosition = state.activeExerciseIndex + 1;
  const retryActive = Boolean(state.pendingRetry);
  const lifecycleRetryActive = Boolean(state.pendingLifecycleRetry);
  const anyRetryActive = retryActive || lifecycleRetryActive;
  const conflictActive = state.conflictEntryId === active.plannedEntryId;
  const completeBlockedByPending = readiness.pendingCount > 0;
  const completeBlockedByNoCompleted =
    !completeBlockedByPending && readiness.completedCount === 0;
  const needsSkippedAck =
    !completeBlockedByPending &&
    !completeBlockedByNoCompleted &&
    readiness.skippedCount > 0;
  const canConfirmComplete =
    !busy &&
    unsavedCount === 0 &&
    !completeBlockedByPending &&
    !completeBlockedByNoCompleted &&
    (!needsSkippedAck || skippedAck);

  const closeDialog = () => {
    if (busy || confirmInFlightRef.current) return;
    setDialogMode(null);
  };

  return (
    <div className="space-y-6" aria-busy={busy}>
      <header className="space-y-3 border-b pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold sm:text-3xl">
              {state.workout.title}
            </h1>
            <span className="rounded-md border px-2.5 py-1 text-xs font-semibold">
              {t(`states.${state.workout.state}`)}
            </span>
          </div>
          <a
            href={`/${locale}/my-programs`}
            className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
          >
            {t("editor.backToPrograms")}
          </a>
        </div>
        <p className="text-base font-medium text-muted-foreground">
          {localizedDayName(state.workout, locale)} ·{" "}
          {t("editor.versionLabel", { version: state.workout.version })}
        </p>
        <div className="space-y-1 text-sm">
          <p role="status">
            {t("editor.savedProgress", {
              done: progress.done,
              total: progress.total,
            })}
          </p>
          <p role="status" className="text-muted-foreground">
            {unsavedCount > 0
              ? t("editor.unsavedCount", { count: unsavedCount })
              : t("editor.allSaved")}
          </p>
        </div>
        <p className="rounded-md border bg-surface px-3 py-2 text-sm text-muted-foreground">
          {t("editor.draftNotice")}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
        <aside className="hidden lg:block">
          <nav
            aria-label={t("editor.exerciseListLabel")}
            className="space-y-2 rounded-md border bg-surface p-3"
          >
            <h2 className="px-2 py-1 text-sm font-semibold">
              {t("editor.exerciseListLabel")}
            </h2>
            <ol className="space-y-1.5">
              {state.workout.exercises.map((exercise, index) => {
                const current = index === state.activeExerciseIndex;
                const exProgress = exerciseProgress(exercise);
                const isDirty = Boolean(
                  state.dirtyByEntry[exercise.plannedEntryId],
                );
                return (
                  <li key={exercise.plannedEntryId}>
                    <button
                      type="button"
                      disabled={busy}
                      aria-current={current ? "step" : undefined}
                      onClick={() => controller.selectExercise(index)}
                      className={`min-h-11 w-full cursor-pointer rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 ${
                        current
                          ? "border-border-strong bg-background font-semibold"
                          : "border-transparent hover:bg-background"
                      }`}
                    >
                      <span className="block break-words">
                        {index + 1}. {localizedExerciseName(exercise, locale)}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs font-normal text-muted-foreground">
                        <span>
                          {t("editor.exerciseSetsSummary", {
                            done: exProgress.done,
                            total: exProgress.total,
                          })}
                        </span>
                        {isDirty && (
                          <span className="rounded border px-1.5 py-0.5 font-medium text-foreground">
                            {t("editor.unsavedBadge")}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>

        <section
          aria-labelledby="active-exercise-heading"
          className="min-w-0 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-muted-foreground">
              {t("editor.exercisePosition", {
                current: activePosition,
                total: totalExercises,
              })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 cursor-pointer"
                disabled={busy || state.activeExerciseIndex === 0}
                onClick={() =>
                  controller.selectExercise(state.activeExerciseIndex - 1)
                }
              >
                {t("editor.previousExercise")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 cursor-pointer"
                disabled={
                  busy || state.activeExerciseIndex >= totalExercises - 1
                }
                onClick={() =>
                  controller.selectExercise(state.activeExerciseIndex + 1)
                }
              >
                {t("editor.nextExercise")}
              </Button>
            </div>
          </div>

          {state.pendingNavigation && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-border-strong bg-surface p-4"
            >
              <p className="font-semibold">{t("editor.dirtyNavTitle")}</p>
              <p className="text-sm text-muted-foreground">
                {t("editor.dirtyNavNotice")}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  className="min-h-11 cursor-pointer"
                  onClick={() => controller.cancelNavigation()}
                >
                  {t("editor.stayHere")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 cursor-pointer"
                  onClick={() => controller.confirmNavigation()}
                >
                  {t("editor.switchAnyway")}
                </Button>
              </div>
            </div>
          )}

          {conflictActive && (
            <ConflictReviewBanner
              exercise={active}
              busy={busy}
              onKeepDraft={() => controller.keepDraftAfterConflict()}
              onDiscardDraft={() =>
                controller.discardExerciseDraft(active.plannedEntryId)
              }
            />
          )}

          {retryActive && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-border-strong bg-surface p-4"
            >
              <p className="font-medium">{t("editor.uncertainNotice")}</p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  className="min-h-11 cursor-pointer"
                  disabled={busy}
                  onClick={() => perform(controller.retryPendingSave)}
                >
                  {t("editor.retryExactSave")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 cursor-pointer"
                  disabled={busy}
                  onClick={() => perform(controller.reload)}
                >
                  {t("editor.reloadLatest")}
                </Button>
              </div>
            </div>
          )}

          {lifecycleRetryActive && state.pendingLifecycleRetry && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-border-strong bg-surface p-4"
            >
              <p className="font-medium">
                {state.pendingLifecycleRetry.operation === "COMPLETE"
                  ? t("editor.uncertainCompleteNotice")
                  : t("editor.uncertainCancelNotice")}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  className="min-h-11 cursor-pointer"
                  disabled={busy}
                  onClick={() => perform(controller.retryPendingLifecycle)}
                >
                  {t("editor.retryExactAction")}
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

          <div className="space-y-2">
            <h2
              id="active-exercise-heading"
              className="text-xl font-semibold break-words"
            >
              {activePosition}. {localizedExerciseName(active, locale)}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t(`trackingModes.${active.tracking}`)}
            </p>
            <PrescriptionSummary exercise={active} />
          </div>

          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              perform(controller.save);
            }}
          >
            {activeDrafts.map((draft) => {
              const setError = state.validationErrors.find(
                (err) => err.setOrdinal === draft.setOrdinal,
              );
              return (
                <SetFieldset
                  key={`${active.plannedEntryId}:${draft.setOrdinal}`}
                  exercise={active}
                  draft={draft}
                  errors={setError?.fields ?? []}
                  locked={
                    busy ||
                    lifecycleRetryActive ||
                    state.pendingRetry?.plannedEntryId === active.plannedEntryId
                  }
                  onUpdate={(patch) =>
                    controller.updateSet(
                      active.plannedEntryId,
                      draft.setOrdinal,
                      patch,
                    )
                  }
                />
              );
            })}

            {state.error && !anyRetryActive && !conflictActive && (
              <div role="alert" className="space-y-3 rounded-md border p-4">
                <p className="text-sm font-medium">
                  {t(`errors.${state.error}`)}
                </p>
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

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button
                type="submit"
                className="min-h-11 w-full cursor-pointer sm:w-auto"
                disabled={busy || anyRetryActive || state.mustReconcile}
              >
                {state.phase === "saving" || state.phase === "issuing"
                  ? t("editor.saving")
                  : t("editor.saveExercise")}
              </Button>
              {state.lastSavedEntryId === active.plannedEntryId && !busy && (
                <span role="status" className="text-sm font-medium">
                  {t("editor.savedExercise")}
                </span>
              )}
            </div>
          </form>

          <section
            aria-labelledby="workout-lifecycle-heading"
            className="space-y-3 border-t pt-6"
          >
            <h3
              id="workout-lifecycle-heading"
              className="text-base font-semibold"
            >
              {t("editor.lifecycleHeading")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("editor.lifecycleHelp")}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                ref={completeTriggerRef}
                type="button"
                className="min-h-11 cursor-pointer"
                disabled={busy || anyRetryActive || state.mustReconcile}
                onClick={() => {
                  setSkippedAck(false);
                  setDialogMode("complete");
                }}
              >
                {state.phase === "completing"
                  ? t("editor.completing")
                  : t("editor.completeAction")}
              </Button>
              <Button
                ref={cancelTriggerRef}
                type="button"
                variant="outline"
                className="min-h-11 cursor-pointer"
                disabled={busy || anyRetryActive || state.mustReconcile}
                onClick={() => setDialogMode("cancel")}
              >
                {state.phase === "cancelling"
                  ? t("editor.cancelling")
                  : t("editor.cancelAction")}
              </Button>
            </div>
          </section>
        </section>
      </div>

      <AlertDialogPanel
        open={dialogMode === "complete"}
        titleId="workout-complete-dialog-title"
        descriptionId="workout-complete-dialog-desc"
        title={t("editor.completeDialogTitle")}
        busy={busy}
        focusKey={unsavedCount > 0 ? "dirty" : "ready"}
        triggerRef={completeTriggerRef}
        onClose={closeDialog}
      >
        {unsavedCount > 0 ? (
          <div className="space-y-3">
            <p className="font-medium">
              {t("editor.completeDirtyNotice", { count: unsavedCount })}
            </p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {dirtyExercises.map((exercise) => (
                <li key={exercise.plannedEntryId}>
                  {exercise.position}. {localizedExerciseName(exercise, locale)}
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground">
              {t("editor.completeDirtyExplain")}
            </p>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                type="button"
                className="min-h-11 cursor-pointer"
                disabled={busy}
                onClick={closeDialog}
              >
                {t("editor.returnToEditor")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 cursor-pointer"
                disabled={busy}
                onClick={() => {
                  setSkippedAck(false);
                  controller.discardAllDrafts();
                }}
              >
                {t("editor.discardDraftsAndContinue")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-muted-foreground">
              {t("editor.completeReadinessSummary", {
                completed: readiness.completedCount,
                skipped: readiness.skippedCount,
                pending: readiness.pendingCount,
              })}
            </p>
            {completeBlockedByPending && (
              <p role="alert" className="font-medium text-destructive">
                {t("errors.unresolvedSets")}
              </p>
            )}
            {completeBlockedByNoCompleted && (
              <p role="alert" className="font-medium text-destructive">
                {t("errors.noCompletedSets")}
              </p>
            )}
            {needsSkippedAck && (
              <div className="space-y-2 rounded-md border bg-surface p-3">
                <p className="text-muted-foreground">
                  {t("editor.completeSkippedNotice", {
                    count: readiness.skippedCount,
                  })}
                </p>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0"
                    checked={skippedAck}
                    disabled={busy}
                    onChange={(event) => setSkippedAck(event.target.checked)}
                  />
                  <span>{t("editor.completeSkippedAckLabel")}</span>
                </label>
              </div>
            )}
            {!completeBlockedByPending && !completeBlockedByNoCompleted && (
              <p className="text-muted-foreground">
                {t("editor.completeIrreversible")}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 cursor-pointer"
                disabled={busy}
                onClick={closeDialog}
              >
                {t("editor.returnToEditor")}
              </Button>
              <Button
                type="button"
                className="min-h-11 cursor-pointer"
                disabled={!canConfirmComplete}
                onClick={() => {
                  if (busy || !canConfirmComplete || confirmInFlightRef.current)
                    return;
                  confirmInFlightRef.current = true;
                  perform(async () => {
                    try {
                      await controller.complete(needsSkippedAck && skippedAck);
                      setDialogMode(null);
                    } finally {
                      confirmInFlightRef.current = false;
                    }
                  });
                }}
              >
                {busy ? t("editor.completing") : t("editor.completeConfirm")}
              </Button>
            </div>
          </div>
        )}
      </AlertDialogPanel>

      <AlertDialogPanel
        open={dialogMode === "cancel"}
        titleId="workout-cancel-dialog-title"
        descriptionId="workout-cancel-dialog-desc"
        title={t("editor.cancelDialogTitle")}
        busy={busy}
        triggerRef={cancelTriggerRef}
        onClose={closeDialog}
      >
        <p className="text-muted-foreground">
          {t("editor.cancelDialogDescription")}
        </p>
        {unsavedCount > 0 && (
          <p role="alert" className="font-medium text-destructive">
            {t("editor.cancelDirtyWarning", { count: unsavedCount })}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 cursor-pointer"
            disabled={busy}
            onClick={closeDialog}
          >
            {t("editor.returnToEditor")}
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
                  await controller.cancel();
                  setDialogMode(null);
                } finally {
                  confirmInFlightRef.current = false;
                }
              });
            }}
          >
            {busy ? t("editor.cancelling") : t("editor.cancelConfirm")}
          </Button>
        </div>
      </AlertDialogPanel>
    </div>
  );
}
