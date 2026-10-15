import { randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import type { Database } from "@/db/client";
import type { Actor } from "@/lib/identity";
import { workoutResume } from "@/features/workouts/server/service";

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
  expect(log).toHaveBeenCalledTimes(4);
  for (const [value] of log.mock.calls)
    expect(JSON.parse(value)).toEqual({
      requestId: expect.any(String),
      operation: "workouts.transaction",
      status: "failed",
      category: "dependency",
    });
});
