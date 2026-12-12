import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { emptyPrescription } from "@/features/programs/domain/contracts";
import type {
  SaveWorkoutResult,
  TerminalWorkoutResult,
  WorkoutView,
} from "@/features/workouts/domain/contracts";
import {
  anyDraftDirty,
  createWorkoutEditorController,
  dirtyEntryIds,
  exerciseDraftSets,
  initialDraftForExercise,
  validateAndSerializeExercise,
  type EditorDependencies,
  type EditorResult,
  type WorkoutExercise,
} from "@/features/workouts/ui/editor-controller";
import { workoutCompletionReadiness } from "@/features/workouts/ui/workout-presentation";

function makeExercise(
  overrides: Partial<WorkoutExercise> = {},
): WorkoutExercise {
  const tracking = overrides.tracking ?? "load_reps";
  return {
    plannedEntryId: randomUUID(),
    position: 1,
    exerciseId: randomUUID(),
    exerciseVersion: 1,
    names: { az: "Hərəkət", en: "Exercise" },
    tracking,
    planned: {
      ...emptyPrescription(),
      sets: 2,
      repsMin: 8,
      repsMax: 10,
      load: 60,
      loadUnit: "lb",
      restSeconds: 90,
      targetRir: 2,
    },
    sets: [
      {
        setOrdinal: 1,
        status: "PENDING",
        reps: null,
        load: null,
        assistance: null,
        loadUnit: null,
        durationSeconds: null,
        distanceMeters: null,
        updatedAt: "2026-10-25T10:00:00.000Z",
      },
      {
        setOrdinal: 2,
        status: "PENDING",
        reps: null,
        load: null,
        assistance: null,
        loadUnit: null,
        durationSeconds: null,
        distanceMeters: null,
        updatedAt: "2026-10-25T10:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

function makeWorkout(overrides: Partial<WorkoutView> = {}): WorkoutView {
  const ex1 = makeExercise({
    position: 1,
    tracking: "load_reps",
    names: { az: "Ştanqla sinədən sıxma", en: "Barbell Bench Press" },
  });
  const ex2 = makeExercise({
    position: 2,
    tracking: "distance_duration",
    names: { az: "Qaçış", en: "Run" },
    planned: {
      ...emptyPrescription(),
      sets: 1,
      distanceMeters: 400,
      durationSeconds: 90,
    },
    sets: [
      {
        setOrdinal: 1,
        status: "PENDING",
        reps: null,
        load: null,
        assistance: null,
        loadUnit: null,
        durationSeconds: null,
        distanceMeters: null,
        updatedAt: "2026-10-25T10:00:00.000Z",
      },
    ],
  });
  return {
    id: randomUUID(),
    version: 1,
    state: "IN_PROGRESS",
    programId: randomUUID(),
    revisionId: randomUUID(),
    dayId: randomUUID(),
    title: "Push & Conditioning",
    dayName: "Day 1",
    dayNameAz: "Gün 1",
    startedAt: "2026-10-25T10:00:00.000Z",
    updatedAt: "2026-10-25T10:00:00.000Z",
    endedAt: null,
    skippedSetsAcknowledged: false,
    exercises: [ex1, ex2],
    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function fixture(overrides: Partial<EditorDependencies> = {}) {
  const initialWorkout = overrides.initialWorkout ?? makeWorkout();
  const deps: EditorDependencies = {
    context: "a".repeat(64),
    initialWorkout,
    issueSave: vi.fn<EditorDependencies["issueSave"]>(async () => ({
      ok: true,
      data: { ticket: "save-ticket-1" },
    })),
    saveExercise: vi.fn<EditorDependencies["saveExercise"]>(async () => ({
      ok: true,
      data: {
        session: {
          id: initialWorkout.id,
          version: initialWorkout.version + 1,
          state: "IN_PROGRESS",
        },
        resultVersion: initialWorkout.version + 1,
        replayed: false,
      },
    })),
    issueComplete: vi.fn<EditorDependencies["issueComplete"]>(async () => ({
      ok: true,
      data: { ticket: "complete-ticket-1" },
    })),
    completeWorkout: vi.fn<EditorDependencies["completeWorkout"]>(async () => ({
      ok: true,
      data: {
        session: {
          id: initialWorkout.id,
          version: initialWorkout.version + 1,
          state: "COMPLETED",
        },
        resultVersion: initialWorkout.version + 1,
        replayed: false,
      },
    })),
    issueCancel: vi.fn<EditorDependencies["issueCancel"]>(async () => ({
      ok: true,
      data: { ticket: "cancel-ticket-1" },
    })),
    cancelWorkout: vi.fn<EditorDependencies["cancelWorkout"]>(async () => ({
      ok: true,
      data: {
        session: {
          id: initialWorkout.id,
          version: initialWorkout.version + 1,
          state: "CANCELLED",
        },
        resultVersion: initialWorkout.version + 1,
        replayed: false,
      },
    })),
    loadView: vi.fn<EditorDependencies["loadView"]>(async () => ({
      ok: true,
      data: initialWorkout,
    })),
    livenessKey: () => "auth-1",
    authKey: () => "auth-1",
    canReveal: () => true,
    ...overrides,
  };
  return {
    deps,
    controller: createWorkoutEditorController(deps),
  };
}

describe("workout editor controller", () => {
  it("initializes PENDING sets with empty actual inputs (never prefilled from planned) and COMPLETED sets from server", () => {
    const ex = makeExercise({
      tracking: "load_reps",
      planned: {
        ...emptyPrescription(),
        sets: 2,
        repsMin: 8,
        repsMax: 10,
        load: 80,
        loadUnit: "lb",
      },
      sets: [
        {
          setOrdinal: 1,
          status: "PENDING",
          reps: null,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: null,
          distanceMeters: null,
          updatedAt: "2026-10-25T10:00:00.000Z",
        },
        {
          setOrdinal: 2,
          status: "COMPLETED",
          reps: 8,
          load: "75.5",
          assistance: null,
          loadUnit: "kg",
          durationSeconds: null,
          distanceMeters: null,
          updatedAt: "2026-10-25T10:02:00.000Z",
        },
      ],
    });
    const drafts = initialDraftForExercise(ex);
    expect(drafts[0]).toEqual({
      setOrdinal: 1,
      status: "PENDING",
      reps: "",
      load: "",
      assistance: "",
      loadUnit: "lb",
      durationSeconds: "",
      distanceMeters: "",
    });
    expect(drafts[1]).toEqual({
      setOrdinal: 2,
      status: "COMPLETED",
      reps: "8",
      load: "75.5",
      assistance: "",
      loadUnit: "kg",
      durationSeconds: "",
      distanceMeters: "",
    });
  });

  it("supports all 5 tracking modes, decimal comma/dot normalization, explicit zero, and null PENDING/SKIPPED", () => {
    const emptyDraft = {
      setOrdinal: 1,
      status: "COMPLETED" as const,
      reps: "",
      load: "",
      assistance: "",
      loadUnit: "kg" as const,
      durationSeconds: "",
      distanceMeters: "",
    };

    expect(
      validateAndSerializeExercise([{ ...emptyDraft, reps: "0" }], "reps"),
    ).toEqual({
      ok: true,
      sets: [
        {
          setOrdinal: 1,
          status: "COMPLETED",
          reps: 0,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: null,
          distanceMeters: null,
        },
      ],
    });

    expect(
      validateAndSerializeExercise(
        [{ ...emptyDraft, reps: "10", load: "0012,500000", loadUnit: "lb" }],
        "load_reps",
      ),
    ).toEqual({
      ok: true,
      sets: [
        {
          setOrdinal: 1,
          status: "COMPLETED",
          reps: 10,
          load: "12.5",
          assistance: null,
          loadUnit: "lb",
          durationSeconds: null,
          distanceMeters: null,
        },
      ],
    });

    expect(
      validateAndSerializeExercise(
        [{ ...emptyDraft, reps: "0", assistance: "0.000001", loadUnit: "kg" }],
        "assisted_reps",
      ),
    ).toEqual({
      ok: true,
      sets: [
        {
          setOrdinal: 1,
          status: "COMPLETED",
          reps: 0,
          load: null,
          assistance: "0.000001",
          loadUnit: "kg",
          durationSeconds: null,
          distanceMeters: null,
        },
      ],
    });

    expect(
      validateAndSerializeExercise(
        [{ ...emptyDraft, durationSeconds: "0" }],
        "duration",
      ),
    ).toEqual({
      ok: false,
      errors: [{ setOrdinal: 1, fields: ["durationSeconds"] }],
    });

    expect(
      validateAndSerializeExercise(
        [{ ...emptyDraft, durationSeconds: "1", distanceMeters: "0,000" }],
        "distance_duration",
      ),
    ).toEqual({
      ok: true,
      sets: [
        {
          setOrdinal: 1,
          status: "COMPLETED",
          reps: null,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: 1,
          distanceMeters: "0",
        },
      ],
    });

    expect(
      validateAndSerializeExercise(
        [
          { ...emptyDraft, status: "PENDING" },
          {
            ...emptyDraft,
            setOrdinal: 2,
            status: "SKIPPED",
            reps: "10",
            load: "50",
          },
        ],
        "load_reps",
      ),
    ).toEqual({
      ok: true,
      sets: [
        {
          setOrdinal: 1,
          status: "PENDING",
          reps: null,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: null,
          distanceMeters: null,
        },
        {
          setOrdinal: 2,
          status: "SKIPPED",
          reps: null,
          load: null,
          assistance: null,
          loadUnit: null,
          durationSeconds: null,
          distanceMeters: null,
        },
      ],
    });

    expect(
      validateAndSerializeExercise(
        [{ ...emptyDraft, status: "PENDING", reps: "8" }],
        "reps",
      ),
    ).toEqual({
      ok: false,
      errors: [{ setOrdinal: 1, fields: ["pendingHasValues"] }],
    });
  });

  it("handles valid no-op Save without bumping version unexpectedly", async () => {
    const workout = makeWorkout();
    const { controller, deps } = fixture({
      initialWorkout: workout,
      saveExercise: vi.fn<EditorDependencies["saveExercise"]>(async () => ({
        ok: true,
        data: {
          session: { id: workout.id, version: 1, state: "IN_PROGRESS" },
          resultVersion: 1,
          replayed: false,
        },
      })),
    });

    await controller.save();
    expect(deps.issueSave).toHaveBeenCalledExactlyOnceWith({
      context: deps.context,
      sessionId: workout.id,
      plannedEntryId: workout.exercises[0]!.plannedEntryId,
      sessionVersion: 1,
    });
    expect(deps.saveExercise).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().workout.version).toBe(1);
    expect(controller.getSnapshot().lastSavedEntryId).toBe(
      workout.exercises[0]!.plannedEntryId,
    );
    expect(anyDraftDirty(controller.getSnapshot())).toBe(false);
  });

  it("enforces synchronous single-flight lock during Save", async () => {
    const gate = deferred<EditorResult<{ ticket: string }>>();
    const { controller, deps } = fixture({
      issueSave: vi.fn<EditorDependencies["issueSave"]>(() => gate.promise),
    });

    const first = controller.save();
    await controller.save();
    expect(deps.issueSave).toHaveBeenCalledTimes(1);
    gate.resolve({ ok: true, data: { ticket: "ticket-1" } });
    await first;
    expect(deps.saveExercise).toHaveBeenCalledTimes(1);
  });

  it("retains exact issued ticket and canonical sets on lost response and retries without minting a replacement ticket", async () => {
    const workout = makeWorkout();
    const entry = workout.exercises[0]!;
    const saveExercise = vi
      .fn<EditorDependencies["saveExercise"]>()
      .mockRejectedValueOnce(new Error("network drop"))
      .mockResolvedValueOnce({
        ok: true,
        data: {
          session: { id: workout.id, version: 2, state: "IN_PROGRESS" },
          resultVersion: 2,
          replayed: true,
        },
      });
    const refreshed: WorkoutView = {
      ...workout,
      version: 2,
      exercises: [
        {
          ...entry,
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: 8,
              load: "62.5",
              assistance: null,
              loadUnit: "kg",
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
            {
              setOrdinal: 2,
              status: "SKIPPED",
              reps: null,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
          ],
        },
        workout.exercises[1]!,
      ],
    };
    const { controller, deps } = fixture({
      initialWorkout: workout,
      saveExercise,
      loadView: vi.fn<EditorDependencies["loadView"]>(async () => ({
        ok: true,
        data: refreshed,
      })),
    });

    controller.updateSet(entry.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "8",
      load: "62,5",
      loadUnit: "kg",
    });
    controller.updateSet(entry.plannedEntryId, 2, { status: "SKIPPED" });

    await controller.save();
    const uncertain = controller.getSnapshot();
    expect(uncertain.phase).toBe("uncertain");
    expect(uncertain.pendingRetry).not.toBeNull();
    const exactRetry = uncertain.pendingRetry!;

    // Normal save is blocked while pendingRetry exists
    await controller.save();
    expect(deps.issueSave).toHaveBeenCalledTimes(1);

    // Explicit retry sends the EXACT same ticket & sets without minting a new ticket
    await controller.retryPendingSave();
    expect(deps.issueSave).toHaveBeenCalledTimes(1);
    expect(saveExercise).toHaveBeenCalledTimes(2);
    expect(saveExercise).toHaveBeenNthCalledWith(2, {
      context: deps.context,
      ticket: exactRetry.ticket,
      sets: exactRetry.sets,
    });
    expect(deps.loadView).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().pendingRetry).toBeNull();
    expect(controller.getSnapshot().workout.version).toBe(2);
    expect(anyDraftDirty(controller.getSnapshot())).toBe(false);
  });

  it("preserves unsaved drafts on staleVersion, reloads server state, and enters conflict review", async () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    const ex2 = workout.exercises[1]!;
    const serverUpdated: WorkoutView = {
      ...workout,
      version: 4,
      exercises: [
        {
          ...ex1,
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: 6,
              load: "55",
              assistance: null,
              loadUnit: "kg",
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
            ex1.sets[1]!,
          ],
        },
        ex2,
      ],
    };
    const { controller, deps } = fixture({
      initialWorkout: workout,
      saveExercise: vi.fn<EditorDependencies["saveExercise"]>(async () => ({
        ok: false,
        error: {
          code: "CONFLICT",
          fieldErrors: { staleVersion: ["conflict"] },
        },
      })),
      loadView: vi.fn<EditorDependencies["loadView"]>(async () => ({
        ok: true,
        data: serverUpdated,
      })),
    });

    // Make ex2 dirty too, then switch back and edit ex1
    controller.selectExercise(1);
    controller.updateSet(ex2.plannedEntryId, 1, {
      status: "COMPLETED",
      distanceMeters: "400",
      durationSeconds: "85",
    });
    controller.selectExercise(0, true);
    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "10",
      load: "60",
      loadUnit: "kg",
    });

    await controller.save();
    const state = controller.getSnapshot();
    expect(deps.loadView).toHaveBeenCalledTimes(1);
    expect(state.phase).toBe("conflict");
    expect(state.error).toBe("staleVersion");
    expect(state.conflictEntryId).toBe(ex1.plannedEntryId);
    expect(state.workout.version).toBe(4);
    // Both ex1 and ex2 drafts are preserved without overwriting/merging
    expect(exerciseDraftSets(state, ex1)[0]!.reps).toBe("10");
    expect(exerciseDraftSets(state, ex2)[0]!.distanceMeters).toBe("400");

    controller.keepDraftAfterConflict();
    expect(controller.getSnapshot().phase).toBe("editing");
    expect(controller.getSnapshot().conflictEntryId).toBeNull();
    expect(exerciseDraftSets(controller.getSnapshot(), ex1)[0]!.reps).toBe(
      "10",
    );

    controller.discardExerciseDraft(ex1.plannedEntryId);
    const reloadedEx1 = controller.getSnapshot().workout.exercises[0]!;
    expect(
      exerciseDraftSets(controller.getSnapshot(), reloadedEx1)[0]!.reps,
    ).toBe("6");
    expect(controller.getSnapshot().dirtyByEntry[ex2.plannedEntryId]).toBe(
      true,
    );
  });

  it("reconciles ticketExpired and transitions immediately on terminalSession", async () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    const { controller, deps } = fixture({
      initialWorkout: workout,
      saveExercise: vi
        .fn<EditorDependencies["saveExercise"]>()
        .mockResolvedValueOnce({
          ok: false,
          error: {
            code: "CONFLICT",
            fieldErrors: { ticketExpired: ["conflict"] },
          },
        })
        .mockResolvedValueOnce({
          ok: false,
          error: {
            code: "CONFLICT",
            fieldErrors: { terminalSession: ["conflict"] },
          },
        }),
      loadView: vi
        .fn<EditorDependencies["loadView"]>()
        .mockResolvedValueOnce({ ok: true, data: workout })
        .mockResolvedValueOnce({
          ok: true,
          data: {
            ...workout,
            version: 2,
            state: "COMPLETED",
            endedAt: "2026-10-25T10:30:00.000Z",
          },
        }),
    });

    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "10",
      load: "50",
    });

    await controller.save();
    expect(deps.loadView).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().error).toBe("ticketExpired");
    expect(controller.getSnapshot().dirtyByEntry[ex1.plannedEntryId]).toBe(
      true,
    );

    await controller.save();
    expect(controller.getSnapshot().phase).toBe("terminal");
    expect(controller.getSnapshot().workout.state).toBe("COMPLETED");
    expect(anyDraftDirty(controller.getSnapshot())).toBe(false);
  });

  it("prompts Stay vs Continue when switching exercises with unsaved draft and retains draft in memory", () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    const { controller } = fixture({ initialWorkout: workout });

    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "12",
      load: "50",
    });
    controller.selectExercise(1);
    expect(controller.getSnapshot().activeExerciseIndex).toBe(0);
    expect(controller.getSnapshot().pendingNavigation).toEqual({
      targetIndex: 1,
    });

    controller.cancelNavigation();
    expect(controller.getSnapshot().pendingNavigation).toBeNull();
    expect(controller.getSnapshot().activeExerciseIndex).toBe(0);

    controller.selectExercise(1);
    controller.confirmNavigation();
    expect(controller.getSnapshot().pendingNavigation).toBeNull();
    expect(controller.getSnapshot().activeExerciseIndex).toBe(1);
    expect(exerciseDraftSets(controller.getSnapshot(), ex1)[0]!.reps).toBe(
      "12",
    );
  });

  it("conceals and transitions to unavailable while discarding drafts on AC 39 NOT_FOUND revalidation", async () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    const gate = deferred<EditorResult<WorkoutView>>();
    const { controller } = fixture({
      initialWorkout: workout,
      loadView: vi.fn<EditorDependencies["loadView"]>(() => gate.promise),
    });

    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "9",
      load: "50",
    });
    expect(anyDraftDirty(controller.getSnapshot())).toBe(true);

    const revalidating = controller.revalidate();
    expect(controller.getSnapshot().concealed).toBe(true);

    gate.resolve({ ok: false, error: { code: "NOT_FOUND" } });
    await revalidating;

    expect(controller.getSnapshot().concealed).toBe(false);
    expect(controller.getSnapshot().phase).toBe("unavailable");
    expect(anyDraftDirty(controller.getSnapshot())).toBe(false);
    expect(controller.getSnapshot().drafts).toEqual({});
  });

  it("fails closed if auth epoch changes or dependency fails during AC 39 revalidation", async () => {
    const workout = makeWorkout();
    let auth: string | null = "auth-1";
    const { controller } = fixture({
      initialWorkout: workout,
      authKey: () => auth,
      loadView: vi.fn<EditorDependencies["loadView"]>(async () => {
        auth = "auth-2";
        return { ok: true, data: workout };
      }),
    });

    await controller.revalidate();
    expect(controller.getSnapshot().concealed).toBe(true);
    expect(controller.getSnapshot().error).toBe("staleSession");
  });

  it("clears stale pendingRetry when revalidate detects a newer server version on a dirty active exercise and unlocks keepDraftAfterConflict saving", async () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    const newerServer: WorkoutView = {
      ...workout,
      version: 3,
      exercises: [
        {
          ...ex1,
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: 7,
              load: "60",
              assistance: null,
              loadUnit: "kg",
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
            ex1.sets[1]!,
          ],
        },
        workout.exercises[1]!,
      ],
    };
    const issueSave = vi
      .fn<EditorDependencies["issueSave"]>()
      .mockResolvedValueOnce({ ok: true, data: { ticket: "ticket-1" } })
      .mockResolvedValueOnce({ ok: true, data: { ticket: "ticket-2" } });
    const saveExercise = vi
      .fn<EditorDependencies["saveExercise"]>()
      .mockRejectedValueOnce(new Error("network drop"))
      .mockResolvedValueOnce({
        ok: true,
        data: {
          session: { id: workout.id, version: 4, state: "IN_PROGRESS" },
          resultVersion: 4,
          replayed: false,
        },
      });
    const loadView = vi
      .fn<EditorDependencies["loadView"]>()
      .mockResolvedValueOnce({ ok: true, data: newerServer });

    const { controller } = fixture({
      initialWorkout: workout,
      issueSave,
      saveExercise,
      loadView,
    });

    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "9",
      load: "65",
      loadUnit: "kg",
    });

    await controller.save();
    expect(controller.getSnapshot().phase).toBe("uncertain");
    expect(controller.getSnapshot().pendingRetry).not.toBeNull();

    await controller.revalidate();
    const conflictState = controller.getSnapshot();
    expect(conflictState.concealed).toBe(false);
    expect(conflictState.phase).toBe("conflict");
    expect(conflictState.error).toBe("staleVersion");
    expect(conflictState.conflictEntryId).toBe(ex1.plannedEntryId);
    expect(conflictState.pendingRetry).toBeNull();
    expect(conflictState.mustReconcile).toBe(false);
    expect(conflictState.workout.version).toBe(3);

    controller.keepDraftAfterConflict();
    const editingState = controller.getSnapshot();
    expect(editingState.phase).toBe("editing");
    expect(editingState.conflictEntryId).toBeNull();
    expect(editingState.pendingRetry).toBeNull();
    expect(editingState.error).toBeNull();

    // Inputs are unlocked and draft remains editable before saving against v3
    controller.updateSet(ex1.plannedEntryId, 1, { reps: "10" });
    expect(exerciseDraftSets(controller.getSnapshot(), ex1)[0]!.reps).toBe(
      "10",
    );

    await controller.save();
    expect(issueSave).toHaveBeenNthCalledWith(2, {
      context: "a".repeat(64),
      sessionId: workout.id,
      plannedEntryId: ex1.plannedEntryId,
      sessionVersion: 3,
    });
    expect(controller.getSnapshot().phase).toBe("editing");
    expect(controller.getSnapshot().workout.version).toBe(4);
    expect(anyDraftDirty(controller.getSnapshot())).toBe(false);
  });

  it("computes completion readiness strictly from saved sets, honoring explicit zero metrics on COMPLETED sets", () => {
    const workout = makeWorkout({
      exercises: [
        makeExercise({
          tracking: "load_reps",
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: 0,
              load: "0",
              assistance: null,
              loadUnit: "kg",
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
            {
              setOrdinal: 2,
              status: "SKIPPED",
              reps: null,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:06:00.000Z",
            },
          ],
        }),
        makeExercise({
          tracking: "distance_duration",
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: null,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: 30,
              distanceMeters: "0",
              updatedAt: "2026-10-25T10:07:00.000Z",
            },
          ],
        }),
      ],
    });
    expect(workoutCompletionReadiness(workout)).toEqual({
      completedCount: 2,
      skippedCount: 1,
      pendingCount: 0,
      totalCount: 3,
    });
  });

  it("blocks Complete when drafts are dirty until discardAllDrafts() is chosen, never silently saving other exercises", async () => {
    const workout = makeWorkout({
      exercises: [
        makeExercise({
          tracking: "reps",
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: 10,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
          ],
        }),
      ],
    });
    const completedView: WorkoutView = {
      ...workout,
      version: 2,
      state: "COMPLETED",
      endedAt: "2026-10-25T10:30:00.000Z",
    };
    const { controller, deps } = fixture({
      initialWorkout: workout,
      loadView: vi.fn(async () => ({ ok: true as const, data: completedView })),
    });
    const ex = workout.exercises[0]!;
    controller.updateSet(ex.plannedEntryId, 1, { reps: "12" });
    expect(dirtyEntryIds(controller.getSnapshot())).toEqual([
      ex.plannedEntryId,
    ]);

    await controller.complete(false);
    expect(deps.issueSave).not.toHaveBeenCalled();
    expect(deps.issueComplete).not.toHaveBeenCalled();
    expect(controller.getSnapshot().phase).toBe("editing");

    controller.discardAllDrafts();
    expect(anyDraftDirty(controller.getSnapshot())).toBe(false);

    await controller.complete(false);
    expect(deps.issueSave).not.toHaveBeenCalled();
    expect(deps.issueComplete).toHaveBeenCalledExactlyOnceWith({
      context: "a".repeat(64),
      sessionId: workout.id,
      sessionVersion: 1,
      skippedSetsAcknowledged: false,
    });
    expect(deps.completeWorkout).toHaveBeenCalledExactlyOnceWith({
      context: "a".repeat(64),
      ticket: "complete-ticket-1",
      skippedSetsAcknowledged: false,
    });
    expect(controller.getSnapshot().phase).toBe("terminal");
    expect(controller.getSnapshot().workout.state).toBe("COMPLETED");
  });

  it("enforces local Complete readiness gates: PENDING blocks, 0 completed blocks, SKIPPED requires acknowledgement", async () => {
    const pendingWorkout = makeWorkout();
    const { controller: c1, deps: d1 } = fixture({
      initialWorkout: pendingWorkout,
    });
    await c1.complete(false);
    expect(d1.issueComplete).not.toHaveBeenCalled();
    expect(c1.getSnapshot().error).toBe("unresolvedSets");

    const allSkipped = makeWorkout({
      exercises: [
        makeExercise({
          tracking: "reps",
          sets: [
            {
              setOrdinal: 1,
              status: "SKIPPED",
              reps: null,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
          ],
        }),
      ],
    });
    const { controller: c2, deps: d2 } = fixture({
      initialWorkout: allSkipped,
    });
    await c2.complete(true);
    expect(d2.issueComplete).not.toHaveBeenCalled();
    expect(c2.getSnapshot().error).toBe("noCompletedSets");

    const withSkipped = makeWorkout({
      exercises: [
        makeExercise({
          tracking: "reps",
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: 8,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
            {
              setOrdinal: 2,
              status: "SKIPPED",
              reps: null,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:06:00.000Z",
            },
          ],
        }),
      ],
    });
    const completedSkipped: WorkoutView = {
      ...withSkipped,
      version: 2,
      state: "COMPLETED",
      endedAt: "2026-10-25T10:30:00.000Z",
      skippedSetsAcknowledged: true,
    };
    const { controller: c3, deps: d3 } = fixture({
      initialWorkout: withSkipped,
      loadView: vi.fn(async () => ({
        ok: true as const,
        data: completedSkipped,
      })),
    });
    await c3.complete(false);
    expect(d3.issueComplete).not.toHaveBeenCalled();
    expect(c3.getSnapshot().error).toBe("skippedAcknowledgementRequired");

    await c3.complete(true);
    expect(d3.issueComplete).toHaveBeenCalledWith({
      context: "a".repeat(64),
      sessionId: withSkipped.id,
      sessionVersion: 1,
      skippedSetsAcknowledged: true,
    });
    expect(c3.getSnapshot().phase).toBe("terminal");
    expect(c3.getSnapshot().workout.skippedSetsAcknowledged).toBe(true);
  });

  it("preserves exact PendingLifecycleRetry on uncertain Complete (DEPENDENCY_UNAVAILABLE and throw) and retries without minting a new ticket", async () => {
    const workout = makeWorkout({
      exercises: [
        makeExercise({
          tracking: "reps",
          sets: [
            {
              setOrdinal: 1,
              status: "COMPLETED",
              reps: 10,
              load: null,
              assistance: null,
              loadUnit: null,
              durationSeconds: null,
              distanceMeters: null,
              updatedAt: "2026-10-25T10:05:00.000Z",
            },
          ],
        }),
      ],
    });
    const completedView: WorkoutView = {
      ...workout,
      version: 2,
      state: "COMPLETED",
      endedAt: "2026-10-25T10:30:00.000Z",
    };
    const issueComplete = vi.fn<EditorDependencies["issueComplete"]>(
      async () => ({ ok: true, data: { ticket: "exact-complete-ticket" } }),
    );
    const completeWorkout = vi
      .fn<EditorDependencies["completeWorkout"]>()
      .mockResolvedValueOnce({
        ok: false,
        error: { code: "DEPENDENCY_UNAVAILABLE" },
      })
      .mockRejectedValueOnce(new Error("network drop"))
      .mockResolvedValueOnce({
        ok: true,
        data: {
          session: { id: workout.id, version: 2, state: "COMPLETED" },
          resultVersion: 2,
          replayed: true,
        },
      });
    const { controller } = fixture({
      initialWorkout: workout,
      issueComplete,
      completeWorkout,
      loadView: vi.fn(async () => ({ ok: true as const, data: completedView })),
    });

    await controller.complete(false);
    expect(controller.getSnapshot().phase).toBe("uncertain");
    expect(controller.getSnapshot().pendingLifecycleRetry).toEqual({
      operation: "COMPLETE",
      ticket: "exact-complete-ticket",
      skippedSetsAcknowledged: false,
      sessionVersion: 1,
    });

    // First retry throws -> keeps exact ticket
    await controller.retryPendingLifecycle();
    expect(issueComplete).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().phase).toBe("uncertain");
    expect(controller.getSnapshot().pendingLifecycleRetry?.ticket).toBe(
      "exact-complete-ticket",
    );

    // Second retry succeeds -> transitions to terminal without issuing a second ticket
    await controller.retryPendingLifecycle();
    expect(issueComplete).toHaveBeenCalledTimes(1);
    expect(completeWorkout).toHaveBeenCalledTimes(3);
    expect(controller.getSnapshot().phase).toBe("terminal");
    expect(controller.getSnapshot().pendingLifecycleRetry).toBeNull();
  });

  it("clears stale pendingLifecycleRetry on staleVersion and focus revalidate versionChanged while preserving drafts", async () => {
    const workout = makeWorkout();
    const v2Workout: WorkoutView = { ...workout, version: 2 };
    const ex1 = workout.exercises[0]!;
    const cancelWorkout = vi
      .fn<EditorDependencies["cancelWorkout"]>()
      .mockRejectedValueOnce(new Error("lost response"))
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: "CONFLICT",
          fieldErrors: { staleVersion: ["conflict"] },
        },
      });
    const loadView = vi.fn<EditorDependencies["loadView"]>(async () => ({
      ok: true,
      data: v2Workout,
    }));
    const { controller } = fixture({
      initialWorkout: workout,
      cancelWorkout,
      loadView,
    });

    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "8",
      load: "60",
    });

    await controller.cancel();
    expect(controller.getSnapshot().phase).toBe("uncertain");
    expect(controller.getSnapshot().pendingLifecycleRetry).toEqual({
      operation: "CANCEL",
      ticket: "cancel-ticket-1",
      confirmed: true,
      sessionVersion: 1,
    });

    // Focus revalidate detects versionChanged -> preserves drafts and clears pendingLifecycleRetry
    await controller.revalidate();
    const afterRevalidate = controller.getSnapshot();
    expect(afterRevalidate.workout.version).toBe(2);
    expect(afterRevalidate.pendingLifecycleRetry).toBeNull();
    expect(afterRevalidate.phase).toBe("conflict");
    expect(anyDraftDirty(afterRevalidate)).toBe(true);

    // Now test staleVersion returned directly from retryPendingLifecycle
    const { controller: c2 } = fixture({
      initialWorkout: workout,
      cancelWorkout,
      loadView,
    });
    cancelWorkout.mockReset();
    cancelWorkout
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: "CONFLICT",
          fieldErrors: { staleVersion: ["conflict"] },
        },
      });
    await c2.cancel();
    expect(c2.getSnapshot().pendingLifecycleRetry).not.toBeNull();
    await c2.retryPendingLifecycle();
    expect(c2.getSnapshot().pendingLifecycleRetry).toBeNull();
    expect(c2.getSnapshot().workout.version).toBe(2);
    expect(c2.getSnapshot().error).toBe("staleVersion");
  });

  it("cancels with dirty drafts, discards drafts cleanly, and falls back safely to mustReconcile if post-cancel loadView fails", async () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    const { controller, deps } = fixture({
      initialWorkout: workout,
      loadView: vi.fn(async () => ({
        ok: false as const,
        error: { code: "DEPENDENCY_UNAVAILABLE" as const },
      })),
    });

    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "8",
      load: "60",
    });
    expect(anyDraftDirty(controller.getSnapshot())).toBe(true);

    await controller.cancel();
    expect(deps.issueCancel).toHaveBeenCalledWith({
      context: "a".repeat(64),
      sessionId: workout.id,
      sessionVersion: 1,
      confirmed: true,
    });
    expect(anyDraftDirty(controller.getSnapshot())).toBe(false);
    expect(controller.getSnapshot().phase).toBe("error");
    expect(controller.getSnapshot().mustReconcile).toBe(true);
    expect(controller.getSnapshot().pendingLifecycleRetry).toBeNull();
  });

  it("maps lifecycle server errors cleanly and shares synchronous single-flight busy lock with save/reload", async () => {
    const workout = makeWorkout();
    const gate = deferred<EditorResult<{ ticket: string }>>();
    const issueCancel = vi.fn(() => gate.promise);
    const { controller, deps } = fixture({
      initialWorkout: workout,
      issueCancel,
    });

    const first = controller.cancel();
    const second = controller.save();
    const third = controller.reload();
    gate.resolve({
      ok: false,
      error: {
        code: "CONFLICT",
        fieldErrors: { versionExhausted: ["conflict"] },
      },
    });
    await Promise.all([first, second, third]);

    expect(issueCancel).toHaveBeenCalledTimes(1);
    expect(deps.issueSave).not.toHaveBeenCalled();
    expect(deps.loadView).not.toHaveBeenCalled();
    expect(controller.getSnapshot().error).toBe("versionExhausted");
  });

  it("keeps concealed non-terminal revalidating state when hidden-tab revalidate observes a terminal session, then transitions cleanly when visible", async () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    const completedView: WorkoutView = {
      ...workout,
      version: 2,
      state: "COMPLETED",
      endedAt: "2026-10-25T10:30:00.000Z",
    };
    let visible = false;
    const loadView = vi.fn<EditorDependencies["loadView"]>(async () => ({
      ok: true,
      data: completedView,
    }));
    const { controller } = fixture({
      initialWorkout: workout,
      canReveal: () => visible,
      loadView,
    });

    controller.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "10",
      load: "60",
    });

    await controller.revalidate();
    const hiddenSnapshot = controller.getSnapshot();
    expect(hiddenSnapshot.concealed).toBe(true);
    expect(hiddenSnapshot.phase).toBe("revalidating");
    expect(hiddenSnapshot.phase).not.toBe("terminal");
    expect(hiddenSnapshot.workout.state).toBe("IN_PROGRESS");

    visible = true;
    await controller.revalidate();
    const visibleSnapshot = controller.getSnapshot();
    expect(visibleSnapshot.concealed).toBe(false);
    expect(visibleSnapshot.phase).toBe("terminal");
    expect(visibleSnapshot.workout.state).toBe("COMPLETED");
    expect(visibleSnapshot.workout.version).toBe(2);
    expect(anyDraftDirty(visibleSnapshot)).toBe(false);
    expect(loadView).toHaveBeenCalledTimes(2);
  });

  it("clears pendingLifecycleRetry and pendingRetry when current(key) fails with staleSession", async () => {
    const workout = makeWorkout();
    const ex1 = workout.exercises[0]!;
    let liveness: string | null = "auth-1";
    const cancelGate = deferred<EditorResult<TerminalWorkoutResult>>();
    const cancelWorkout = vi
      .fn<EditorDependencies["cancelWorkout"]>()
      .mockRejectedValueOnce(new Error("network drop"))
      .mockReturnValueOnce(cancelGate.promise);
    const { controller } = fixture({
      initialWorkout: workout,
      cancelWorkout,
      livenessKey: () => liveness,
    });

    await controller.cancel();
    expect(controller.getSnapshot().phase).toBe("uncertain");
    expect(controller.getSnapshot().pendingLifecycleRetry).not.toBeNull();

    const retryLifecycle = controller.retryPendingLifecycle();
    liveness = "auth-2";
    cancelGate.resolve({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    await retryLifecycle;

    const afterLifecycleStale = controller.getSnapshot();
    expect(afterLifecycleStale.phase).toBe("error");
    expect(afterLifecycleStale.error).toBe("staleSession");
    expect(afterLifecycleStale.mustReconcile).toBe(true);
    expect(afterLifecycleStale.pendingLifecycleRetry).toBeNull();

    // Also verify pendingRetry is cleared when current(key) fails during save retry
    let saveLiveness: string | null = "auth-1";
    const saveGate = deferred<EditorResult<SaveWorkoutResult>>();
    const saveExercise = vi
      .fn<EditorDependencies["saveExercise"]>()
      .mockRejectedValueOnce(new Error("network drop"))
      .mockReturnValueOnce(saveGate.promise);
    const { controller: c2 } = fixture({
      initialWorkout: workout,
      saveExercise,
      livenessKey: () => saveLiveness,
    });

    c2.updateSet(ex1.plannedEntryId, 1, {
      status: "COMPLETED",
      reps: "8",
      load: "55",
      loadUnit: "kg",
    });
    await c2.save();
    expect(c2.getSnapshot().phase).toBe("uncertain");
    expect(c2.getSnapshot().pendingRetry).not.toBeNull();

    const retrySave = c2.retryPendingSave();
    saveLiveness = "auth-2";
    saveGate.resolve({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    await retrySave;

    const afterSaveStale = c2.getSnapshot();
    expect(afterSaveStale.phase).toBe("error");
    expect(afterSaveStale.error).toBe("staleSession");
    expect(afterSaveStale.mustReconcile).toBe(true);
    expect(afterSaveStale.pendingRetry).toBeNull();
  });
});
