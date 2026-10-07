import type { Actor, Permission, Role } from "@/lib/identity";
import { failure, success, type Result } from "@/lib/result";

export const absoluteSessionMs = 30 * 24 * 60 * 60 * 1000;
export const recentAuthenticationMs = 15 * 60 * 1000;
export function sessionIsUsable(
  session: { createdAt: Date; expiresAt: Date },
  now: Date,
): boolean {
  const age = now.getTime() - session.createdAt.getTime();
  return age >= 0 && age < absoluteSessionMs && session.expiresAt > now;
}
export function requireAuthenticatedActor(actor: Actor | null): Result<Actor> {
  return actor ? success(actor) : failure("UNAUTHENTICATED");
}
export function requireRecentAuthentication(
  actor: Actor,
  now = new Date(),
): Result<Actor> {
  const age = now.getTime() - actor.authenticatedAt.getTime();
  return age >= 0 && age < recentAuthenticationMs
    ? success(actor)
    : failure("FORBIDDEN");
}
export function requireStaffMfa(actor: Actor, now = new Date()): Result<Actor> {
  const age = actor.mfaVerifiedAt
    ? now.getTime() - actor.mfaVerifiedAt.getTime()
    : Infinity;
  return age >= 0 && age < recentAuthenticationMs
    ? success(actor)
    : failure("FORBIDDEN");
}
export function requirePermission(
  actor: Actor,
  permission: Permission,
  now = new Date(),
): Result<Actor> {
  if (!actor.permissions.includes(permission)) return failure("FORBIDDEN");
  // Every current permission is a staff capability. No privacy/ownership bypass.
  if (!requireStaffMfa(actor, now).ok) return failure("FORBIDDEN");
  return success(actor);
}
export function requireRole(actor: Actor, role: Role): Result<Actor> {
  return actor.roles.includes(role) ? success(actor) : failure("FORBIDDEN");
}
export function requireOwnership(actor: Actor, ownerId: string): Result<Actor> {
  return actor.userId === ownerId ? success(actor) : failure("FORBIDDEN");
}
/** Repositories must include this ownerId alongside the record ID in SQL WHERE. */
export function ownershipScope(actor: Actor): Readonly<{ ownerId: string }> {
  return { ownerId: actor.userId };
}
