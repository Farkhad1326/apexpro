import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@/db/client";
import type { Actor } from "@/lib/identity";
import {
  WORKOUT_HISTORY_PAGE_SIZE,
  decodeWorkoutHistoryCursor,
  encodeWorkoutHistoryCursor,
  type ActiveWorkoutSummary,
  type WorkoutHistoryItem,
} from "@/features/workouts/domain/contracts";

const mocks = vi.hoisted(() => ({
  resolveActor: vi.fn(),
  matchesRenderContext: vi.fn(),
  lockIdentity: vi.fn(),
  databaseNow: vi.fn(),
  workoutHistory: vi.fn(),
  activeWorkoutSummary: vi.fn(),
  logSecurity: vi.fn(),
}));

vi.mock("@/server/auth/actor", () => ({ resolveActor: mocks.resolveActor }));
vi.mock("@/server/auth/render-context", () => ({
  matchesRenderContext: mocks.matchesRenderContext,
}));
vi.mock("@/server/identity/repository", () => ({
  lockIdentity: mocks.lockIdentity,
}));
vi.mock("@/server/logging/security", () => ({
  logSecurity: mocks.logSecurity,
}));
vi.mock("@/features/workouts/server/repository", async () => {
  const actual = await vi.importActual<
    typeof import("@/features/workouts/server/repository")
  >("@/features/workouts/server/repository");
  return {
    ...actual,
    databaseNow: mocks.databaseNow,
    workoutHistory: mocks.workoutHistory,
    activeWorkoutSummary: mocks.activeWorkoutSummary,
  };
});

import { readWorkoutHistory } from "@/features/workouts/server/service";

const owner = {
  userId: randomUUID(),
  sessionId: "auth-session",
} as Actor;
const context = "a".repeat(64);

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

describe("workout history cursor encoding & microsecond precision", () => {
  it("preserves exact 6-digit UTC microseconds across encode/decode round-trip", () => {
    const id = randomUUID();
    const cursor = {
      startedAtUs: "2026-10-25T10:15:30.987654Z",
      id,
    };
    const encoded = encodeWorkoutHistoryCursor(cursor);
    expect(decodeWorkoutHistoryCursor(encoded)).toEqual(cursor);

    // Distinct sub-millisecond timestamps with identical millisecond prefix remain distinct
    const sibling = encodeWorkoutHistoryCursor({
      startedAtUs: "2026-10-25T10:15:30.987653Z",
      id,
    });
    expect(sibling).not.toBe(encoded);
    expect(decodeWorkoutHistoryCursor(sibling)?.startedAtUs).toBe(
      "2026-10-25T10:15:30.987653Z",
    );
  });

  it("rejects malformed, non-canonical, invalid-date, non-UUID, and extra-property cursors", () => {
    const validId = randomUUID();
    const invalidRaw = [
      "",
      "short",
      "not!valid!base64url!characters",
      Buffer.from("not-json", "utf8").toString("base64url"),
      Buffer.from(
        JSON.stringify({ s: "2026-10-25T10:15:30.000Z", i: validId }),
        "utf8",
      ).toString("base64url"), // 3 digits instead of 6 microseconds
      Buffer.from(
        JSON.stringify({ s: "2026-02-31T10:15:30.000000Z", i: validId }),
        "utf8",
      ).toString("base64url"), // invalid calendar day
      Buffer.from(
        JSON.stringify({ s: "2026-10-25T10:15:30.000000Z", i: "not-a-uuid" }),
        "utf8",
      ).toString("base64url"),
      Buffer.from(
        JSON.stringify({
          s: "2026-10-25T10:15:30.000000Z",
          i: validId,
          extra: true,
        }),
        "utf8",
      ).toString("base64url"),
      Buffer.from(
        `  ${JSON.stringify({ s: "2026-10-25T10:15:30.000000Z", i: validId })}  `,
        "utf8",
      ).toString("base64url"), // non-canonical whitespace
    ];
    for (const raw of invalidRaw) {
      expect(decodeWorkoutHistoryCursor(raw)).toBeNull();
    }
  });
});

