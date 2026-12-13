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
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Minus,
  Plus,
  SkipForward,
} from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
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
  initialDraftForExercise,
  isSetDraftDirty,
  type DraftSet,
  type SetFieldErrorKey,
  type WorkoutExercise,
} from "@/features/workouts/ui/editor-controller";
import { AlertDialogPanel } from "@/features/workouts/ui/lifecycle-dialog";
import {
  computeCockpitProgress,
  computeWorkoutVolume,
  exerciseProgress,
  formatOrdinalIndex,
  formatRecordedSetMetrics,
  formatVolumeValue,
  isPrivateBoundaryInvalidated,
  localizedDayName,
  localizedExerciseName,
  privateBoundaryAuthKey,
  privateBoundaryCanReveal,
  privateBoundaryLivenessKey,
  stepNumericInputValue,
  subscribePrivateLiveness,
  workoutCompletionReadiness,
  workoutProgress,
} from "@/features/workouts/ui/workout-presentation";
import { WorkoutTerminalView } from "@/features/workouts/ui/workout-terminal-view";

const stepperInputClass =
  "min-h-12 min-w-0 flex-1 rounded-md border border-border-strong bg-background px-3 text-center font-mono text-[1.1875rem] leading-[1.1] font-semibold tracking-[-0.02em] text-foreground tabular-nums transition-colors duration-(--motion-fast) placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive";

const selectClass =
  "min-h-12 w-full cursor-pointer rounded-md border border-border-strong bg-background px-3.5 py-2 font-mono text-sm font-semibold text-foreground transition-colors duration-(--motion-fast) focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive";

function StatusIcon({ status }: { status: DraftSet["status"] }) {
  const Icon =
    status === "COMPLETED"
      ? Check
      : status === "SKIPPED"
        ? SkipForward
        : Circle;
  return <Icon aria-hidden="true" className="size-4 shrink-0" />;
}

function setStatusBadgeVariant(status: DraftSet["status"]) {
  if (status === "COMPLETED") return "success" as const;
  if (status === "SKIPPED") return "warning" as const;
  return "neutral" as const;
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
    <div className="rounded-lg border border-border bg-background p-3.5">
      <p className="font-mono text-[0.6875rem] font-medium tracking-[0.1em] text-muted-foreground uppercase">
        {t("prescription.heading")}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item}
            className="inline-flex items-center rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-xs text-foreground tabular-nums"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function NumericStepperField({
  id,
  label,
  value,
  inputMode,
  step,
  min,
  max,
  integer,
  decreaseLabel,
  increaseLabel,
  invalid,
  errorText,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  inputMode: "decimal" | "numeric";
  step: number;
  min: number;
  max: number;
  integer?: boolean;
  decreaseLabel: string;
  increaseLabel: string;
  invalid: boolean;
  errorText?: string;
  disabled: boolean;
  onChange: (nextValue: string) => void;
}) {
  const errId = `${id}-err`;
  const stepOptions = integer ? { min, max, integer: true } : { min, max };

  return (
    <div className="space-y-2">
      <label
        className="block font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-muted-foreground uppercase"
        htmlFor={id}
      >
        {label}
      </label>
      <div className="flex items-stretch gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          disabled={disabled}
          aria-label={decreaseLabel}
          className="min-h-12 min-w-12 shrink-0 border-border-strong bg-background hover:bg-surface-overlay"
          onClick={() =>
            onChange(stepNumericInputValue(value, -step, stepOptions))
          }
        >
          <Minus className="size-4" aria-hidden="true" />
        </Button>
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          className={stepperInputClass}
          value={value}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid && errorText ? errId : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          disabled={disabled}
          aria-label={increaseLabel}
          className="min-h-12 min-w-12 shrink-0 border-border-strong bg-background hover:bg-surface-overlay"
          onClick={() =>
            onChange(stepNumericInputValue(value, step, stepOptions))
          }
        >
          <Plus className="size-4" aria-hidden="true" />
        </Button>
      </div>
      {invalid && errorText && (
        <p id={errId} role="alert" className="text-sm text-destructive-text">
          {errorText}
        </p>
      )}
    </div>
  );
}

