import "server-only";
import type { IdentityDatabase } from "@/db/client";
import { sessionIsUsable } from "@/lib/authorization";
import { permissionsFor, type Actor } from "@/lib/identity";
import { identityForSession } from "@/server/identity/repository";

export type ActorLookupResult =
  | Readonly<{ ok: true; actor: Actor | null }>
  | Readonly<{ ok: false; code: "DEPENDENCY_UNAVAILABLE" }>;

/** Fails closed on any database or session-lookup error without leaking raw exceptions. */
export async function resolveActorResult(
  lookup: () => Promise<Actor | null>,
): Promise<ActorLookupResult> {
  try {
    return { ok: true, actor: await lookup() };
  } catch {
    return { ok: false, code: "DEPENDENCY_UNAVAILABLE" };
  }
}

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