describe("readWorkoutHistory", () => {
  it("returns owner-scoped history page, active summary, fixed page size 20, and structured ok security log", async () => {
    const item: WorkoutHistoryItem = {
      id: randomUUID(),
      state: "COMPLETED",
      startedAt: "2026-10-25T10:00:00.123456Z",
      endedAt: "2026-10-25T10:45:00.654321Z",
      programTitle: "Frozen Strength Block",
      dayName: "Upper Day",
      dayNameAz: "Yuxarı Gün",
      completedSetsCount: 6,
      skippedSetsCount: 1,
      pendingSetsCount: 0,
      totalSetsCount: 7,
    };
    const active: ActiveWorkoutSummary = {
      id: randomUUID(),
      version: 2,
      state: "IN_PROGRESS",
      startedAt: "2026-10-26T09:00:00.000001Z",
      programTitle: "Frozen Strength Block",
      dayName: "Lower Day",
      dayNameAz: "Aşağı Gün",
      completedSetsCount: 2,
      skippedSetsCount: 0,
      pendingSetsCount: 4,
      totalSetsCount: 6,
    };
    const nextCursor = encodeWorkoutHistoryCursor({
      startedAtUs: item.startedAt,
      id: item.id,
    });
    mocks.workoutHistory.mockResolvedValue({ items: [item], nextCursor });
    mocks.activeWorkoutSummary.mockResolvedValue(active);

    const result = await readWorkoutHistory(fakeDb(), owner, { context });
    expect(result).toEqual({
      ok: true,
      data: {
        items: [item],
        nextCursor,
        activeWorkout: active,
      },
    });
    expect(mocks.lockIdentity).toHaveBeenCalledWith({}, owner.userId);
    expect(mocks.workoutHistory).toHaveBeenCalledWith(
      {},
      owner.userId,
      null,
      WORKOUT_HISTORY_PAGE_SIZE,
    );
    expect(mocks.activeWorkoutSummary).toHaveBeenCalledWith({}, owner.userId);
    expect(mocks.logSecurity).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "workouts.history",
        status: "ok",
      }),
    );
  });

  it("passes decoded microsecond cursor to repository and rejects malformed cursors with VALIDATION_FAILED", async () => {
    const id = randomUUID();
    const cursor = encodeWorkoutHistoryCursor({
      startedAtUs: "2026-10-25T10:00:00.123456Z",
      id,
    });
    mocks.workoutHistory.mockResolvedValue({ items: [], nextCursor: null });
    mocks.activeWorkoutSummary.mockResolvedValue(null);

    const ok = await readWorkoutHistory(fakeDb(), owner, { context, cursor });
    expect(ok).toEqual({
      ok: true,
      data: { items: [], nextCursor: null, activeWorkout: null },
    });
    expect(mocks.workoutHistory).toHaveBeenCalledWith(
      {},
      owner.userId,
      { startedAtUs: "2026-10-25T10:00:00.123456Z", id },
      20,
    );

    const bad = await readWorkoutHistory(fakeDb(), owner, {
      context,
      cursor: Buffer.from('{"s":"bad","i":"bad"}', "utf8").toString(
        "base64url",
      ),
    });
    expect(bad).toEqual({ ok: false, error: { code: "VALIDATION_FAILED" } });
  });

  it("rejects unauthenticated and stale-context callers before querying history", async () => {
    expect(await readWorkoutHistory(fakeDb(), null, { context })).toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });

    mocks.matchesRenderContext.mockReturnValueOnce(false);
    expect(await readWorkoutHistory(fakeDb(), owner, { context })).toEqual({
      ok: false,
      error: {
        code: "CONFLICT",
        fieldErrors: { staleContext: ["conflict"] },
      },
    });
    expect(mocks.workoutHistory).not.toHaveBeenCalled();
  });
});
