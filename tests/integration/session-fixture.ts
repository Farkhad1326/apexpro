import type { Actor } from "@/lib/identity";

// Sample once before persistence. Admission uses this same logical instant;
// PostgreSQL's independent wall clock must not choose fixture creation time.
export function sessionFixtureClock(now = new Date()) {
  const createdAt = new Date(now.getTime());
  return { createdAt, expiresAt: new Date(createdAt.getTime() + 3_600_000) };
}

export function requireFixtureActor(
  actor: Actor | null,
  reference: { userId: string; sessionId: string },
): Actor {
  if (!actor) throw new Error("Fixture actor missing");
  if (
    actor.userId !== reference.userId ||
    actor.sessionId !== reference.sessionId
  )
    throw new Error("Fixture actor identity mismatch");
  return actor;
}
