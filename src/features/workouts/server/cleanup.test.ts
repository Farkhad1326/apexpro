import { randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import type { Database } from "@/db/client";
import { cleanupWorkoutReceipts } from "@/features/workouts/server/cleanup";

it.each([
  { name: "missing catalog row", rows: [] },
  { name: "missing authorization field", rows: [{}] },
  { name: "unknown authorization", rows: [{ allowed: null }] },
  { name: "denied authorization", rows: [{ allowed: false }] },
  { name: "non-boolean authorization", rows: [{ allowed: "true" }] },
])("does not invoke cleanup for $name", async ({ rows }) => {
  const execute = vi.fn().mockResolvedValue({ rows });
  const db = {
    transaction: vi.fn(async (work) => work({ execute })),
  } as unknown as Database;
  expect(
    await cleanupWorkoutReceipts(db, { ownerId: randomUUID(), batch: 1 }),
  ).toEqual({ ok: false, error: { code: "FORBIDDEN" } });
  // The catalog query runs, but the mutation function is never invoked.
  expect(execute).toHaveBeenCalledTimes(1);
});

it("rejects invalid operational input before opening a transaction", async () => {
  const transaction = vi.fn();
  const db = { transaction } as unknown as Database;
  for (const input of [
    { ownerId: "invalid", batch: 1 },
    { ownerId: randomUUID(), batch: 0 },
    { ownerId: randomUUID(), batch: 1001 },
    { ownerId: randomUUID(), batch: 1.5 },
    { ownerId: randomUUID(), batch: 1, operation: "DELETE" },
  ])
    expect(await cleanupWorkoutReceipts(db, input)).toEqual({
      ok: false,
      error: { code: "VALIDATION_FAILED" },
    });
  expect(transaction).not.toHaveBeenCalled();
});
