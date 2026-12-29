import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/db/client";
import {
  publicProgram,
  publicPrograms,
} from "@/features/programs/server/service";

function makeFailingDatabase(error: unknown): Database {
  return {
    transaction: vi.fn(async () => {
      throw error;
    }),
  } as unknown as Database;
}

describe("public programs service DB error resilience", () => {
  const connRefused = Object.assign(
    new Error(
      "connect ECONNREFUSED 127.0.0.1:5432 SELECT * FROM training_program",
    ),
    { code: "ECONNREFUSED" },
  );

  it("returns DEPENDENCY_UNAVAILABLE from publicPrograms on DB failure without leaking raw details", async () => {
    const db = makeFailingDatabase(connRefused);
    const result = await publicPrograms(db, "az", {});

    expect(result).toEqual({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("ECONNREFUSED");
    expect(serialized).not.toContain("127.0.0.1");
    expect(serialized).not.toContain("5432");
    expect(serialized).not.toContain("training_program");
  });

  it("returns DEPENDENCY_UNAVAILABLE from publicProgram on DB failure without leaking raw details", async () => {
    const db = makeFailingDatabase(connRefused);
    const result = await publicProgram(db, "strength-foundation");

    expect(result).toEqual({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("ECONNREFUSED");
    expect(serialized).not.toContain("5432");
    expect(serialized).not.toContain("training_program");
  });

  it("keeps invalid and missing template slugs strictly distinct as NOT_FOUND", async () => {
    const invalidDb = makeFailingDatabase(connRefused);
    expect(await publicProgram(invalidDb, "INVALID SLUG!")).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });

    const emptyTx = {
      select: () => ({
        from: () => ({
          innerJoin: () => ({
            innerJoin: () => ({
              where: async () => [],
            }),
          }),
        }),
      }),
    };
    const emptyDb = {
      transaction: vi.fn(async (fn: (tx: typeof emptyTx) => Promise<unknown>) =>
        fn(emptyTx),
      ),
    } as unknown as Database;
    expect(await publicProgram(emptyDb, "missing-template")).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});
