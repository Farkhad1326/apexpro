import { createHmac, randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import type { Actor } from "@/lib/identity";
const secret = "isolated-workout-ticket-unit-secret-32-characters";
vi.mock("@/server/config/env", () => ({
  backendEnvironment: () => ({
    AUTH_SECRET: "isolated-workout-ticket-unit-secret-32-characters",
  }),
}));
import {
  maximumTicketMs,
  signStartTicket,
  startRequestDigest,
  ticketBindings,
  verifyStartTicket,
  type StartClaims,
} from "@/features/workouts/server/tickets";
import {
  startTicketInput,
  startWorkoutInput,
} from "@/features/workouts/domain/contracts";

const actor: Actor = {
  userId: randomUUID(),
  sessionId: randomUUID(),
  status: "ACTIVE",
  emailVerified: true,
  roles: ["USER"],
  permissions: [],
  authenticatedAt: new Date(),
  mfaVerifiedAt: null,
};
function claims(): StartClaims {
  const issuedAt = Date.now();
  return {
    protocol: 1,
    key: "auth-v1",
    operation: "START",
    requestId: randomUUID(),
    sessionId: randomUUID(),
    ...ticketBindings(actor),
    programId: randomUUID(),
    revisionId: randomUUID(),
    dayId: randomUUID(),
    programVersion: 2,
    generation: "9007199254740993",
    issuedAt,
    expiresAt: issuedAt + maximumTicketMs,
  };
}
function rawSigned(value: unknown) {
  const body = Buffer.from(JSON.stringify(value)).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(JSON.stringify(["apexpro.workouts.start-ticket.v1", body]))
    .digest("hex");
  return `${body}.${signature}`;
}
it("roundtrips bound claims, preserves BIGINT and separates all HMAC purposes", () => {
  const c = claims(),
    ticket = signStartTicket(c);
  expect(verifyStartTicket(ticket, actor)).toEqual(c);
  expect(c.ownerBinding).not.toBe(actor.userId);
  expect(c.authBinding).not.toBe(actor.sessionId);
  expect(startRequestDigest(c)).toMatch(/^[a-f0-9]{64}$/);
  expect(startRequestDigest(c)).not.toBe(ticket.split(".")[1]);
  expect(startRequestDigest({ ...c, dayId: randomUUID() })).not.toBe(
    startRequestDigest(c),
  );
});
it("rejects changed owner or authentication session without trusting roles", () => {
  const ticket = signStartTicket(claims());
  expect(
    verifyStartTicket(ticket, { ...actor, userId: randomUUID() }),
  ).toBeNull();
  expect(
    verifyStartTicket(ticket, { ...actor, sessionId: randomUUID() }),
  ).toBeNull();
});
it.each([
  { protocol: 2 },
  { key: "unknown" },
  { operation: "DELETE" },
  { ownerId: randomUUID() },
  { generation: "01" },
  { generation: "9223372036854775807" },
  { generation: "-1" },
  { programVersion: 0 },
  { requestId: "invalid" },
  { sessionId: "invalid" },
])("rejects signed malformed/unsupported claims %j", (change) => {
  expect(
    verifyStartTicket(rawSigned({ ...claims(), ...change }), actor),
  ).toBeNull();
});
it("enforces the absolute 24-hour bound and safe times in the signer and verifier", () => {
  const c = claims();
  for (const change of [
    { expiresAt: c.issuedAt },
    { expiresAt: c.issuedAt + maximumTicketMs + 1 },
    { issuedAt: -1 },
    { expiresAt: Number.MAX_SAFE_INTEGER },
  ]) {
    expect(() => signStartTicket({ ...c, ...change })).toThrow();
    expect(verifyStartTicket(rawSigned({ ...c, ...change }), actor)).toBeNull();
  }
});
it("rejects tampering, noncanonical encoding, malformed JSON and unbounded tokens", () => {
  const ticket = signStartTicket(claims());
  for (const value of [
    null,
    {},
    "",
    "x".repeat(2049),
    `${ticket}x`,
    ticket.replace(/^./, "!"),
    "e30=." + "a".repeat(64),
  ])
    expect(verifyStartTicket(value, actor)).toBeNull();
  const body = "not-json",
    signature = createHmac("sha256", secret)
      .update(JSON.stringify(["apexpro.workouts.start-ticket.v1", body]))
      .digest("hex");
  expect(verifyStartTicket(`${body}.${signature}`, actor)).toBeNull();
});
it("accepts only bounded public source inputs and never client authority", () => {
  const input = {
    context: "a".repeat(64),
    programId: randomUUID(),
    dayId: randomUUID(),
    programVersion: 2,
  };
  expect(startTicketInput.safeParse(input).success).toBe(true);
  for (const extra of [
    { ownerId: actor.userId },
    { actor },
    { tracking: "reps" },
    { sets: 3 },
    { sessionId: randomUUID() },
    { operation: "START" },
    { issuedAt: Date.now() },
  ])
    expect(startTicketInput.safeParse({ ...input, ...extra }).success).toBe(
      false,
    );
  expect(
    startWorkoutInput.safeParse({
      context: input.context,
      ticket: "x".repeat(2049),
    }).success,
  ).toBe(false);
});
