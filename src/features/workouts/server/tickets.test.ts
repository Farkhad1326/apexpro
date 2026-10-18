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
  signSaveTicket,
  verifySaveTicket,
  saveRequestDigest,
  type SaveClaims,
  signLifecycleTicket,
  verifyLifecycleTicket,
  lifecycleRequestDigest,
  type LifecycleClaims,
} from "@/features/workouts/server/tickets";
import {
  startTicketInput,
  startWorkoutInput,
} from "@/features/workouts/domain/contracts";
import { exerciseSetsSchema } from "@/features/workouts/domain/observations";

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
  return signedJson(JSON.stringify(value));
}
function signedJson(json: string, purpose = "start-ticket") {
  const body = Buffer.from(json).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(JSON.stringify([`apexpro.workouts.${purpose}.v1`, body]))
    .digest("hex");
  return `${body}.${signature}`;
}
it("accepts signer output but rejects signed duplicate keys and noncanonical JSON bytes", () => {
  const c = claims(),
    json = JSON.stringify(c);
  expect(verifyStartTicket(signStartTicket(c), actor)).toEqual(c);
  for (const altered of [
    json.replace(
      '"operation":"START"',
      '"operation":"DELETE","operation":"START"',
    ),
    ` ${json}`,
    JSON.stringify(c, null, 1),
    json.replace('"protocol":1', '"protocol":1.0'),
    JSON.stringify(Object.fromEntries(Object.entries(c).reverse())),
  ])
    expect(verifyStartTicket(signedJson(altered), actor)).toBeNull();
});
function saveClaims(): SaveClaims {
  const c = claims();
  return {
    protocol: 1,
    key: "auth-v1",
    operation: "SAVE",
    requestId: c.requestId,
    sessionId: c.sessionId,
    ...ticketBindings(actor),
    plannedEntryId: c.dayId,
    sessionVersion: 1,
    issuedAt: c.issuedAt,
    expiresAt: c.expiresAt,
  };
}
it("SAVE tickets bind owner/auth/session/entry/version and cannot authorize START", () => {
  const c = saveClaims(),
    ticket = signSaveTicket(c);
  expect(verifySaveTicket(ticket, actor)).toEqual(c);
  expect(verifyStartTicket(ticket, actor)).toBeNull();
  expect(verifySaveTicket(signStartTicket(claims()), actor)).toBeNull();
  for (const other of [
    { ...actor, userId: randomUUID() },
    { ...actor, sessionId: randomUUID() },
  ])
    expect(verifySaveTicket(ticket, other)).toBeNull();
  const replacement = Buffer.from(
    JSON.stringify({ ...c, plannedEntryId: randomUUID() }),
  ).toString("base64url");
  expect(
    verifySaveTicket(`${replacement}.${ticket.split(".")[1]}`, actor),
  ).toBeNull();
});
it("SAVE uses strict canonical parsing, protocol/lifetime bounds and keyed normalized payload digests", () => {
  const c = saveClaims();
  for (const change of [
    { protocol: 2 },
    { key: "unknown" },
    { operation: "START" },
    { sessionVersion: 0 },
    { ownerId: actor.userId },
    { expiresAt: c.issuedAt + maximumTicketMs + 1 },
    { issuedAt: -1 },
  ])
    expect(
      verifySaveTicket(
        signedJson(JSON.stringify({ ...c, ...change }), "save-ticket"),
        actor,
      ),
    ).toBeNull();
  expect(
    verifySaveTicket(
      signedJson(
        JSON.stringify(c).replace(
          '"operation":"SAVE"',
          '"operation":"DELETE","operation":"SAVE"',
        ),
        "save-ticket",
      ),
      actor,
    ),
  ).toBeNull();
  expect(verifySaveTicket("x".repeat(2049), actor)).toBeNull();
  const set = {
    setOrdinal: 1,
    status: "COMPLETED",
    reps: 1,
    load: "1,230000",
    assistance: null,
    loadUnit: "kg",
    durationSeconds: null,
    distanceMeters: null,
  };
  const a = exerciseSetsSchema.parse([set]);
  expect(saveRequestDigest(c, a)).toBe(
    saveRequestDigest(c, exerciseSetsSchema.parse([{ ...set, load: "01.23" }])),
  );
  expect(saveRequestDigest(c, a)).not.toBe(
    saveRequestDigest(c, exerciseSetsSchema.parse([{ ...set, reps: 2 }])),
  );
  expect(saveRequestDigest(c, a)).not.toBe(
    saveRequestDigest({ ...c, plannedEntryId: randomUUID() }, a),
  );
});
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

for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const) {
  it(
    operation +
      " authority binds exact intent, canonical bytes and independent operation domain",
    () => {
      const base = saveClaims();
      const common = {
        protocol: base.protocol,
        key: base.key,
        requestId: base.requestId,
        sessionId: base.sessionId,
        ownerBinding: base.ownerBinding,
        authBinding: base.authBinding,
        sessionVersion: base.sessionVersion,
        issuedAt: base.issuedAt,
        expiresAt: base.expiresAt,
      };
      // Explicit construction excludes SAVE-only authority.
      const c: LifecycleClaims =
        operation === "COMPLETE"
          ? { ...common, operation, skippedSetsAcknowledged: false }
          : { ...common, operation, confirmed: true };
      const token = signLifecycleTicket(c);
      expect(verifyLifecycleTicket(token, actor, operation)).toEqual(c);
      expect(verifyStartTicket(token, actor)).toBeNull();
      expect(verifySaveTicket(token, actor)).toBeNull();
      for (const other of ["COMPLETE", "CANCEL", "DELETE"] as const)
        if (other !== operation)
          expect(verifyLifecycleTicket(token, actor, other)).toBeNull();
      for (const other of [
        { ...actor, userId: randomUUID() },
        { ...actor, sessionId: randomUUID() },
      ])
        expect(verifyLifecycleTicket(token, other, operation)).toBeNull();
      for (const change of [
        { protocol: 2 },
        { key: "unknown" },
        { sessionVersion: 0 },
        { expiresAt: c.issuedAt + maximumTicketMs + 1 },
        { ownerId: actor.userId },
      ])
        expect(
          verifyLifecycleTicket(
            signedJson(
              JSON.stringify({ ...c, ...change }),
              operation.toLowerCase() + "-ticket",
            ),
            actor,
            operation,
          ),
        ).toBeNull();
      const json = JSON.stringify(c),
        purpose = operation.toLowerCase() + "-ticket";
      for (const altered of [
        " " + json,
        JSON.stringify(Object.fromEntries(Object.entries(c).reverse())),
        json.replace('"protocol":1', '"protocol":1,"protocol":1'),
        json.replace('"protocol":1', '"protocol":1e0'),
      ])
        expect(
          verifyLifecycleTicket(signedJson(altered, purpose), actor, operation),
        ).toBeNull();
      expect(lifecycleRequestDigest(c, true)).not.toBe(
        lifecycleRequestDigest(c, false),
      );
      for (const change of [
        { requestId: randomUUID() },
        { sessionId: randomUUID() },
        { sessionVersion: 2 },
      ])
        expect(lifecycleRequestDigest({ ...c, ...change }, true)).not.toBe(
          lifecycleRequestDigest(c, true),
        );
      expect(
        verifyLifecycleTicket(token.slice(0, -1) + "z", actor, operation),
      ).toBeNull();
      expect(
        verifyLifecycleTicket("x".repeat(2049), actor, operation),
      ).toBeNull();
    },
  );
}
