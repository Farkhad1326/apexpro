import { describe, expect, it } from "vitest";
import {
  ownershipScope,
  requireOwnership,
  requirePermission,
  requireRecentAuthentication,
  requireStaffMfa,
  sessionIsUsable,
  absoluteSessionMs,
} from "@/lib/authorization";
import { accountSummary, permissionsFor, type Actor } from "@/lib/identity";

const now = new Date("2026-10-07T08:00:00Z");
const actor: Actor = {
  userId: "owner",
  sessionId: "session",
  roles: ["SUPERADMIN"],
  permissions: permissionsFor(["SUPERADMIN"]),
  status: "ACTIVE",
  emailVerified: true,
  authenticatedAt: now,
  mfaVerifiedAt: null,
};
describe("authorization boundaries", () => {
  it("derives explicit capabilities without a superadmin ownership bypass", () => {
    expect(permissionsFor(["USER"])).toEqual([]);
    expect(permissionsFor(["ADMIN"])).not.toContain("roles.manage");
    expect(permissionsFor(["SUPERADMIN"])).toContain("roles.manage");
    expect(requireOwnership(actor, "someone-else").ok).toBe(false);
    expect(ownershipScope(actor)).toEqual({ ownerId: "owner" });
  });
  it("requires recent second-factor assurance for staff permissions", () => {
    expect(requirePermission(actor, "roles.manage", now).ok).toBe(false);
    expect(
      requirePermission({ ...actor, mfaVerifiedAt: now }, "roles.manage", now)
        .ok,
    ).toBe(true);
    expect(
      requireStaffMfa(
        { ...actor, mfaVerifiedAt: new Date(now.getTime() - 900_000) },
        now,
      ).ok,
    ).toBe(false);
    expect(
      requireRecentAuthentication(
        { ...actor, authenticatedAt: new Date(now.getTime() + 1) },
        now,
      ).ok,
    ).toBe(false);
    expect(
      requireRecentAuthentication(
        { ...actor, authenticatedAt: new Date(now.getTime() - 900_000) },
        now,
      ).ok,
    ).toBe(false);
  });
  it("expires sessions using creation time regardless of rolling expiry", () => {
    expect(
      sessionIsUsable(
        {
          createdAt: new Date(now.getTime() - absoluteSessionMs),
          expiresAt: new Date(now.getTime() + 60_000),
        },
        now,
      ),
    ).toBe(false);
    expect(sessionIsUsable({ createdAt: now, expiresAt: now }, now)).toBe(
      false,
    );
    expect(
      sessionIsUsable(
        { createdAt: now, expiresAt: new Date(now.getTime() + 60_000) },
        now,
      ),
    ).toBe(true);
  });
  it("selects safe account outputs instead of spreading auth rows", () => {
    const input = {
      id: "user",
      name: "Name",
      email: "user@example.com",
      emailVerified: true,
      password: "private",
      token: "private",
    };
    expect(accountSummary(input)).toEqual({
      id: "user",
      displayName: "Name",
      email: "user@example.com",
      emailVerified: true,
    });
  });
});
