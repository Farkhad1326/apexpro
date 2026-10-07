import "server-only";
import { and, eq, sql } from "drizzle-orm";
import type { IdentityDatabase, IdentityTransaction } from "@/db/client";
import { securityAudit, session, user, userRole } from "@/db/schema/identity";

/** Every credential, session-issuance and authority mutation locks this row first. */
export async function lockIdentity(tx: IdentityDatabase, userId: string) {
  await tx
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, userId))
    .for("update");
}
export async function deleteIdentitySessions(
  tx: IdentityTransaction,
  userId: string,
) {
  await tx.delete(session).where(eq(session.userId, userId));
}
export async function appendSecurityAudit(
  tx: IdentityTransaction,
  data: typeof securityAudit.$inferInsert,
) {
  await tx.insert(securityAudit).values(data);
}
export async function lockAccountAdministration(tx: IdentityTransaction) {
  // All APEX account suspension workflows serialize this small security critical section.
  await tx.execute(sql`SELECT pg_advisory_xact_lock(1329462608)`);
}
export async function suspensionTarget(
  tx: IdentityTransaction,
  userId: string,
) {
  const [target] = await tx
    .select({ id: user.id, status: user.status })
    .from(user)
    .where(eq(user.id, userId))
    .for("update");
  if (!target) return null;
  const assignments = await tx
    .select({ role: userRole.role })
    .from(userRole)
    .where(eq(userRole.userId, userId));
  return { ...target, roles: assignments.map((assignment) => assignment.role) };
}
export async function activeSuperadminCount(tx: IdentityTransaction) {
  const [result] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(userRole)
    .innerJoin(user, eq(user.id, userRole.userId))
    .where(and(eq(userRole.role, "SUPERADMIN"), eq(user.status, "ACTIVE")));
  return result?.count ?? 0;
}
export async function markSuspended(tx: IdentityTransaction, userId: string) {
  await tx
    .update(user)
    .set({ status: "SUSPENDED", updatedAt: new Date() })
    .where(eq(user.id, userId));
}

export async function identityForSession(
  db: IdentityDatabase,
  sessionId: string,
  userId: string,
) {
  const [identity] = await db
    .select({
      userId: user.id,
      status: user.status,
      emailVerified: user.emailVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      sessionId: session.id,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      mfaVerifiedAt: session.mfaVerifiedAt,
    })
    .from(session)
    .innerJoin(user, eq(user.id, session.userId))
    .where(and(eq(session.id, sessionId), eq(session.userId, userId)));
  if (!identity) return null;
  const assignments = await db
    .select({ role: userRole.role })
    .from(userRole)
    .where(eq(userRole.userId, userId));
  return {
    ...identity,
    roles: assignments.map((assignment) => assignment.role),
  };
}
