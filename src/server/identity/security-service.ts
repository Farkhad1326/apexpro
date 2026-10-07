import "server-only";
import type { IdentityDatabase } from "@/db/client";
import { resolveActor } from "@/server/auth/actor";
import {
  requirePermission,
  requireRecentAuthentication,
} from "@/lib/authorization";
import type { Actor } from "@/lib/identity";
import { failure, success, type Result } from "@/lib/result";
import { z } from "zod";
import {
  activeSuperadminCount,
  appendSecurityAudit,
  deleteIdentitySessions,
  lockAccountAdministration,
  lockIdentity,
  markSuspended,
  suspensionTarget,
} from "@/server/identity/repository";

export async function revokeAllSessions(
  db: IdentityDatabase,
  actor: Actor,
  requestId: string,
): Promise<Result<null>> {
  if (!z.uuid().safeParse(requestId).success)
    return failure("VALIDATION_FAILED");
  return db.transaction(async (tx) => {
    await lockIdentity(tx, actor.userId);
    const current = await resolveActor(tx, async () => actor);
    if (!current) return failure("UNAUTHENTICATED");
    await deleteIdentitySessions(tx, actor.userId);
    await appendSecurityAudit(tx, {
      actorId: actor.userId,
      subjectId: actor.userId,
      operation: "sessions.revoked",
      requestId,
    });
    return success(null);
  });
}
export async function suspendAccount(
  db: IdentityDatabase,
  actor: Actor,
  subjectId: string,
  requestId: string,
): Promise<Result<null>> {
  if (
    !requirePermission(actor, "users.manage").ok ||
    !requireRecentAuthentication(actor).ok
  )
    return failure("FORBIDDEN");
  if (
    !z.uuid().safeParse(subjectId).success ||
    !z.uuid().safeParse(requestId).success
  )
    return failure("VALIDATION_FAILED");
  return db.transaction(async (tx) => {
    await lockAccountAdministration(tx);
    await lockIdentity(tx, actor.userId);
    const current = await resolveActor(tx, async () => actor);
    if (
      !current ||
      !requirePermission(current, "users.manage").ok ||
      !requireRecentAuthentication(current).ok
    )
      return failure("FORBIDDEN");
    const target = await suspensionTarget(tx, subjectId);
    if (!target) return failure("NOT_FOUND");
    if (
      target.roles.some((role) => role !== "USER") &&
      !requirePermission(current, "roles.manage").ok
    )
      return failure("FORBIDDEN");
    if (
      target.status === "ACTIVE" &&
      target.roles.includes("SUPERADMIN") &&
      (await activeSuperadminCount(tx)) <= 1
    )
      return failure("FORBIDDEN");
    await markSuspended(tx, subjectId);
    await deleteIdentitySessions(tx, subjectId);
    await appendSecurityAudit(tx, {
      actorId: actor.userId,
      subjectId,
      operation: "account.suspended",
      requestId,
    });
    return success(null);
  });
}
