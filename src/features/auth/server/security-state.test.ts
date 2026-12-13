import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Actor } from "@/lib/identity";

const mocks = vi.hoisted(() => ({
  currentActor: vi.fn(),
}));

vi.mock("@/server/auth/runtime", () => ({
  currentActor: mocks.currentActor,
}));

import { optionalPublicActor } from "@/features/auth/server/security-state";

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

describe("optionalPublicActor session-cookie gating", () => {
  beforeEach(() => {
    mocks.currentActor.mockReset();
  });

  it("short-circuits without querying auth/DB when no cookie header exists", async () => {
    await expect(optionalPublicActor(new Headers())).resolves.toBeNull();
    expect(mocks.currentActor).not.toHaveBeenCalled();
  });

  it.each([
    ["locale cookie only", "APEXPRO_LOCALE=az"],
    [
      "locale and transition cookies only",
      "APEXPRO_LOCALE=en; apexpro-auth-change=1",
    ],
    [
      "cleared empty session cookie",
      "APEXPRO_LOCALE=az; better-auth.session_token=",
    ],
    [
      "unrelated suffix-matching cookie name",
      "fake-better-auth.session_token=abc123",
    ],
  ])(
    "short-circuits without querying auth/DB for %s",
    async (_label, cookie) => {
      await expect(
        optionalPublicActor(new Headers({ cookie })),
      ).resolves.toBeNull();
      expect(mocks.currentActor).not.toHaveBeenCalled();
    },
  );

  it("invokes currentActor when better-auth.session_token is present", async () => {
    mocks.currentActor.mockResolvedValueOnce(sampleActor);
    const headers = new Headers({
      cookie: "APEXPRO_LOCALE=az; better-auth.session_token=signed.token",
    });

    await expect(optionalPublicActor(headers)).resolves.toEqual(sampleActor);
    expect(mocks.currentActor).toHaveBeenCalledTimes(1);
    expect(mocks.currentActor).toHaveBeenCalledWith(headers);
  });

  it("invokes currentActor when __Secure-better-auth.session_token is present", async () => {
    mocks.currentActor.mockResolvedValueOnce(sampleActor);
    const headers = new Headers({
      cookie: "__Secure-better-auth.session_token=signed.token",
    });

    await expect(optionalPublicActor(headers)).resolves.toEqual(sampleActor);
    expect(mocks.currentActor).toHaveBeenCalledTimes(1);
  });

  it("degrades safely to null if currentActor throws", async () => {
    mocks.currentActor.mockRejectedValueOnce(new Error("DB offline"));
    const headers = new Headers({
      cookie: "better-auth.session_token=signed.token",
    });

    await expect(optionalPublicActor(headers)).resolves.toBeNull();
    expect(mocks.currentActor).toHaveBeenCalledTimes(1);
  });
});
