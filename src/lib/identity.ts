export const roles = ["USER", "ADMIN", "SUPERADMIN"] as const;
export type Role = (typeof roles)[number];
export const staffPermissions = [
  "programs.read",
  "programs.write",
  "exercises.read",
  "exercises.write",
  "workouts.read",
  "workouts.write",
  "users.read",
  "users.manage",
  "store.products.write",
  "store.orders.read",
  "store.orders.write",
  "store.reviews.moderate",
  "content.blog.write",
] as const;
export type Permission = (typeof staffPermissions)[number] | "roles.manage";
const rolePermissions: Record<Role, readonly Permission[]> = {
  USER: [],
  ADMIN: staffPermissions,
  SUPERADMIN: [...staffPermissions, "roles.manage"],
};
export function permissionsFor(
  assignments: readonly Role[],
): readonly Permission[] {
  return [...new Set(assignments.flatMap((role) => rolePermissions[role]))];
}
/** Constructed only by the server resolver; never deserialize an Actor from input. */
export type Actor = Readonly<{
  userId: string;
  sessionId: string;
  roles: readonly Role[];
  permissions: readonly Permission[];
  status: "ACTIVE";
  emailVerified: true;
  authenticatedAt: Date;
  mfaVerifiedAt: Date | null;
}>;
export type AccountSummary = Readonly<{
  id: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
}>;
export function accountSummary(user: {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}): AccountSummary {
  return {
    id: user.id,
    displayName: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
  };
}
