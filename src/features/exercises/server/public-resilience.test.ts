import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/db/client";
import {
  publicExercise,
  publicExercises,
  publicTaxonomy,
} from "@/features/exercises/server/service";

function makeFailingDatabase(error: unknown): Database {
  return {
    transaction: vi.fn(async () => {
      throw error;
    }),
    select: vi.fn(() => {
      throw error;
    }),
  } as unknown as Database;
}

describe("public exercises service DB error resilience", () => {
  const connRefused = Object.assign(
    new Error(
      "connect ECONNREFUSED 127.0.0.1:5432 SELECT * FROM exercise WHERE status = 'published'",
    ),
    { code: "ECONNREFUSED" },
  );

  it("returns DEPENDENCY_UNAVAILABLE from publicExercises on DB failure without leaking raw details", async () => {
    const db = makeFailingDatabase(connRefused);
    const result = await publicExercises(db, "en", {});

    expect(result).toEqual({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("ECONNREFUSED");
    expect(serialized).not.toContain("127.0.0.1");
    expect(serialized).not.toContain("5432");
    expect(serialized).not.toContain("SELECT");
  });

  it("returns DEPENDENCY_UNAVAILABLE from publicExercise on DB failure without leaking raw details", async () => {
    const db = makeFailingDatabase(connRefused);
    const result = await publicExercise(db, "az", "back-squat");

    expect(result).toEqual({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("ECONNREFUSED");
    expect(serialized).not.toContain("5432");
    expect(serialized).not.toContain("SELECT");
  });

  it("returns DEPENDENCY_UNAVAILABLE from publicTaxonomy on DB failure without leaking raw details", async () => {
    const db = makeFailingDatabase(connRefused);
    const result = await publicTaxonomy(db, "az");

    expect(result).toEqual({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("ECONNREFUSED");
    expect(serialized).not.toContain("5432");
  });

  it("keeps invalid and missing slugs strictly distinct as NOT_FOUND", async () => {
    const invalidDb = makeFailingDatabase(connRefused);
    expect(await publicExercise(invalidDb, "en", "INVALID SLUG!")).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });

    const emptyDb = {
      transaction: vi.fn(async () => null),
    } as unknown as Database;
    expect(await publicExercise(emptyDb, "en", "missing-exercise")).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});
