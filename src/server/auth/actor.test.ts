import { describe, expect, it, vi } from "vitest";
import type { Actor } from "@/lib/identity";
import { resolveActorResult } from "@/server/auth/actor";

const sampleActor: Actor = {
  userId: "00000000-0000-4000-8000-000000000001",
  sessionId: "00000000-0000-4000-8000-000000000002",
  roles: ["USER"],
  permissions: [],
  status: "ACTIVE",
  emailVerified: true,
  authenticatedAt: new Date("2026-01-01T00:00:00.000Z"),
  mfaVerifiedAt: null,
};

describe("resolveActorResult", () => {
  it("returns ok with the resolved actor when lookup succeeds", async () => {
    const result = await resolveActorResult(async () => sampleActor);
    expect(result).toEqual({ ok: true, actor: sampleActor });
  });

  it("returns ok with null actor when no active session exists", async () => {
    const result = await resolveActorResult(async () => null);
    expect(result).toEqual({ ok: true, actor: null });
  });

  it("fails closed to DEPENDENCY_UNAVAILABLE on database connection errors without leaking details", async () => {
    const dbError = Object.assign(
      new Error("connect ECONNREFUSED 127.0.0.1:5432 SELECT * FROM auth_user"),
      { code: "ECONNREFUSED" },
    );
    const lookup = vi.fn(async () => {
      throw dbError;
    });

    const result = await resolveActorResult(lookup);
    expect(result).toEqual({ ok: false, code: "DEPENDENCY_UNAVAILABLE" });
    expect("actor" in result).toBe(false);
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("ECONNREFUSED");
    expect(serialized).not.toContain("127.0.0.1");
    expect(serialized).not.toContain("5432");
    expect(serialized).not.toContain("auth_user");
  });

  it("fails closed on non-Error thrown values", async () => {
    const result = await resolveActorResult(async () => {
      throw "unexpected pool shutdown";
    });
    expect(result).toEqual({ ok: false, code: "DEPENDENCY_UNAVAILABLE" });
  });
});
