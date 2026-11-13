import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@/db/client";
import type { Actor } from "@/lib/identity";
import type { WorkoutView } from "@/features/workouts/domain/contracts";

const mocks = vi.hoisted(() => ({
  resolveActor: vi.fn(),
  matchesRenderContext: vi.fn(),
  lockIdentity: vi.fn(),
  databaseNow: vi.fn(),
  ownedWorkout: vi.fn(),
  workoutDetail: vi.fn(),
  workoutView: vi.fn(),
}));

vi.mock("@/server/auth/actor", () => ({ resolveActor: mocks.resolveActor }));
vi.mock("@/server/auth/render-context", () => ({
  matchesRenderContext: mocks.matchesRenderContext,
}));
vi.mock("@/server/identity/repository", () => ({
  lockIdentity: mocks.lockIdentity,
}));
vi.mock("@/features/workouts/server/repository", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/workouts/server/repository")
  >("@/features/workouts/server/repository");
  return {
    ...actual,
    databaseNow: mocks.databaseNow,
    ownedWorkout: mocks.ownedWorkout,
    workoutDetail: mocks.workoutDetail,
    workoutView: mocks.workoutView,
  };
});

import {
  readWorkout,
  readWorkoutView,
} from "@/features/workouts/server/service";

const owner = {
  userId: randomUUID(),
  sessionId: "auth-session",
} as Actor;
const context = "a".repeat(64);
const sessionId = randomUUID();

function sampleView(
  state: WorkoutView["state"],
  overrides: Partial<WorkoutView> = {},
): WorkoutView {
  return {
    id: sessionId,
    version: state === "IN_PROGRESS" ? 1 : 2,
    state,
    programId: randomUUID(),
    revisionId: randomUUID(),
    dayId: randomUUID(),
    title: "Upper Body",
    dayName: "Day A",
    dayNameAz: "Gün A",
    startedAt: "2026-10-25T10:00:00.000Z",
    updatedAt: "2026-10-25T10:20:00.000Z",
    endedAt: state === "IN_PROGRESS" ? null : "2026-10-25T10:20:00.000Z",
    skippedSetsAcknowledged: state === "COMPLETED",
    exercises: [],
    ...overrides,
  };
}

function fakeDb(): Database {
  return {
    transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn({})),
  } as unknown as Database;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.resolveActor.mockResolvedValue(owner);
  mocks.matchesRenderContext.mockReturnValue(true);
  mocks.lockIdentity.mockResolvedValue(undefined);
  mocks.databaseNow.mockResolvedValue(new Date("2026-10-25T10:21:00.000Z"));
});

describe("readWorkoutView", () => {
  it.each(["IN_PROGRESS", "COMPLETED", "CANCELLED"] as const)(
    "returns owned %s workouts including endedAt and skippedSetsAcknowledged",
    async (state) => {
      const view = sampleView(state);
      mocks.ownedWorkout.mockResolvedValue({
        id: sessionId,
        version: view.version,
        state,
      });
      mocks.workoutView.mockResolvedValue(view);

      const result = await readWorkoutView(fakeDb(), owner, {
        context,
        sessionId,
      });
      expect(result).toEqual({ ok: true, data: view });
      expect(mocks.ownedWorkout).toHaveBeenCalledWith(
        {},
        owner.userId,
        sessionId,
      );
      expect(mocks.workoutView).toHaveBeenCalledWith(
        {},
        owner.userId,
        sessionId,
      );
    },
  );

  it("keeps readWorkout rejecting terminal sessions with CONFLICT/terminalSession", async () => {
    mocks.ownedWorkout.mockResolvedValue({
      id: sessionId,
      version: 2,
      state: "COMPLETED",
    });
    const result = await readWorkout(fakeDb(), owner, { context, sessionId });
    expect(result).toEqual({
      ok: false,
      error: {
        code: "CONFLICT",
        fieldErrors: { terminalSession: ["conflict"] },
      },
    });
    expect(mocks.workoutDetail).not.toHaveBeenCalled();
  });

  it("returns NOT_FOUND for missing, foreign, deleted, or uninitialized sessions without leaking ownership", async () => {
    mocks.ownedWorkout.mockResolvedValueOnce(null);
    expect(
      await readWorkoutView(fakeDb(), owner, { context, sessionId }),
    ).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(mocks.workoutView).not.toHaveBeenCalled();

    // Uninitialized session exists in workoutSession (setsInitialized=false), so workoutView returns null
    mocks.ownedWorkout.mockResolvedValueOnce({
      id: sessionId,
      version: 1,
      state: "IN_PROGRESS",
    });
    mocks.workoutView.mockResolvedValueOnce(null);
    expect(
      await readWorkoutView(fakeDb(), owner, { context, sessionId }),
    ).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
  });

  it("rejects malformed inputs, unauthenticated actors, and stale contexts", async () => {
    expect(
      await readWorkoutView(fakeDb(), owner, {
        context,
        sessionId: "not-a-uuid",
      }),
    ).toEqual({ ok: false, error: { code: "VALIDATION_FAILED" } });

    expect(
      await readWorkoutView(fakeDb(), null, { context, sessionId }),
    ).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });

    mocks.matchesRenderContext.mockReturnValueOnce(false);
    expect(
      await readWorkoutView(fakeDb(), owner, { context, sessionId }),
    ).toEqual({
      ok: false,
      error: { code: "CONFLICT", fieldErrors: { staleContext: ["conflict"] } },
    });
  });
});
