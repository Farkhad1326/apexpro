import type { Result, AppError } from "@/lib/result";
import type { Tracking } from "@/features/programs/domain/contracts";
import type {
  SaveWorkoutResult,
  TerminalWorkoutResult,
  WorkoutView,
} from "@/features/workouts/domain/contracts";
import {
  decimal,
  validObservation,
  type ExerciseSet,
  type Observation,
} from "@/features/workouts/domain/observations";
import { workoutCompletionReadiness } from "@/features/workouts/ui/workout-presentation";

export type WorkoutExercise = WorkoutView["exercises"][number];

export type DraftSet = Readonly<{
  setOrdinal: number;
  status: "PENDING" | "COMPLETED" | "SKIPPED";
  reps: string;
  load: string;
  assistance: string;
  loadUnit: "kg" | "lb";
  durationSeconds: string;
  distanceMeters: string;
}>;

export type SetFieldErrorKey =
  | "reps"
  | "load"
  | "assistance"
  | "loadUnit"
  | "durationSeconds"
  | "distanceMeters"
  | "pendingHasValues";

export type SetValidationError = Readonly<{
  setOrdinal: number;
  fields: ReadonlyArray<SetFieldErrorKey>;
}>;

export type EditorError =
  | "unauthenticated"
  | "staleSession"
  | "unavailable"
  | "staleVersion"
  | "ticketExpired"
  | "invalidTicket"
  | "terminalSession"
  | "versionExhausted"
  | "requestKeyReused"
  | "unresolvedSets"
  | "noCompletedSets"
  | "skippedAcknowledgementRequired"
  | "confirmationMismatch"
  | "activeSession"
  | "conflict"
  | "validation"
  | "dependency";

export type EditorPhase =
  | "editing"
  | "issuing"
  | "saving"
  | "completing"
  | "cancelling"
  | "revalidating"
  | "uncertain"
  | "conflict"
  | "terminal"
  | "unavailable"
  | "error";

export type PendingRetry = Readonly<{
  plannedEntryId: string;
  ticket: string;
  sets: ReadonlyArray<ExerciseSet>;
}>;

export type PendingLifecycleRetry =
  | Readonly<{
      operation: "COMPLETE";
      ticket: string;
      skippedSetsAcknowledged: boolean;
      sessionVersion: number;
    }>
  | Readonly<{
      operation: "CANCEL";
      ticket: string;
      confirmed: true;
      sessionVersion: number;
    }>;

export type PendingNavigation = Readonly<{
  targetIndex: number;
}>;

export type EditorState = Readonly<{
  workout: WorkoutView;
  phase: EditorPhase;
  concealed: boolean;
  activeExerciseIndex: number;
  drafts: Readonly<Record<string, ReadonlyArray<DraftSet>>>;
  dirtyByEntry: Readonly<Record<string, boolean>>;
  validationErrors: ReadonlyArray<SetValidationError>;
  error: EditorError | null;
  mustReconcile: boolean;
  pendingRetry: PendingRetry | null;
  pendingLifecycleRetry: PendingLifecycleRetry | null;
  conflictEntryId: string | null;
  pendingNavigation: PendingNavigation | null;
  lastSavedEntryId: string | null;
}>;

export type EditorResult<T> =
  Result<T> | Readonly<{ ok: false; error: { code: "STALE_SESSION" } }>;

export type EditorDependencies = {
  context: string;
  initialWorkout: WorkoutView;
  issueSave: (input: {
    context: string;
    sessionId: string;
    plannedEntryId: string;
    sessionVersion: number;
  }) => Promise<EditorResult<{ ticket: string }>>;
  saveExercise: (input: {
    context: string;
    ticket: string;
    sets: ReadonlyArray<ExerciseSet>;
  }) => Promise<EditorResult<SaveWorkoutResult>>;
  issueComplete: (input: {
    context: string;
    sessionId: string;
    sessionVersion: number;
    skippedSetsAcknowledged: boolean;
  }) => Promise<EditorResult<{ ticket: string }>>;
  completeWorkout: (input: {
    context: string;
    ticket: string;
    skippedSetsAcknowledged: boolean;
  }) => Promise<EditorResult<TerminalWorkoutResult>>;
  issueCancel: (input: {
    context: string;
    sessionId: string;
    sessionVersion: number;
    confirmed: true;
  }) => Promise<EditorResult<{ ticket: string }>>;
  cancelWorkout: (input: {
    context: string;
    ticket: string;
    confirmed: true;
  }) => Promise<EditorResult<TerminalWorkoutResult>>;
  loadView: (input: {
    context: string;
    sessionId: string;
  }) => Promise<EditorResult<WorkoutView>>;
  /** Local liveness hint for user-triggered actions (null when hidden/invalidated). */
  livenessKey: () => string | null;
  /** Auth epoch token for lifecycle revalidation even while concealed. */
  authKey: () => string | null;
  /** Whether private boundary is currently allowed to reveal content. */
  canReveal: () => boolean;
};

const loadDecimal = decimal(2000);
const distanceDecimal = decimal(1000000);

export function editorError(
  error: AppError | { code: "STALE_SESSION" },
): EditorError {
  if (error.code === "STALE_SESSION") return "staleSession";
  if (error.code === "UNAUTHENTICATED") return "unauthenticated";
  if (error.code === "NOT_FOUND" || error.code === "FORBIDDEN")
    return "unavailable";
  if ("fieldErrors" in error) {
    for (const key of [
      "staleContext",
      "staleVersion",
      "ticketExpired",
      "invalidTicket",
      "terminalSession",
      "versionExhausted",
      "requestKeyReused",
      "unresolvedSets",
      "noCompletedSets",
      "skippedAcknowledgementRequired",
      "confirmationMismatch",
      "activeSession",
    ] as const) {
      if (Object.hasOwn(error.fieldErrors ?? {}, key))
        return key === "staleContext" ? "staleSession" : key;
    }
  }
  return error.code === "CONFLICT"
    ? "conflict"
    : error.code === "VALIDATION_FAILED"
      ? "validation"
      : "dependency";
}

