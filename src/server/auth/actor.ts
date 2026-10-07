import "server-only";
import type { IdentityDatabase } from "@/db/client";
import { sessionIsUsable } from "@/lib/authorization";
import { permissionsFor, type Actor } from "@/lib/identity";
import { identityForSession } from "@/server/identity/repository";

/** The adapter is injected only by trusted server composition, never request input. */
export async function resolveActor(
  db: IdentityDatabase,
  sessionLookup: () => Promise<{ sessionId: string; userId: string } | null>,
  now = new Date(),
): Promise<Actor | null> {
  const reference = await sessionLookup();
  if (!reference) return null;
  const identity = await identityForSession(
    db,
    reference.sessionId,
    reference.userId,
  );
  if (
    !identity ||
    identity.status !== "ACTIVE" ||
    !identity.emailVerified ||
    !sessionIsUsable(identity, now)
  )
    return null;
  return {
    userId: identity.userId,
    sessionId: identity.sessionId,
    status: "ACTIVE",
    emailVerified: true,
    roles: identity.roles,
    permissions: permissionsFor(identity.roles),
    authenticatedAt: identity.createdAt,
    mfaVerifiedAt: identity.twoFactorEnabled ? identity.mfaVerifiedAt : null,
  };
}