function SetFieldset({
  exercise,
  draft,
  baseline,
  isCurrentFocusSet,
  errors,
  locked,
  onUpdate,
}: {
  exercise: WorkoutExercise;
  draft: DraftSet;
  baseline: DraftSet | undefined;
  isCurrentFocusSet: boolean;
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
  const modified = isSetDraftDirty(tracking, draft, baseline);
  const isSavedCompleted = draft.status === "COMPLETED" && !modified;

  return (
    <fieldset
      data-slot="cockpit-set-row"
      data-set-status={draft.status}
      data-active-set={isCurrentFocusSet ? "true" : undefined}
      className={cn(
        "space-y-4 rounded-xl border bg-surface-raised p-4 transition-colors duration-(--motion-fast) sm:p-5",
        isCurrentFocusSet
          ? "border-primary/75"
          : modified
            ? "border-warning/50"
            : isSavedCompleted
              ? "border-success/35"
              : "border-border",
      )}
      disabled={locked}
    >
      <legend className="flex flex-wrap items-center gap-2.5 px-1.5 text-sm font-semibold">
        <span
          className={cn(
            "font-display text-base font-semibold",
            isCurrentFocusSet ? "text-primary" : "text-foreground",
          )}
        >
          {t("editor.setLegend", { ordinal: draft.setOrdinal })}
        </span>
        <Badge variant={setStatusBadgeVariant(draft.status)}>
          <StatusIcon status={draft.status} />
          <span>{t(`setStatuses.${draft.status}`)}</span>
        </Badge>
        {modified && (
          <Badge variant="warning">{t("editor.unsavedBadge")}</Badge>
        )}
      </legend>

      <div>
        <span className="mb-2 block font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-muted-foreground uppercase">
          {t("editor.statusLabel")}
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(["PENDING", "COMPLETED", "SKIPPED"] as const).map((status) => {
            const active = draft.status === status;
            return (
              <Button
                key={status}
                type="button"
                variant={
                  active && status === "COMPLETED"
                    ? "primary"
                    : active
                      ? "secondary"
                      : "outline"
                }
                className={cn(
                  "min-h-12 w-full justify-center",
                  active &&
                    status === "SKIPPED" &&
                    "border-warning/60 bg-warning/15 text-warning hover:bg-warning/20",
                  active &&
                    status === "PENDING" &&
                    "border-border-strong bg-surface-overlay text-foreground",
                )}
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
        <p className="rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-muted-foreground">
          {t("editor.skippedNote")}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tracking === "load_reps" && (
            <NumericStepperField
              id={`${baseId}-load`}
              label={t("editor.loadLabel")}
              value={draft.load}
              inputMode="decimal"
              step={2.5}
              min={0}
              max={2000}
              decreaseLabel={t("editor.decreaseLoad", {
                ordinal: draft.setOrdinal,
              })}
              increaseLabel={t("editor.increaseLoad", {
                ordinal: draft.setOrdinal,
              })}
              invalid={errors.includes("load")}
              errorText={t("editor.fieldErrors.load")}
              disabled={locked}
              onChange={(load) => onUpdate({ load })}
            />
          )}

          {tracking === "assisted_reps" && (
            <NumericStepperField
              id={`${baseId}-assistance`}
              label={t("editor.assistanceLabel")}
              value={draft.assistance}
              inputMode="decimal"
              step={2.5}
              min={0}
              max={2000}
              decreaseLabel={t("editor.decreaseAssistance", {
                ordinal: draft.setOrdinal,
              })}
              increaseLabel={t("editor.increaseAssistance", {
                ordinal: draft.setOrdinal,
              })}
              invalid={errors.includes("assistance")}
              errorText={t("editor.fieldErrors.assistance")}
              disabled={locked}
              onChange={(assistance) => onUpdate({ assistance })}
            />
          )}

          {usesReps && (
            <NumericStepperField
              id={`${baseId}-reps`}
              label={t("editor.repsLabel")}
              value={draft.reps}
              inputMode="numeric"
              step={1}
              min={0}
              max={1000}
              integer
              decreaseLabel={t("editor.decreaseReps", {
                ordinal: draft.setOrdinal,
              })}
              increaseLabel={t("editor.increaseReps", {
                ordinal: draft.setOrdinal,
              })}
              invalid={errors.includes("reps")}
              errorText={t("editor.fieldErrors.reps")}
              disabled={locked}
              onChange={(reps) => onUpdate({ reps })}
            />
          )}

          {(tracking === "load_reps" || tracking === "assisted_reps") && (
            <div className="space-y-2 md:col-span-2 md:max-w-xs">
              <label
                className="block font-mono text-[0.6875rem] font-medium tracking-[0.08em] text-muted-foreground uppercase"
                htmlFor={`${baseId}-unit`}
              >
                {t("editor.loadUnitLabel")}
              </label>
              <select
                id={`${baseId}-unit`}
                className={selectClass}
                value={draft.loadUnit}
                disabled={locked}
                aria-invalid={errors.includes("loadUnit") || undefined}
                onChange={(e) =>
                  onUpdate({ loadUnit: e.target.value as "kg" | "lb" })
                }
              >
                <option value="kg">{t("units.kg")}</option>
                <option value="lb">{t("units.lb")}</option>
              </select>
              {errors.includes("loadUnit") && (
                <p role="alert" className="text-sm text-destructive-text">
                  {t("editor.fieldErrors.loadUnit")}
                </p>
              )}
            </div>
          )}

          {tracking === "distance_duration" && (
            <NumericStepperField
              id={`${baseId}-distance`}
              label={t("editor.distanceLabel")}
              value={draft.distanceMeters}
              inputMode="decimal"
              step={50}
              min={0}
              max={1000000}
              decreaseLabel={t("editor.decreaseDistance", {
                ordinal: draft.setOrdinal,
              })}
              increaseLabel={t("editor.increaseDistance", {
                ordinal: draft.setOrdinal,
              })}
              invalid={errors.includes("distanceMeters")}
              errorText={t("editor.fieldErrors.distanceMeters")}
              disabled={locked}
              onChange={(distanceMeters) => onUpdate({ distanceMeters })}
            />
          )}

          {usesDuration && (
            <NumericStepperField
              id={`${baseId}-duration`}
              label={t("editor.durationLabel")}
              value={draft.durationSeconds}
              inputMode="numeric"
              step={5}
              min={1}
              max={86400}
              integer
              decreaseLabel={t("editor.decreaseDuration", {
                ordinal: draft.setOrdinal,
              })}
              increaseLabel={t("editor.increaseDuration", {
                ordinal: draft.setOrdinal,
              })}
              invalid={errors.includes("durationSeconds")}
              errorText={t("editor.fieldErrors.durationSeconds")}
              disabled={locked}
              onChange={(durationSeconds) => onUpdate({ durationSeconds })}
            />
          )}
        </div>
      )}

      {draft.status === "PENDING" && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("editor.pendingHint")}
        </p>
      )}
      {errors.includes("pendingHasValues") && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {t("editor.fieldErrors.pendingHasValues")}
          </AlertDescription>
        </Alert>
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
    <Alert variant="warning" role="alert">
      <AlertTitle>{t("editor.conflictTitle")}</AlertTitle>
      <AlertDescription className="space-y-3 text-muted-foreground">
        <p>{t("editor.conflictNotice")}</p>
        <ul className="space-y-1.5 rounded-lg border border-border bg-background p-3 font-mono text-xs text-foreground tabular-nums">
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
        <div className="flex flex-wrap gap-3 pt-1">
          <Button
            type="button"
            variant="primary"
            className="min-h-12"
            disabled={busy}
            onClick={onKeepDraft}
          >
            {t("editor.keepDraft")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-12"
            disabled={busy}
            onClick={onDiscardDraft}
          >
            {t("editor.useServerValues")}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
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
  const activeDialogTriggerRef = useRef<HTMLButtonElement | null>(null);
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
                  className="min-h-12"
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

  if (state.phase === "unavailable") {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
            {t("editor.title")}
          </h1>
        </CardHeader>
        <CardContent className="space-y-5">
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
  const cockpitProgress = computeCockpitProgress(state.workout);
  const volume = computeWorkoutVolume(state.workout);
  const readiness = workoutCompletionReadiness(state.workout);
  const dirtyIds = dirtyEntryIds(state);
  const dirtyExercises = state.workout.exercises.filter((exercise) =>
    dirtyIds.includes(exercise.plannedEntryId),
  );
  const unsavedCount = dirtyIds.length;
  const activeDrafts = exerciseDraftSets(state, active);
  const activeBaselineByOrdinal = new Map<number, DraftSet>(
    initialDraftForExercise(active).map((set) => [set.setOrdinal, set]),
  );
  const currentFocusSetOrdinal =
    activeDrafts.find((s) => s.status === "PENDING")?.setOrdinal ?? null;
  const activeDirty = Boolean(state.dirtyByEntry[active.plannedEntryId]);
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

  const volumeParts: string[] = [];
  if (volume.hasKg) {
    volumeParts.push(`${formatVolumeValue(volume.kg)} ${t("units.kg")}`);
  }
  if (volume.hasLb) {
    volumeParts.push(`${formatVolumeValue(volume.lb)} ${t("units.lb")}`);
  }

  const openCompleteDialog = (trigger: HTMLButtonElement) => {
    activeDialogTriggerRef.current = trigger;
    setSkippedAck(false);
    setDialogMode("complete");
  };

  const openCancelDialog = (trigger: HTMLButtonElement) => {
    activeDialogTriggerRef.current = trigger;
    setDialogMode("cancel");
  };

  const closeDialog = () => {
    if (busy || confirmInFlightRef.current) return;
    setDialogMode(null);
  };

  return (
    <div
      data-slot="workout-cockpit"
      className="space-y-5 sm:space-y-6"
      aria-busy={busy}
    >
      {/* Top 3px Kinetic Lime Progress Bar */}
      <div
        role="progressbar"
        aria-label={t("editor.progressLabel")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={cockpitProgress.percent}
        data-slot="cockpit-progress-bar"
        className="sticky top-0 z-40 h-[3px] w-full bg-border"
      >
        <div
          className="h-full bg-primary transition-[width] duration-(--motion-standard)"
          style={{ width: `${cockpitProgress.percent}%` }}
        />
      </div>

      {/* Desktop-Sticky Solid Matte Cockpit Telemetry Header */}
      <header
        data-slot="cockpit-header"
        className="z-30 space-y-2.5 rounded-xl border border-border bg-surface px-4 py-3 shadow-lg sm:px-5 lg:sticky lg:top-[3px] lg:space-y-2 lg:py-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
            <a
              href={`/${locale}/my-workouts`}
              data-full-document-link="true"
              className={buttonVariants({
                variant: "secondary",
                className: "min-h-12 px-3.5",
              })}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>{t("editor.backToWorkouts")}</span>
            </a>

            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground sm:text-xl">
                  {state.workout.title}
                </h1>
                <Badge variant="brand">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-primary"
                  />
                  <span>{t(`states.${state.workout.state}`)}</span>
                </Badge>
              </div>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {localizedDayName(state.workout, locale)} ·{" "}
                {t("editor.versionLabel", { version: state.workout.version })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="flex items-center divide-x divide-border rounded-lg border border-border bg-background">
              <div className="px-3 py-1.5">
                <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {t("editor.setsLoggedLabel")}
                </p>
                <p className="font-mono text-sm font-semibold text-foreground tabular-nums">
                  {formatOrdinalIndex(cockpitProgress.done)} /{" "}
                  {formatOrdinalIndex(cockpitProgress.total)}
                </p>
              </div>
              {volume.hasVolume && (
                <div className="px-3 py-1.5">
                  <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                    {t("editor.volumeLabel")}
                  </p>
                  <p className="font-mono text-sm font-semibold text-foreground tabular-nums">
                    {volumeParts.join(" · ")}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                className="min-h-12 px-4"
                disabled={busy || anyRetryActive || state.mustReconcile}
                onClick={(event) => openCancelDialog(event.currentTarget)}
              >
                {state.phase === "cancelling"
                  ? t("editor.cancelling")
                  : t("editor.cancelAction")}
              </Button>
              <Button
                type="button"
                variant="primary"
                className="min-h-12 px-4"
                disabled={busy || anyRetryActive || state.mustReconcile}
                onClick={(event) => openCompleteDialog(event.currentTarget)}
              >
                <Check className="size-4" aria-hidden="true" />
                <span>
                  {state.phase === "completing"
                    ? t("editor.completing")
                    : t("editor.completeAction")}
                </span>
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p
              role="status"
              className="font-mono text-muted-foreground tabular-nums"
            >
              {t("editor.savedProgress", {
                done: progress.done,
                total: progress.total,
              })}
            </p>
            <p
              role="status"
              className={cn(
                "font-medium",
                unsavedCount > 0 ? "text-warning" : "text-success",
              )}
            >
              {unsavedCount > 0
                ? t("editor.unsavedCount", { count: unsavedCount })
                : t("editor.allSaved")}
            </p>
          </div>
          <a
            href={`/${locale}/my-programs`}
            data-full-document-link="true"
            className="inline-flex min-h-11 items-center text-xs text-muted-foreground underline underline-offset-4 transition-colors duration-(--motion-fast) hover:text-foreground"
          >
            {t("editor.backToPrograms")}
          </a>
        </div>
      </header>

      {/* Mobile Compact Horizontal Exercise Switcher (< lg) */}
      <nav
        aria-label={t("editor.sessionQueue")}
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:hidden"
      >
        {state.workout.exercises.map((exercise, index) => {
          const current = index === state.activeExerciseIndex;
          const exProgress = exerciseProgress(exercise);
          const exDone =
            exProgress.total > 0 && exProgress.done === exProgress.total;
          const isDirty = Boolean(state.dirtyByEntry[exercise.plannedEntryId]);
          return (
            <button
              key={exercise.plannedEntryId}
              type="button"
              disabled={busy}
              aria-current={current ? "step" : undefined}
              onClick={() => controller.selectExercise(index)}
              className={cn(
                "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50",
                current
                  ? "border-primary bg-surface-raised text-foreground"
                  : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "font-mono font-bold tabular-nums",
                  current ? "text-primary" : "text-muted-foreground",
                )}
              >
                {formatOrdinalIndex(index + 1)}
              </span>
              <span className="max-w-36 truncate font-medium">
                {localizedExerciseName(exercise, locale)}
              </span>
              <span className="font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                {exProgress.done}/{exProgress.total}
              </span>
              {exDone && (
                <CheckCircle2
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-success"
                />
              )}
              {isDirty && (
                <>
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-warning"
                  />
                  <span className="sr-only">{t("editor.unsavedBadge")}</span>
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Two-Column Cockpit Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:items-start lg:gap-7">
        {/* Desktop Sticky Session Queue Rail */}
        <aside className="hidden lg:sticky lg:top-48 lg:block lg:space-y-4">
          <nav
            aria-label={t("editor.exerciseListLabel")}
            className="space-y-3 rounded-xl border border-border bg-surface p-4"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="font-mono text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {t("editor.sessionQueue")}
              </h2>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {formatOrdinalIndex(activePosition)} /{" "}
                {formatOrdinalIndex(totalExercises)}
              </span>
            </div>
            <ol className="space-y-2">
              {state.workout.exercises.map((exercise, index) => {
                const current = index === state.activeExerciseIndex;
                const exProgress = exerciseProgress(exercise);
                const exDone =
                  exProgress.total > 0 && exProgress.done === exProgress.total;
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
                      className={cn(
                        "min-h-12 w-full cursor-pointer rounded-lg border p-3 text-left transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50",
                        current
                          ? "border-primary/70 border-l-[3px] border-l-primary bg-surface-raised"
                          : "border-border bg-background hover:border-border-strong hover:bg-surface-raised",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={cn(
                            "font-mono text-[0.6875rem] font-semibold tracking-[0.08em] uppercase tabular-nums",
                            current ? "text-primary" : "text-muted-foreground",
                          )}
                        >
                          {formatOrdinalIndex(index + 1)} ·{" "}
                          {t(`trackingModes.${exercise.tracking}`)}
                        </span>
                        {current ? (
                          <Badge variant="brand">
                            {t("editor.activeBadge")}
                          </Badge>
                        ) : exDone ? (
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-4 shrink-0 text-success"
                          />
                        ) : null}
                      </div>
                      <span className="mt-1.5 block font-display text-sm font-semibold text-foreground break-words">
                        {localizedExerciseName(exercise, locale)}
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                        <span>
                          {t("editor.exerciseSetsSummary", {
                            done: exProgress.done,
                            total: exProgress.total,
                          })}
                        </span>
                        {isDirty && (
                          <Badge variant="warning">
                            {t("editor.unsavedBadge")}
                          </Badge>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Bottom Session Completion Summary Card */}
          <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {t("editor.completionLabel")}
              </span>
              <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {cockpitProgress.percent}%
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-1.5 w-full overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-(--motion-standard)"
                style={{ width: `${cockpitProgress.percent}%` }}
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("editor.draftNotice")}
            </p>
          </div>
        </aside>

        {/* Primary Active Exercise Workbench */}
        <section
          aria-labelledby="active-exercise-heading"
          className="min-w-0 space-y-5"
        >
          <div className="space-y-5 rounded-xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-[0.6875rem] tracking-[0.12em] uppercase">
                  <span className="font-semibold text-primary">
                    {t("editor.activeMovement")}
                  </span>
                  <span aria-hidden="true" className="text-border-strong">
                    ·
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {t("editor.exercisePosition", {
                      current: activePosition,
                      total: totalExercises,
                    })}
                  </span>
                </div>
                <h2
                  id="active-exercise-heading"
                  className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground break-words sm:text-3xl"
                >
                  {activePosition}. {localizedExerciseName(active, locale)}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="mono-meta">
                    {t(`trackingModes.${active.tracking}`)}
                  </Badge>
                  {activeDirty && (
                    <Badge variant="warning">{t("editor.unsavedBadge")}</Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-12 px-4"
                  disabled={busy || state.activeExerciseIndex === 0}
                  onClick={() =>
                    controller.selectExercise(state.activeExerciseIndex - 1)
                  }
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span>{t("editor.previousExercise")}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-12 px-4"
                  disabled={
                    busy || state.activeExerciseIndex >= totalExercises - 1
                  }
                  onClick={() =>
                    controller.selectExercise(state.activeExerciseIndex + 1)
                  }
                >
                  <span>{t("editor.nextExercise")}</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {state.pendingNavigation && (
              <Alert variant="warning" role="alert">
                <AlertTitle>{t("editor.dirtyNavTitle")}</AlertTitle>
                <AlertDescription className="space-y-3 text-muted-foreground">
                  <p>{t("editor.dirtyNavNotice")}</p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      className="min-h-12"
                      onClick={() => controller.cancelNavigation()}
                    >
                      {t("editor.stayHere")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-12"
                      onClick={() => controller.confirmNavigation()}
                    >
                      {t("editor.switchAnyway")}
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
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
              <Alert variant="warning" role="alert">
                <AlertDescription className="space-y-3">
                  <p className="font-medium text-foreground">
                    {t("editor.uncertainNotice")}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      className="min-h-12"
                      disabled={busy}
                      onClick={() => perform(controller.retryPendingSave)}
                    >
                      {t("editor.retryExactSave")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-12"
                      disabled={busy}
                      onClick={() => perform(controller.reload)}
                    >
                      {t("editor.reloadLatest")}
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {lifecycleRetryActive && state.pendingLifecycleRetry && (
              <Alert variant="warning" role="alert">
                <AlertDescription className="space-y-3">
                  <p className="font-medium text-foreground">
                    {state.pendingLifecycleRetry.operation === "COMPLETE"
                      ? t("editor.uncertainCompleteNotice")
                      : t("editor.uncertainCancelNotice")}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="primary"
                      className="min-h-12"
                      disabled={busy}
                      onClick={() => perform(controller.retryPendingLifecycle)}
                    >
                      {t("editor.retryExactAction")}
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

            <PrescriptionSummary exercise={active} />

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
                    baseline={activeBaselineByOrdinal.get(draft.setOrdinal)}
                    isCurrentFocusSet={
                      currentFocusSetOrdinal === draft.setOrdinal
                    }
                    errors={setError?.fields ?? []}
                    locked={
                      busy ||
                      lifecycleRetryActive ||
                      state.pendingRetry?.plannedEntryId ===
                        active.plannedEntryId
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

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="min-h-12 w-full sm:w-auto"
                  disabled={busy || anyRetryActive || state.mustReconcile}
                >
                  <Check className="size-4" aria-hidden="true" />
                  <span>
                    {state.phase === "saving" || state.phase === "issuing"
                      ? t("editor.saving")
                      : t("editor.saveExercise")}
                  </span>
                </Button>
                {state.lastSavedEntryId === active.plannedEntryId && !busy && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-success"
                  >
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>{t("editor.savedExercise")}</span>
                  </span>
                )}
              </div>
            </form>
          </div>

          {/* Mobile Draft Notice */}
          <p className="rounded-xl border border-border bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground lg:hidden">
            {t("editor.draftNotice")}
          </p>

          {/* Session Lifecycle Footer Card */}
          <section
            aria-labelledby="workout-lifecycle-heading"
            className="space-y-4 rounded-xl border border-border bg-surface p-5 sm:p-6"
          >
            <div className="space-y-1.5">
              <h3
                id="workout-lifecycle-heading"
                className="font-display text-base font-semibold tracking-[-0.015em] text-foreground"
              >
                {t("editor.lifecycleHeading")}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("editor.lifecycleHelp")}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="primary"
                className="min-h-12 px-5"
                disabled={busy || anyRetryActive || state.mustReconcile}
                onClick={(event) => openCompleteDialog(event.currentTarget)}
              >
                <Check className="size-4" aria-hidden="true" />
                <span>
                  {state.phase === "completing"
                    ? t("editor.completing")
                    : t("editor.completeAction")}
                </span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="min-h-12 px-5"
                disabled={busy || anyRetryActive || state.mustReconcile}
                onClick={(event) => openCancelDialog(event.currentTarget)}
              >
                {state.phase === "cancelling"
                  ? t("editor.cancelling")
                  : t("editor.cancelAction")}
              </Button>
            </div>
          </section>
        </section>
      </div>

      {/* Matte Elevated Complete Workout Dialog */}
      <AlertDialogPanel
        open={dialogMode === "complete"}
        titleId="workout-complete-dialog-title"
        descriptionId="workout-complete-dialog-desc"
        title={t("editor.completeDialogTitle")}
        busy={busy}
        focusKey={unsavedCount > 0 ? "dirty" : "ready"}
        triggerRef={activeDialogTriggerRef}
        onClose={closeDialog}
      >
        {unsavedCount > 0 ? (
          <div className="space-y-4">
            <Alert variant="warning" role="alert">
              <AlertDescription className="space-y-2">
                <p className="font-medium text-foreground">
                  {t("editor.completeDirtyNotice", { count: unsavedCount })}
                </p>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                  {dirtyExercises.map((exercise) => (
                    <li key={exercise.plannedEntryId}>
                      {exercise.position}.{" "}
                      {localizedExerciseName(exercise, locale)}
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
            <p className="text-muted-foreground">
              {t("editor.completeDirtyExplain")}
            </p>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="primary"
                className="min-h-12"
                disabled={busy}
                onClick={closeDialog}
              >
                {t("editor.returnToEditor")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-12"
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
          <div className="space-y-4">
            <p className="rounded-lg border border-border bg-surface-raised px-3.5 py-2.5 font-mono text-xs text-foreground tabular-nums">
              {t("editor.completeReadinessSummary", {
                completed: readiness.completedCount,
                skipped: readiness.skippedCount,
                pending: readiness.pendingCount,
              })}
            </p>
            {completeBlockedByPending && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>
                  {t("errors.unresolvedSets")}
                </AlertDescription>
              </Alert>
            )}
            {completeBlockedByNoCompleted && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>
                  {t("errors.noCompletedSets")}
                </AlertDescription>
              </Alert>
            )}
            {needsSkippedAck && (
              <div className="space-y-2.5 rounded-lg border border-warning/40 bg-surface-raised p-3.5">
                <p className="text-muted-foreground">
                  {t("editor.completeSkippedNotice", {
                    count: readiness.skippedCount,
                  })}
                </p>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 text-foreground">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-primary"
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
                className="min-h-12"
                disabled={busy}
                onClick={closeDialog}
              >
                {t("editor.returnToEditor")}
              </Button>
              <Button
                type="button"
                variant="primary"
                className="min-h-12"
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

      {/* Matte Elevated Cancel Workout Dialog */}
      <AlertDialogPanel
        open={dialogMode === "cancel"}
        titleId="workout-cancel-dialog-title"
        descriptionId="workout-cancel-dialog-desc"
        title={t("editor.cancelDialogTitle")}
        busy={busy}
        triggerRef={activeDialogTriggerRef}
        onClose={closeDialog}
      >
        <p className="text-muted-foreground">
          {t("editor.cancelDialogDescription")}
        </p>
        {unsavedCount > 0 && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>
              {t("editor.cancelDirtyWarning", { count: unsavedCount })}
            </AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-12"
            disabled={busy}
            onClick={closeDialog}
          >
            {t("editor.returnToEditor")}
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
