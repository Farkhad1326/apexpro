import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { emptyPrescription } from "@/features/programs/domain/contracts";
import type { WorkoutView } from "@/features/workouts/domain/contracts";
import {
  canDeleteWorkout,
  createWorkoutTerminalController,
  type TerminalDependencies,
  type TerminalResult,
} from "@/features/workouts/ui/terminal-controller";

function makeTerminalWorkout(
  state: WorkoutView["state"] = "COMPLETED",
  overrides: Partial<WorkoutView> = {},
): WorkoutView {
  return {
    id: randomUUID(),
    version: 3,
    state,
    programId: randomUUID(),
    revisionId: randomUUID(),
    dayId: randomUUID(),
    title: "Upper Strength",
    dayName: "Day A",
    dayNameAz: "Gün A",
    startedAt: "2026-10-25T10:00:00.000Z",
    updatedAt: "2026-10-25T10:30:00.000Z",
    endedAt: state === "IN_PROGRESS" ? null : "2026-10-25T10:30:00.000Z",
    skippedSetsAcknowledged: false,
    exercises: [
      {
        plannedEntryId: randomUUID(),
        position: 1,
        exerciseId: randomUUID(),
        exerciseVersion: 1,
        names: { az: "Ştanqla press", en: "Barbell Press" },
        tracking: "reps",
        planned: { ...emptyPrescription(), sets: 1, repsMin: 8, repsMax: 10 },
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
            updatedAt: "2026-10-25T10:15:00.000Z",
          },
        ],
      },
    ],
    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function fixture(overrides: Partial<TerminalDependencies> = {}) {
  const initialWorkout = overrides.initialWorkout ?? makeTerminalWorkout();
  const deps: TerminalDependencies = {
    context: "a".repeat(64),
    initialWorkout,
    issueDelete: vi.fn<TerminalDependencies["issueDelete"]>(async () => ({
      ok: true,
      data: { ticket: "delete-ticket-1" },
    })),
    deleteWorkout: vi.fn<TerminalDependencies["deleteWorkout"]>(async () => ({
      ok: true,
      data: { deleted: true, replayed: false },
    })),
    loadView: vi.fn<TerminalDependencies["loadView"]>(async () => ({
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
    controller: createWorkoutTerminalController(deps),
  };
}

describe("workout terminal controller", () => {
  it("allows Delete strictly for COMPLETED and CANCELLED workouts and blocks IN_PROGRESS", async () => {
    const active = makeTerminalWorkout("IN_PROGRESS");
    expect(canDeleteWorkout(active)).toBe(false);
    expect(canDeleteWorkout(makeTerminalWorkout("COMPLETED"))).toBe(true);
    expect(canDeleteWorkout(makeTerminalWorkout("CANCELLED"))).toBe(true);
    expect(canDeleteWorkout(null)).toBe(false);

    const { controller, deps } = fixture({ initialWorkout: active });
    await controller.deleteSession();
    expect(deps.issueDelete).not.toHaveBeenCalled();
    expect(deps.deleteWorkout).not.toHaveBeenCalled();
    expect(controller.getSnapshot().workout).toEqual(active);
  });

  it.each(["COMPLETED", "CANCELLED"] as const)(
    "deletes %s workout and immediately clears workout to null in state",
    async (state) => {
      const workout = makeTerminalWorkout(state);
      const { controller, deps } = fixture({ initialWorkout: workout });

      await controller.deleteSession();
      expect(deps.issueDelete).toHaveBeenCalledExactlyOnceWith({
        context: "a".repeat(64),
        sessionId: workout.id,
        sessionVersion: 3,
        confirmed: true,
      });
      expect(deps.deleteWorkout).toHaveBeenCalledExactlyOnceWith({
        context: "a".repeat(64),
        ticket: "delete-ticket-1",
        confirmed: true,
      });

      const snapshot = controller.getSnapshot();
      expect(snapshot.phase).toBe("deleted");
      expect(snapshot.workout).toBeNull();
      expect(snapshot.pendingDeleteRetry).toBeNull();
      expect(snapshot.error).toBeNull();
    },
  );

  it("stores exact PendingDeleteRetry on uncertain delete (DEPENDENCY_UNAVAILABLE or throw) and retries without issuing a new ticket", async () => {
    const workout = makeTerminalWorkout("COMPLETED");
    const issueDelete = vi.fn<TerminalDependencies["issueDelete"]>(
      async () => ({
        ok: true,
        data: { ticket: "exact-delete-ticket" },
      }),
    );
    const deleteWorkout = vi
      .fn<TerminalDependencies["deleteWorkout"]>()
      .mockResolvedValueOnce({
        ok: false,
        error: { code: "DEPENDENCY_UNAVAILABLE" },
      })
      .mockRejectedValueOnce(new Error("socket closed"))
      .mockResolvedValueOnce({
        ok: true,
        data: { deleted: true, replayed: true },
      });
    const { controller } = fixture({
      initialWorkout: workout,
      issueDelete,
      deleteWorkout,
    });

    await controller.deleteSession();
    expect(controller.getSnapshot().phase).toBe("uncertain");
    expect(controller.getSnapshot().pendingDeleteRetry).toEqual({
      ticket: "exact-delete-ticket",
      confirmed: true,
      sessionVersion: 3,
    });

    await controller.retryPendingDelete();
    expect(issueDelete).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot().phase).toBe("uncertain");

    await controller.retryPendingDelete();
    expect(issueDelete).toHaveBeenCalledTimes(1);
    expect(deleteWorkout).toHaveBeenCalledTimes(3);
    expect(controller.getSnapshot().phase).toBe("deleted");
    expect(controller.getSnapshot().workout).toBeNull();
  });

  it("enforces AC 39 liveness: conceals during check, fails closed on auth mismatch, clears to unavailable on cross-tab NOT_FOUND", async () => {
    const workout = makeTerminalWorkout("COMPLETED");
    const gate = deferred<TerminalResult<WorkoutView>>();
    let epoch = "auth-1";
    const { controller } = fixture({
      initialWorkout: workout,
      loadView: vi.fn(() => gate.promise),
      authKey: () => epoch,
    });

    const check = controller.revalidate();
    expect(controller.getSnapshot().concealed).toBe(true);
    expect(controller.getSnapshot().phase).toBe("revalidating");

    epoch = "auth-2";
    gate.resolve({ ok: true, data: workout });
    await check;
    expect(controller.getSnapshot().concealed).toBe(true);
    expect(controller.getSnapshot().error).toBe("staleSession");

    // Cross-tab delete -> NOT_FOUND clears workout immediately to null + unavailable
    const { controller: c2 } = fixture({
      initialWorkout: workout,
      loadView: vi.fn(async () => ({
        ok: false as const,
        error: { code: "NOT_FOUND" as const },
      })),
    });
    await c2.revalidate();
    expect(c2.getSnapshot().phase).toBe("unavailable");
    expect(c2.getSnapshot().workout).toBeNull();
    expect(c2.getSnapshot().concealed).toBe(false);
  });

  it("enforces synchronous single-flight busy lock across delete and queued revalidation", async () => {
    const workout = makeTerminalWorkout("CANCELLED");
    const gate = deferred<TerminalResult<{ ticket: string }>>();
    const issueDelete = vi.fn(() => gate.promise);
    const loadView = vi.fn<TerminalDependencies["loadView"]>(async () => ({
      ok: true,
      data: workout,
    }));
    const { controller } = fixture({
      initialWorkout: workout,
      issueDelete,
      loadView,
    });

    const del = controller.deleteSession();
    const overlap = controller.deleteSession();
    const reval = controller.revalidate();
    gate.resolve({
      ok: false,
      error: {
        code: "CONFLICT",
        fieldErrors: { activeSession: ["conflict"] },
      },
    });
    await Promise.all([del, overlap, reval]);

    expect(issueDelete).toHaveBeenCalledTimes(1);
    expect(loadView).toHaveBeenCalledTimes(1);
  });

  it("clears pendingDeleteRetry when current(key) fails with staleSession", async () => {
    const workout = makeTerminalWorkout("COMPLETED");
    let liveness: string | null = "auth-1";
    const gate =
      deferred<TerminalResult<{ deleted: true; replayed: boolean }>>();
    const deleteWorkout = vi
      .fn<TerminalDependencies["deleteWorkout"]>()
      .mockRejectedValueOnce(new Error("socket closed"))
      .mockReturnValueOnce(gate.promise);
    const { controller } = fixture({
      initialWorkout: workout,
      deleteWorkout,
      livenessKey: () => liveness,
    });

    await controller.deleteSession();
    expect(controller.getSnapshot().phase).toBe("uncertain");
    expect(controller.getSnapshot().pendingDeleteRetry).not.toBeNull();

    const retrying = controller.retryPendingDelete();
    liveness = "auth-2";
    gate.resolve({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    await retrying;

    const snapshot = controller.getSnapshot();
    expect(snapshot.phase).toBe("error");
    expect(snapshot.error).toBe("staleSession");
    expect(snapshot.mustReconcile).toBe(true);
    expect(snapshot.pendingDeleteRetry).toBeNull();
  });
});
