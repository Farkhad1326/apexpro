import "server-only";
import { eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import { user } from "@/db/schema/identity";
import { requireStaffMfa } from "@/lib/authorization";
import type { Actor } from "@/lib/identity";
import { failure, success, type Result } from "@/lib/result";
import { resolveActor } from "@/server/auth/actor";
import { currentActor } from "@/server/auth/runtime";
import { lockIdentity } from "@/server/identity/repository";
import type { AccountSecurityState } from "@/features/auth/domain/contracts";

/**
 * Revalidates the active verified Actor under the identity row lock and
 * returns only non-sensitive security state (never secrets, hashes, or tokens).
 */
export async function getAccountSecurityState(
  db: Database,
  actor: Actor | null,
  now = new Date(),
): Promise<Result<AccountSecurityState>> {
  if (!actor) return failure("UNAUTHENTICATED");
  try {
    return await db.transaction(async (tx) => {
      await lockIdentity(tx, actor.userId);
      const current = await resolveActor(tx, async () => actor, now);
      if (!current) return failure("UNAUTHENTICATED");
      const [row] = await tx
        .select({
          email: user.email,
          displayName: user.name,
          twoFactorEnabled: user.twoFactorEnabled,
        })
        .from(user)
        .where(eq(user.id, current.userId));
      if (!row) return failure("UNAUTHENTICATED");
      return success({
        email: row.email,
        displayName: row.displayName,
        twoFactorEnabled: row.twoFactorEnabled,
        mfaFresh: row.twoFactorEnabled && requireStaffMfa(current, now).ok,
        isStaff: current.permissions.length > 0,
      });
    });
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}

const SESSION_COOKIE_NAMES = new Set([
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
]);

function hasSessionCookie(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.split(";").some((entry) => {
    const separatorIndex = entry.indexOf("=");
    if (separatorIndex === -1) return false;
    const name = entry.slice(0, separatorIndex).trim();
    const value = entry.slice(separatorIndex + 1).trim();
    return value.length > 0 && SESSION_COOKIE_NAMES.has(name);
  });
}

/**
 * Best-effort actor lookup for public auth pages (sign-in, sign-up) so static
 * or DB-offline environments degrade safely to unauthenticated public UI.
 * Short-circuits before touching the database unless a Better Auth session
 * cookie is actually present. Never use on private routes — private routes
 * must fail closed via currentActor.
 */
export async function optionalPublicActor(
  requestHeaders: Headers,
): Promise<Actor | null> {
  if (!hasSessionCookie(requestHeaders.get("cookie"))) return null;
  try {
    return await currentActor(requestHeaders);
  } catch {
    return null;
  }
}
