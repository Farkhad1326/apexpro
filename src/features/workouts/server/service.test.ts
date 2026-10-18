import { randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import type { Database } from "@/db/client";
import type { Actor } from "@/lib/identity";
import { workoutResume } from "@/features/workouts/server/service";
import { workoutFailure } from "@/features/workouts/server/diagnostics";

afterEach(() => vi.restoreAllMocks());
it("classifies only recognized SQL conflicts and logs a sanitized dependency envelope", async () => {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  for (const [error, expected] of [
    [{ code: "23505", constraint: "workout_one_unfinished" }, "CONFLICT"],
    [{ code: "55P03" }, "CONFLICT"],
    [{ code: "40001" }, "CONFLICT"],
    [{ code: "40P01" }, "CONFLICT"],
    [
      { code: "23505", constraint: "unexpected_private_constraint" },
      "DEPENDENCY_UNAVAILABLE",
    ],
    [{ code: "23503" }, "DEPENDENCY_UNAVAILABLE"],
    [
      {
        code: "23514",
        detail: "private SQL input and authentication evidence",
      },
      "DEPENDENCY_UNAVAILABLE",
    ],
    [new Error("private programming fault"), "DEPENDENCY_UNAVAILABLE"],
  ] as const) {
    const db = {
      transaction: vi.fn().mockRejectedValue({ cause: error }),
    } as unknown as Database;
    expect(
      await workoutResume(db, { userId: randomUUID() } as Actor, {
        context: "a".repeat(64),
      }),
    ).toMatchObject({ ok: false, error: { code: expected } });
  }
  expect(log).toHaveBeenCalledTimes(8);
  const kinds = [
    "unfinished_conflict",
    "lock_unavailable",
    "serialization",
    "deadlock",
    "unique",
    "foreign_key",
    "check",
    "unexpected",
  ];
  for (const [i, [value]] of log.mock.calls.entries())
    expect(JSON.parse(value)).toEqual({
      requestId: expect.any(String),
      operation: "workouts.resume",
      status: i < 4 ? "denied" : "failed",
      category: i === 7 ? "unexpected" : "dependency",
      failureKind: kinds[i],
    });
  const output = JSON.stringify(log.mock.calls);
  expect(output).not.toContain("private");
  expect(output).not.toContain("workout_one_unfinished");
  expect(
    new Set(log.mock.calls.map(([line]) => JSON.parse(line).requestId)).size,
  ).toBe(8);
});

it("correlates verified request retries without copying hostile exception properties", () => {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  const requestId = randomUUID();
  const sensitive =
    "SQL parameters measurements auth-session HMAC signed-ticket";
  for (const code of ["23514", "08006", "42501", "XX000", sensitive]) {
    expect(
      workoutFailure(
        {
          cause: {
            code,
            constraint: sensitive,
            message: sensitive,
            detail: sensitive,
          },
        },
        "workouts.save",
        requestId,
      ),
    ).toEqual({ ok: false, error: { code: "DEPENDENCY_UNAVAILABLE" } });
  }
  expect(log.mock.calls.map(([line]) => JSON.parse(line).failureKind)).toEqual([
    "check",
    "connection",
    "privilege",
    "database",
    "unexpected",
  ]);
  expect(
    log.mock.calls.every(([line]) => JSON.parse(line).requestId === requestId),
  ).toBe(true);
  expect(JSON.stringify(log.mock.calls)).not.toContain(sensitive);
});