export function initialDraftForExercise(
  exercise: WorkoutExercise,
): ReadonlyArray<DraftSet> {
  const defaultUnit = exercise.planned.loadUnit ?? "kg";
  return [...exercise.sets]
    .sort((a, b) => a.setOrdinal - b.setOrdinal)
    .map((set) => {
      if (set.status !== "COMPLETED") {
        return {
          setOrdinal: set.setOrdinal,
          status: set.status,
          reps: "",
          load: "",
          assistance: "",
          loadUnit: defaultUnit,
          durationSeconds: "",
          distanceMeters: "",
        };
      }
      return {
        setOrdinal: set.setOrdinal,
        status: "COMPLETED",
        reps: set.reps !== null ? String(set.reps) : "",
        load: set.load ?? "",
        assistance: set.assistance ?? "",
        loadUnit: set.loadUnit ?? defaultUnit,
        durationSeconds:
          set.durationSeconds !== null ? String(set.durationSeconds) : "",
        distanceMeters: set.distanceMeters ?? "",
      };
    });
}

function activeMetricKeys(
  tracking: Tracking,
): ReadonlyArray<
  "reps" | "load" | "assistance" | "durationSeconds" | "distanceMeters"
> {
  switch (tracking) {
    case "reps":
      return ["reps"];
    case "load_reps":
      return ["reps", "load"];
    case "assisted_reps":
      return ["reps", "assistance"];
    case "duration":
      return ["durationSeconds"];
    case "distance_duration":
      return ["distanceMeters", "durationSeconds"];
  }
}

function parseIntegerRange(
  raw: string,
  min: number,
  max: number,
): number | null {
  const trimmed = raw.trim();
  if (!/^[0-9]+$/.test(trimmed)) return null;
  const big = BigInt(trimmed);
  if (big < BigInt(min) || big > BigInt(max)) return null;
  return Number(big);
}

function comparableField(
  draft: DraftSet,
  key: "reps" | "load" | "assistance" | "durationSeconds" | "distanceMeters",
): string {
  const trimmed = draft[key].trim();
  if (!trimmed) return "";
  if (key === "reps") {
    const parsed = parseIntegerRange(trimmed, 0, 1000);
    return parsed !== null ? String(parsed) : trimmed;
  }
  if (key === "durationSeconds") {
    const parsed = parseIntegerRange(trimmed, 1, 86400);
    return parsed !== null ? String(parsed) : trimmed;
  }
  if (key === "load" || key === "assistance") {
    const parsed = loadDecimal.safeParse(trimmed);
    return parsed.success ? parsed.data : trimmed;
  }
  const parsed = distanceDecimal.safeParse(trimmed);
  return parsed.success ? parsed.data : trimmed;
}

export function isSetDraftDirty(
  tracking: Tracking,
  draft: DraftSet,
  baseline: DraftSet | undefined,
): boolean {
  if (!baseline) return true;
  if (draft.status !== baseline.status) return true;
  if (draft.status === "SKIPPED") return false;
  const keys = activeMetricKeys(tracking);
  if (draft.status === "PENDING") {
    return keys.some((k) => draft[k].trim() !== "");
  }
  const usesUnit = tracking === "load_reps" || tracking === "assisted_reps";
  if (usesUnit && draft.loadUnit !== baseline.loadUnit) return true;
  return keys.some(
    (k) => comparableField(draft, k) !== comparableField(baseline, k),
  );
}

export function isExerciseDraftDirty(
  drafts: ReadonlyArray<DraftSet>,
  exercise: WorkoutExercise,
): boolean {
  const baseline = initialDraftForExercise(exercise);
  if (drafts.length !== baseline.length) return true;
  const baselineByOrdinal = new Map<number, DraftSet>(
    baseline.map((set) => [set.setOrdinal, set]),
  );
  return drafts.some((draft) =>
    isSetDraftDirty(
      exercise.tracking,
      draft,
      baselineByOrdinal.get(draft.setOrdinal),
    ),
  );
}

export function validateAndSerializeExercise(
  drafts: ReadonlyArray<DraftSet>,
  tracking: Tracking,
):
  | { ok: true; sets: ReadonlyArray<ExerciseSet> }
  | { ok: false; errors: ReadonlyArray<SetValidationError> } {
  const ordered = [...drafts].sort((a, b) => a.setOrdinal - b.setOrdinal);
  const errors: SetValidationError[] = [];
  const sets: ExerciseSet[] = [];
  const keys = activeMetricKeys(tracking);

  for (const draft of ordered) {
    if (draft.status !== "COMPLETED") {
      if (
        draft.status === "PENDING" &&
        keys.some((key) => draft[key].trim() !== "")
      ) {
        errors.push({
          setOrdinal: draft.setOrdinal,
          fields: ["pendingHasValues"],
        });
        continue;
      }
      sets.push({
        setOrdinal: draft.setOrdinal,
        status: draft.status,
        reps: null,
        load: null,
        assistance: null,
        loadUnit: null,
        durationSeconds: null,
        distanceMeters: null,
      });
      continue;
    }

    const fields: SetFieldErrorKey[] = [];
    let reps: number | null = null;
    let load: string | null = null;
    let assistance: string | null = null;
    let loadUnit: "kg" | "lb" | null = null;
    let durationSeconds: number | null = null;
    let distanceMeters: string | null = null;

    if (
      tracking === "reps" ||
      tracking === "load_reps" ||
      tracking === "assisted_reps"
    ) {
      reps = parseIntegerRange(draft.reps, 0, 1000);
      if (reps === null) fields.push("reps");
    }
    if (tracking === "load_reps") {
      const parsedLoad = loadDecimal.safeParse(draft.load);
      if (parsedLoad.success) load = parsedLoad.data;
      else fields.push("load");
      loadUnit = draft.loadUnit;
    }
    if (tracking === "assisted_reps") {
      const parsedAssistance = loadDecimal.safeParse(draft.assistance);
      if (parsedAssistance.success) assistance = parsedAssistance.data;
      else fields.push("assistance");
      loadUnit = draft.loadUnit;
    }
    if (tracking === "duration" || tracking === "distance_duration") {
      durationSeconds = parseIntegerRange(draft.durationSeconds, 1, 86400);
      if (durationSeconds === null) fields.push("durationSeconds");
    }
    if (tracking === "distance_duration") {
      const parsedDistance = distanceDecimal.safeParse(draft.distanceMeters);
      if (parsedDistance.success) distanceMeters = parsedDistance.data;
      else fields.push("distanceMeters");
    }

    if (fields.length > 0) {
      errors.push({ setOrdinal: draft.setOrdinal, fields });
      continue;
    }

    const observation: Observation = {
      status: "COMPLETED",
      reps,
      load,
      assistance,
      loadUnit,
      durationSeconds,
      distanceMeters,
    };
    if (!validObservation(observation, tracking)) {
      errors.push({ setOrdinal: draft.setOrdinal, fields: [...keys] });
      continue;
    }
    sets.push({ setOrdinal: draft.setOrdinal, ...observation });
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, sets };
}

export function anyDraftDirty(state: EditorState): boolean {
  return Object.values(state.dirtyByEntry).some(Boolean);
}

export function dirtyEntryIds(state: EditorState): ReadonlyArray<string> {
  return state.workout.exercises
    .filter((exercise) => Boolean(state.dirtyByEntry[exercise.plannedEntryId]))
    .map((exercise) => exercise.plannedEntryId);
}

export function exerciseDraftSets(
  state: EditorState,
  exercise: WorkoutExercise,
): ReadonlyArray<DraftSet> {
  return (
    state.drafts[exercise.plannedEntryId] ?? initialDraftForExercise(exercise)
  );
}

/** Route-local, in-memory-only workout editor controller. */
export function createWorkoutEditorController(deps: EditorDependencies) {
  let state: EditorState = {
    workout: deps.initialWorkout,
    phase: deps.initialWorkout.state === "IN_PROGRESS" ? "editing" : "terminal",
    concealed: false,
    activeExerciseIndex: 0,
    drafts: {},
    dirtyByEntry: {},
    validationErrors: [],
    error: null,
    mustReconcile: false,
    pendingRetry: null,
    pendingLifecycleRetry: null,
    conflictEntryId: null,
    pendingNavigation: null,
    lastSavedEntryId: null,
  };
  let busy = false;
  let revalidateQueued = false;
  const listeners = new Set<() => void>();
  const publish = (next: EditorState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const current = (key: string) => {
    if (deps.livenessKey() === key) return true;
    publish({
      ...state,
      phase: "error",
      error: "staleSession",
      mustReconcile: true,
      pendingRetry: null,
      pendingLifecycleRetry: null,
    });
    return false;
  };
  const run = async (work: (key: string) => Promise<void>) => {
    if (busy) return;
    const key = deps.livenessKey();
    if (key === null) {
      publish({
        ...state,
        phase: "error",
        error: "staleSession",
        mustReconcile: true,
        pendingRetry: null,
        pendingLifecycleRetry: null,
      });
      return;
    }
    busy = true;
    try {
      await work(key);
    } finally {
      busy = false;
      if (revalidateQueued) {
        revalidateQueued = false;
        void revalidate();
      }
    }
  };

  const applyServerView = (
    nextWorkout: WorkoutView,
    options: {
      preserveDrafts: boolean;
      preservePendingRetry?: boolean;
      preservePendingLifecycleRetry?: boolean;
      clearEntryId?: string;
      conflictEntryId?: string | null;
      error?: EditorError | null;
      mustReconcile?: boolean;
      concealed?: boolean;
    },
  ) => {
    if (nextWorkout.state !== "IN_PROGRESS") {
      publish({
        ...state,
        workout: nextWorkout,
        phase: "terminal",
        concealed: options.concealed ?? false,
        drafts: {},
        dirtyByEntry: {},
        validationErrors: [],
        error: null,
        mustReconcile: false,
        pendingRetry: null,
        pendingLifecycleRetry: null,
        conflictEntryId: null,
        pendingNavigation: null,
      });
      return;
    }
    const nextDrafts: Record<string, ReadonlyArray<DraftSet>> = {};
    const nextDirty: Record<string, boolean> = {};
    if (options.preserveDrafts) {
      for (const entry of nextWorkout.exercises) {
        if (entry.plannedEntryId === options.clearEntryId) continue;
        const existing = state.drafts[entry.plannedEntryId];
        if (existing && state.dirtyByEntry[entry.plannedEntryId]) {
          nextDrafts[entry.plannedEntryId] = existing;
          nextDirty[entry.plannedEntryId] = true;
        }
      }
    }
    const boundedIndex = Math.min(
      state.activeExerciseIndex,
      Math.max(0, nextWorkout.exercises.length - 1),
    );
    const conflictId = options.conflictEntryId ?? null;
    const keptRetry =
      !conflictId && options.preservePendingRetry ? state.pendingRetry : null;
    const keptLifecycleRetry =
      !conflictId && options.preservePendingLifecycleRetry
        ? state.pendingLifecycleRetry
        : null;
    const hasPendingRetry = Boolean(keptRetry || keptLifecycleRetry);
    publish({
      ...state,
      workout: nextWorkout,
      phase: conflictId
        ? "conflict"
        : hasPendingRetry
          ? "uncertain"
          : "editing",
      concealed: options.concealed ?? false,
      activeExerciseIndex: boundedIndex,
      drafts: nextDrafts,
      dirtyByEntry: nextDirty,
      validationErrors: [],
      error: conflictId
        ? (options.error ?? null)
        : hasPendingRetry
          ? state.error
          : (options.error ?? null),
      mustReconcile: conflictId
        ? (options.mustReconcile ?? false)
        : hasPendingRetry
          ? state.mustReconcile
          : (options.mustReconcile ?? false),
      pendingRetry: keptRetry,
      pendingLifecycleRetry: keptLifecycleRetry,
      conflictEntryId: conflictId,
      pendingNavigation: null,
    });
  };

  const transitionUnavailable = (concealed = false) => {
    publish({
      ...state,
      phase: "unavailable",
      concealed,
      drafts: {},
      dirtyByEntry: {},
      validationErrors: [],
      error: "unavailable",
      mustReconcile: false,
      pendingRetry: null,
      pendingLifecycleRetry: null,
      conflictEntryId: null,
      pendingNavigation: null,
    });
  };

  const handleServerFailure = async (
    key: string,
    err: AppError | { code: "STALE_SESSION" },
    activeEntryId: string,
  ) => {
    const mapped = editorError(err);
    if (mapped === "unavailable") {
      transitionUnavailable(false);
      return;
    }
    if (mapped === "terminalSession") {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND")
            transitionUnavailable(false);
          else
            publish({
              ...state,
              phase: "error",
              error: editorError(refreshed.error),
              mustReconcile: true,
            });
          return;
        }
        applyServerView(refreshed.data, { preserveDrafts: false });
      } catch {
        if (current(key))
          publish({
            ...state,
            phase: "error",
            error: "dependency",
            mustReconcile: true,
          });
      }
      return;
    }
    if (mapped === "staleVersion") {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND")
            transitionUnavailable(false);
          else
            publish({
              ...state,
              phase: "error",
              error: "staleVersion",
              mustReconcile: true,
            });
          return;
        }
        applyServerView(refreshed.data, {
          preserveDrafts: true,
          conflictEntryId:
            refreshed.data.state === "IN_PROGRESS" ? activeEntryId : null,
          error: refreshed.data.state === "IN_PROGRESS" ? "staleVersion" : null,
          mustReconcile: false,
        });
      } catch {
        if (current(key))
          publish({
            ...state,
            phase: "error",
            error: "staleVersion",
            mustReconcile: true,
          });
      }
      return;
    }
    if (mapped === "ticketExpired" || mapped === "invalidTicket") {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND")
            transitionUnavailable(false);
          else
            publish({
              ...state,
              phase: "error",
              error: mapped,
              mustReconcile: true,
            });
          return;
        }
        applyServerView(refreshed.data, {
          preserveDrafts: true,
          error: refreshed.data.state === "IN_PROGRESS" ? mapped : null,
          mustReconcile: false,
        });
      } catch {
        if (current(key))
          publish({
            ...state,
            phase: "error",
            error: mapped,
            mustReconcile: true,
          });
      }
      return;
    }
    publish({
      ...state,
      phase: "error",
      error: mapped,
      mustReconcile: mapped === "dependency" || mapped === "conflict",
    });
  };

  const applySaveOutcome = async (
    key: string,
    activeEntryId: string,
    sets: ReadonlyArray<ExerciseSet>,
    result: SaveWorkoutResult,
  ) => {
    if (result.session.state !== "IN_PROGRESS") {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (refreshed.ok) {
          applyServerView(refreshed.data, { preserveDrafts: false });
          return;
        }
        if (refreshed.error.code === "NOT_FOUND") {
          transitionUnavailable(false);
          return;
        }
      } catch {
        /* Fall through to terminal reconciliation prompt. */
      }
      publish({
        ...state,
        pendingRetry: null,
        phase: "error",
        error: "terminalSession",
        mustReconcile: true,
      });
      return;
    }
    if (result.replayed || result.session.version !== result.resultVersion) {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND")
            transitionUnavailable(false);
          else
            publish({
              ...state,
              pendingRetry: null,
              phase: "error",
              error: editorError(refreshed.error),
              mustReconcile: true,
            });
          return;
        }
        applyServerView(refreshed.data, {
          preserveDrafts: true,
          clearEntryId: activeEntryId,
        });
        publish({
          ...state,
          pendingRetry: null,
          lastSavedEntryId: activeEntryId,
        });
        return;
      } catch {
        if (current(key))
          publish({
            ...state,
            pendingRetry: null,
            phase: "error",
            error: "dependency",
            mustReconcile: true,
          });
        return;
      }
    }
    const nowIso = state.workout.updatedAt;
    const nextExercises = state.workout.exercises.map((entry) => {
      if (entry.plannedEntryId !== activeEntryId) return entry;
      const updatedMap = new Map(sets.map((s) => [s.setOrdinal, s]));
      return {
        ...entry,
        sets: entry.sets.map((existing) => {
          const nextSet = updatedMap.get(existing.setOrdinal);
          return nextSet
            ? { ...nextSet, updatedAt: existing.updatedAt }
            : existing;
        }),
      };
    });
    const { [activeEntryId]: _removedDraft, ...remainingDrafts } = state.drafts;
    const { [activeEntryId]: _removedDirty, ...remainingDirty } =
      state.dirtyByEntry;
    void _removedDraft;
    void _removedDirty;
    publish({
      ...state,
      workout: {
        ...state.workout,
        version: result.session.version,
        state: result.session.state,
        updatedAt: nowIso,
        exercises: nextExercises,
      },
      phase: "editing",
      drafts: remainingDrafts,
      dirtyByEntry: remainingDirty,
      validationErrors: [],
      error: null,
      mustReconcile: false,
      pendingRetry: null,
      conflictEntryId:
        state.conflictEntryId === activeEntryId ? null : state.conflictEntryId,
      lastSavedEntryId: activeEntryId,
    });
  };

  const revalidate = async () => {
    if (busy) {
      revalidateQueued = true;
      return;
    }
    if (state.phase === "unavailable") return;
    busy = true;
    const auth = deps.authKey();
    publish({
      ...state,
      concealed: true,
      phase: "revalidating",
    });
    try {
      const refreshed = await deps.loadView({
        context: deps.context,
        sessionId: state.workout.id,
      });
      if (deps.authKey() !== auth || auth === null) {
        publish({
          ...state,
          concealed: true,
          phase: "error",
          error: "staleSession",
          mustReconcile: true,
          pendingRetry: null,
          pendingLifecycleRetry: null,
        });
        return;
      }
      if (!refreshed.ok) {
        if (refreshed.error.code === "NOT_FOUND") {
          transitionUnavailable(false);
          return;
        }
        const mapped = editorError(refreshed.error);
        publish({
          ...state,
          concealed: true,
          phase: "error",
          error: mapped,
          mustReconcile: true,
        });
        return;
      }
      if (!deps.canReveal()) {
        publish({
          ...state,
          concealed: true,
          phase: "revalidating",
        });
        return;
      }
      const next = refreshed.data;
      if (next.state !== "IN_PROGRESS") {
        applyServerView(next, { preserveDrafts: false, concealed: false });
        return;
      }
      const active = next.exercises[state.activeExerciseIndex];
      const versionChanged = next.version !== state.workout.version;
      const activeDirty = active
        ? Boolean(state.dirtyByEntry[active.plannedEntryId])
        : false;
      applyServerView(next, {
        preserveDrafts: true,
        preservePendingRetry: !versionChanged,
        preservePendingLifecycleRetry: !versionChanged,
        conflictEntryId:
          versionChanged && activeDirty ? active!.plannedEntryId : null,
        error: versionChanged && activeDirty ? "staleVersion" : null,
        concealed: false,
      });
    } catch {
      publish({
        ...state,
        concealed: true,
        phase: "error",
        error: "dependency",
        mustReconcile: true,
      });
    } finally {
      busy = false;
      if (revalidateQueued) {
        revalidateQueued = false;
        void revalidate();
      }
    }
  };

  const handleLifecycleFailure = async (
    key: string,
    err: AppError | { code: "STALE_SESSION" },
  ) => {
    const mapped = editorError(err);
    if (mapped === "unavailable") {
      transitionUnavailable(false);
      return;
    }
    if (mapped === "terminalSession") {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND")
            transitionUnavailable(false);
          else
            publish({
              ...state,
              pendingLifecycleRetry: null,
              phase: "error",
              error: editorError(refreshed.error),
              mustReconcile: true,
            });
          return;
        }
        applyServerView(refreshed.data, { preserveDrafts: false });
      } catch {
        if (current(key))
          publish({
            ...state,
            pendingLifecycleRetry: null,
            phase: "error",
            error: "dependency",
            mustReconcile: true,
          });
      }
      return;
    }
    if (mapped === "staleVersion") {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND")
            transitionUnavailable(false);
          else
            publish({
              ...state,
              pendingLifecycleRetry: null,
              phase: "error",
              error: "staleVersion",
              mustReconcile: true,
            });
          return;
        }
        const active = refreshed.data.exercises[state.activeExerciseIndex];
        const activeDirty =
          refreshed.data.state === "IN_PROGRESS" &&
          active &&
          state.dirtyByEntry[active.plannedEntryId]
            ? active.plannedEntryId
            : null;
        applyServerView(refreshed.data, {
          preserveDrafts: true,
          preservePendingLifecycleRetry: false,
          conflictEntryId: activeDirty,
          error: refreshed.data.state === "IN_PROGRESS" ? "staleVersion" : null,
          mustReconcile: false,
        });
      } catch {
        if (current(key))
          publish({
            ...state,
            pendingLifecycleRetry: null,
            phase: "error",
            error: "staleVersion",
            mustReconcile: true,
          });
      }
      return;
    }
    if (mapped === "ticketExpired" || mapped === "invalidTicket") {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId: state.workout.id,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND")
            transitionUnavailable(false);
          else
            publish({
              ...state,
              pendingLifecycleRetry: null,
              phase: "error",
              error: mapped,
              mustReconcile: true,
            });
          return;
        }
        applyServerView(refreshed.data, {
          preserveDrafts: true,
          preservePendingLifecycleRetry: false,
          error: refreshed.data.state === "IN_PROGRESS" ? mapped : null,
          mustReconcile: false,
        });
      } catch {
        if (current(key))
          publish({
            ...state,
            pendingLifecycleRetry: null,
            phase: "error",
            error: mapped,
            mustReconcile: true,
          });
      }
      return;
    }
    if (
      mapped === "unresolvedSets" ||
      mapped === "noCompletedSets" ||
      mapped === "skippedAcknowledgementRequired"
    ) {
      publish({
        ...state,
        phase: "editing",
        pendingLifecycleRetry: null,
        error: mapped,
        mustReconcile: false,
      });
      return;
    }
    publish({
      ...state,
      phase: "error",
      pendingLifecycleRetry: null,
      error: mapped,
      mustReconcile:
        mapped === "dependency" ||
        mapped === "conflict" ||
        mapped === "requestKeyReused" ||
        mapped === "staleSession",
    });
  };

  const applyTerminalTransitionOutcome = async (
    key: string,
    _result: TerminalWorkoutResult,
  ) => {
    void _result;
    // Discard all in-memory drafts immediately upon confirmed terminal transition.
    publish({
      ...state,
      drafts: {},
      dirtyByEntry: {},
      validationErrors: [],
      pendingRetry: null,
      pendingLifecycleRetry: null,
      conflictEntryId: null,
      pendingNavigation: null,
    });
    try {
      const refreshed = await deps.loadView({
        context: deps.context,
        sessionId: state.workout.id,
      });
      if (!current(key)) return;
      if (refreshed.ok) {
        applyServerView(refreshed.data, { preserveDrafts: false });
        return;
      }
      if (refreshed.error.code === "NOT_FOUND") {
        transitionUnavailable(false);
        return;
      }
      publish({
        ...state,
        phase: "error",
        error: editorError(refreshed.error),
        mustReconcile: true,
      });
    } catch {
      if (current(key))
        publish({
          ...state,
          phase: "error",
          error: "dependency",
          mustReconcile: true,
        });
    }
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,

    updateSet(
      plannedEntryId: string,
      setOrdinal: number,
      patch: Partial<Omit<DraftSet, "setOrdinal">>,
    ) {
      if (
        busy ||
        state.phase === "unavailable" ||
        state.workout.state !== "IN_PROGRESS" ||
        state.pendingRetry?.plannedEntryId === plannedEntryId ||
        state.pendingLifecycleRetry !== null
      )
        return;
      const exercise = state.workout.exercises.find(
        (e) => e.plannedEntryId === plannedEntryId,
      );
      if (!exercise) return;
      const currentDrafts = exerciseDraftSets(state, exercise);
      const nextDrafts = currentDrafts.map((s) =>
        s.setOrdinal === setOrdinal ? { ...s, ...patch } : s,
      );
      const dirty = isExerciseDraftDirty(nextDrafts, exercise);
      const drafts = { ...state.drafts };
      if (dirty) drafts[plannedEntryId] = nextDrafts;
      else delete drafts[plannedEntryId];
      const dirtyByEntry = { ...state.dirtyByEntry };
      if (dirty) dirtyByEntry[plannedEntryId] = true;
      else delete dirtyByEntry[plannedEntryId];
      publish({
        ...state,
        drafts,
        dirtyByEntry,
        validationErrors: [],
        error: state.error === "validation" ? null : state.error,
        lastSavedEntryId:
          state.lastSavedEntryId === plannedEntryId
            ? null
            : state.lastSavedEntryId,
      });
    },

    selectExercise(targetIndex: number, force = false) {
      if (
        busy ||
        state.phase === "unavailable" ||
        state.workout.state !== "IN_PROGRESS"
      )
        return;
      if (targetIndex < 0 || targetIndex >= state.workout.exercises.length)
        return;
      if (targetIndex === state.activeExerciseIndex) {
        if (state.pendingNavigation)
          publish({ ...state, pendingNavigation: null });
        return;
      }
      const active = state.workout.exercises[state.activeExerciseIndex];
      if (!force && active && state.dirtyByEntry[active.plannedEntryId]) {
        publish({ ...state, pendingNavigation: { targetIndex } });
        return;
      }
      publish({
        ...state,
        activeExerciseIndex: targetIndex,
        pendingNavigation: null,
        validationErrors: [],
        error: state.error === "validation" ? null : state.error,
      });
    },

    confirmNavigation() {
      if (!state.pendingNavigation) return;
      const { targetIndex } = state.pendingNavigation;
      publish({
        ...state,
        activeExerciseIndex: targetIndex,
        pendingNavigation: null,
        validationErrors: [],
        error: state.error === "validation" ? null : state.error,
      });
    },

    cancelNavigation() {
      if (!state.pendingNavigation) return;
      publish({ ...state, pendingNavigation: null });
    },

    keepDraftAfterConflict() {
      if (busy) return;
      publish({
        ...state,
        phase: "editing",
        conflictEntryId: null,
        pendingRetry: null,
        error: null,
      });
    },

    discardExerciseDraft(plannedEntryId: string) {
      if (busy) return;
      const { [plannedEntryId]: _d, ...drafts } = state.drafts;
      const { [plannedEntryId]: _dirty, ...dirtyByEntry } = state.dirtyByEntry;
      void _d;
      void _dirty;
      publish({
        ...state,
        phase: state.pendingLifecycleRetry ? "uncertain" : "editing",
        drafts,
        dirtyByEntry,
        validationErrors: [],
        error: state.pendingLifecycleRetry ? state.error : null,
        conflictEntryId:
          state.conflictEntryId === plannedEntryId
            ? null
            : state.conflictEntryId,
        pendingRetry:
          state.pendingRetry?.plannedEntryId === plannedEntryId
            ? null
            : state.pendingRetry,
      });
    },

    discardAllDrafts() {
      if (busy) return;
      publish({
        ...state,
        phase: state.pendingLifecycleRetry ? "uncertain" : "editing",
        drafts: {},
        dirtyByEntry: {},
        validationErrors: [],
        error: state.pendingLifecycleRetry ? state.error : null,
        conflictEntryId: null,
        pendingNavigation: null,
        pendingRetry: null,
      });
    },

    save: () =>
      run(async (key) => {
        if (
          state.phase === "unavailable" ||
          state.workout.state !== "IN_PROGRESS" ||
          state.pendingRetry ||
          state.pendingLifecycleRetry ||
          state.mustReconcile
        )
          return;
        const active = state.workout.exercises[state.activeExerciseIndex];
        if (!active) return;
        const currentDrafts = exerciseDraftSets(state, active);
        const validated = validateAndSerializeExercise(
          currentDrafts,
          active.tracking,
        );
        if (!validated.ok) {
          publish({
            ...state,
            phase: "editing",
            validationErrors: validated.errors,
            error: "validation",
          });
          return;
        }
        publish({
          ...state,
          phase: "issuing",
          validationErrors: [],
          error: null,
          lastSavedEntryId: null,
        });
        try {
          const issued = await deps.issueSave({
            context: deps.context,
            sessionId: state.workout.id,
            plannedEntryId: active.plannedEntryId,
            sessionVersion: state.workout.version,
          });
          if (!current(key)) return;
          if (!issued.ok) {
            await handleServerFailure(key, issued.error, active.plannedEntryId);
            return;
          }
          const retryPayload: PendingRetry = {
            plannedEntryId: active.plannedEntryId,
            ticket: issued.data.ticket,
            sets: validated.sets,
          };
          publish({
            ...state,
            phase: "saving",
            pendingRetry: retryPayload,
          });
          try {
            const saved = await deps.saveExercise({
              context: deps.context,
              ticket: retryPayload.ticket,
              sets: retryPayload.sets,
            });
            if (!current(key)) return;
            if (!saved.ok) {
              publish({ ...state, pendingRetry: null });
              await handleServerFailure(
                key,
                saved.error,
                active.plannedEntryId,
              );
              return;
            }
            await applySaveOutcome(
              key,
              active.plannedEntryId,
              retryPayload.sets,
              saved.data,
            );
          } catch {
            if (!current(key)) return;
            // Keep the exact issued ticket & canonical sets so user can retry idempotently.
            publish({
              ...state,
              phase: "uncertain",
              pendingRetry: retryPayload,
              error: "dependency",
              mustReconcile: true,
            });
          }
        } catch {
          if (!current(key)) return;
          publish({
            ...state,
            phase: "uncertain",
            error: "dependency",
            mustReconcile: true,
          });
        }
      }),

    retryPendingSave: () =>
      run(async (key) => {
        const pending = state.pendingRetry;
        if (!pending || state.phase === "unavailable") return;
        publish({ ...state, phase: "saving", error: null });
        try {
          const saved = await deps.saveExercise({
            context: deps.context,
            ticket: pending.ticket,
            sets: pending.sets,
          });
          if (!current(key)) return;
          if (!saved.ok) {
            publish({ ...state, pendingRetry: null });
            await handleServerFailure(key, saved.error, pending.plannedEntryId);
            return;
          }
          await applySaveOutcome(
            key,
            pending.plannedEntryId,
            pending.sets,
            saved.data,
          );
        } catch {
          if (!current(key)) return;
          publish({
            ...state,
            phase: "uncertain",
            pendingRetry: pending,
            error: "dependency",
            mustReconcile: true,
          });
        }
      }),

    complete: (skippedSetsAcknowledged: boolean) =>
      run(async (key) => {
        if (
          state.phase === "unavailable" ||
          state.workout.state !== "IN_PROGRESS" ||
          state.pendingRetry ||
          state.pendingLifecycleRetry ||
          state.mustReconcile ||
          anyDraftDirty(state)
        )
          return;
        const readiness = workoutCompletionReadiness(state.workout);
        if (readiness.pendingCount > 0) {
          publish({
            ...state,
            phase: "editing",
            error: "unresolvedSets",
          });
          return;
        }
        if (readiness.completedCount === 0) {
          publish({
            ...state,
            phase: "editing",
            error: "noCompletedSets",
          });
          return;
        }
        if (readiness.skippedCount > 0 && !skippedSetsAcknowledged) {
          publish({
            ...state,
            phase: "editing",
            error: "skippedAcknowledgementRequired",
          });
          return;
        }
        const sessionVersion = state.workout.version;
        publish({
          ...state,
          phase: "completing",
          validationErrors: [],
          error: null,
          lastSavedEntryId: null,
        });
        try {
          const issued = await deps.issueComplete({
            context: deps.context,
            sessionId: state.workout.id,
            sessionVersion,
            skippedSetsAcknowledged,
          });
          if (!current(key)) return;
          if (!issued.ok) {
            await handleLifecycleFailure(key, issued.error);
            return;
          }
          const retryPayload: PendingLifecycleRetry = {
            operation: "COMPLETE",
            ticket: issued.data.ticket,
            skippedSetsAcknowledged,
            sessionVersion,
          };
          publish({
            ...state,
            phase: "completing",
            pendingLifecycleRetry: retryPayload,
          });
          try {
            const completed = await deps.completeWorkout({
              context: deps.context,
              ticket: retryPayload.ticket,
              skippedSetsAcknowledged,
            });
            if (!current(key)) return;
            if (!completed.ok) {
              if (completed.error.code === "DEPENDENCY_UNAVAILABLE") {
                publish({
                  ...state,
                  phase: "uncertain",
                  pendingLifecycleRetry: retryPayload,
                  error: "dependency",
                  mustReconcile: true,
                });
                return;
              }
              publish({ ...state, pendingLifecycleRetry: null });
              await handleLifecycleFailure(key, completed.error);
              return;
            }
            await applyTerminalTransitionOutcome(key, completed.data);
          } catch {
            if (!current(key)) return;
            publish({
              ...state,
              phase: "uncertain",
              pendingLifecycleRetry: retryPayload,
              error: "dependency",
              mustReconcile: true,
            });
          }
        } catch {
          if (!current(key)) return;
          publish({
            ...state,
            phase: "error",
            error: "dependency",
            mustReconcile: true,
          });
        }
      }),

    cancel: () =>
      run(async (key) => {
        if (
          state.phase === "unavailable" ||
          state.workout.state !== "IN_PROGRESS" ||
          state.pendingRetry ||
          state.pendingLifecycleRetry ||
          state.mustReconcile
        )
          return;
        const sessionVersion = state.workout.version;
        publish({
          ...state,
          phase: "cancelling",
          validationErrors: [],
          error: null,
          lastSavedEntryId: null,
        });
        try {
          const issued = await deps.issueCancel({
            context: deps.context,
            sessionId: state.workout.id,
            sessionVersion,
            confirmed: true,
          });
          if (!current(key)) return;
          if (!issued.ok) {
            await handleLifecycleFailure(key, issued.error);
            return;
          }
          const retryPayload: PendingLifecycleRetry = {
            operation: "CANCEL",
            ticket: issued.data.ticket,
            confirmed: true,
            sessionVersion,
          };
          publish({
            ...state,
            phase: "cancelling",
            pendingLifecycleRetry: retryPayload,
          });
          try {
            const cancelled = await deps.cancelWorkout({
              context: deps.context,
              ticket: retryPayload.ticket,
              confirmed: true,
            });
            if (!current(key)) return;
            if (!cancelled.ok) {
              if (cancelled.error.code === "DEPENDENCY_UNAVAILABLE") {
                publish({
                  ...state,
                  phase: "uncertain",
                  pendingLifecycleRetry: retryPayload,
                  error: "dependency",
                  mustReconcile: true,
                });
                return;
              }
              publish({ ...state, pendingLifecycleRetry: null });
              await handleLifecycleFailure(key, cancelled.error);
              return;
            }
            await applyTerminalTransitionOutcome(key, cancelled.data);
          } catch {
            if (!current(key)) return;
            publish({
              ...state,
              phase: "uncertain",
              pendingLifecycleRetry: retryPayload,
              error: "dependency",
              mustReconcile: true,
            });
          }
        } catch {
          if (!current(key)) return;
          publish({
            ...state,
            phase: "error",
            error: "dependency",
            mustReconcile: true,
          });
        }
      }),

    retryPendingLifecycle: () =>
      run(async (key) => {
        const pending = state.pendingLifecycleRetry;
        if (!pending || state.phase === "unavailable") return;
        publish({
          ...state,
          phase: pending.operation === "COMPLETE" ? "completing" : "cancelling",
          error: null,
        });
        try {
          const outcome =
            pending.operation === "COMPLETE"
              ? await deps.completeWorkout({
                  context: deps.context,
                  ticket: pending.ticket,
                  skippedSetsAcknowledged: pending.skippedSetsAcknowledged,
                })
              : await deps.cancelWorkout({
                  context: deps.context,
                  ticket: pending.ticket,
                  confirmed: pending.confirmed,
                });
          if (!current(key)) return;
          if (!outcome.ok) {
            if (outcome.error.code === "DEPENDENCY_UNAVAILABLE") {
              publish({
                ...state,
                phase: "uncertain",
                pendingLifecycleRetry: pending,
                error: "dependency",
                mustReconcile: true,
              });
              return;
            }
            publish({ ...state, pendingLifecycleRetry: null });
            await handleLifecycleFailure(key, outcome.error);
            return;
          }
          await applyTerminalTransitionOutcome(key, outcome.data);
        } catch {
          if (!current(key)) return;
          publish({
            ...state,
            phase: "uncertain",
            pendingLifecycleRetry: pending,
            error: "dependency",
            mustReconcile: true,
          });
        }
      }),

    reload: () =>
      run(async (key) => {
        if (state.phase === "unavailable") return;
        publish({ ...state, phase: "revalidating", error: null });
        try {
          const refreshed = await deps.loadView({
            context: deps.context,
            sessionId: state.workout.id,
          });
          if (!current(key)) return;
          if (!refreshed.ok) {
            if (refreshed.error.code === "NOT_FOUND")
              transitionUnavailable(false);
            else
              publish({
                ...state,
                phase: "error",
                error: editorError(refreshed.error),
                mustReconcile: true,
              });
            return;
          }
          const active = refreshed.data.exercises[state.activeExerciseIndex];
          const conflictId =
            refreshed.data.state === "IN_PROGRESS" &&
            refreshed.data.version !== state.workout.version &&
            active &&
            state.dirtyByEntry[active.plannedEntryId]
              ? active.plannedEntryId
              : null;
          applyServerView(refreshed.data, {
            preserveDrafts: true,
            conflictEntryId: conflictId,
            error: conflictId ? "staleVersion" : null,
            mustReconcile: false,
            concealed: false,
          });
        } catch {
          if (current(key))
            publish({
              ...state,
              phase: "error",
              error: "dependency",
              mustReconcile: true,
            });
        }
      }),

    revalidate,
  };
}
