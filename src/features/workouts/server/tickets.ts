import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Actor } from "@/lib/identity";
import { backendEnvironment } from "@/server/config/env";
import {
  canonicalObservation,
  type ExerciseSet,
} from "@/features/workouts/domain/observations";

export const maximumTicketMs = 24 * 60 * 60 * 1000;
const uuid = z.uuid().toLowerCase();
const instant = z.number().int().min(0).max(8640000000000000);
const claimsSchema = z
  .strictObject({
    protocol: z.literal(1),
    key: z.literal("auth-v1"),
    operation: z.literal("START"),
    requestId: uuid,
    sessionId: uuid,
    ownerBinding: z.string().regex(/^[a-f0-9]{64}$/),
    authBinding: z.string().regex(/^[a-f0-9]{64}$/),
    programId: uuid,
    revisionId: uuid,
    dayId: uuid,
    programVersion: z.number().int().min(1).max(2147483647),
    generation: z.string().regex(/^(0|[1-9][0-9]{0,18})$/),
    issuedAt: instant,
    expiresAt: instant,
  })
  .refine(
    (c) =>
      BigInt(c.generation) <= 9223372036854775806n &&
      c.expiresAt > c.issuedAt &&
      c.expiresAt - c.issuedAt <= maximumTicketMs,
  );
export type StartClaims = z.infer<typeof claimsSchema>;
const saveClaimsSchema = z
  .strictObject({
    protocol: z.literal(1),
    key: z.literal("auth-v1"),
    operation: z.literal("SAVE"),
    requestId: uuid,
    sessionId: uuid,
    ownerBinding: z.string().regex(/^[a-f0-9]{64}$/),
    authBinding: z.string().regex(/^[a-f0-9]{64}$/),
    plannedEntryId: uuid,
    sessionVersion: z.number().int().min(1).max(2147483647),
    issuedAt: instant,
    expiresAt: instant,
  })
  .refine(
    (c) =>
      c.expiresAt > c.issuedAt && c.expiresAt - c.issuedAt <= maximumTicketMs,
  );
export type SaveClaims = z.infer<typeof saveClaimsSchema>;

const lifecycleFields = {
  protocol: z.literal(1),
  key: z.literal("auth-v1"),
  requestId: uuid,
  sessionId: uuid,
  ownerBinding: z.string().regex(/^[a-f0-9]{64}$/),
  authBinding: z.string().regex(/^[a-f0-9]{64}$/),
  sessionVersion: z.number().int().min(1).max(2147483647),
  issuedAt: instant,
  expiresAt: instant,
};
const lifecycleClaimsSchema = z
  .discriminatedUnion("operation", [
    z.strictObject({
      ...lifecycleFields,
      operation: z.literal("COMPLETE"),
      skippedSetsAcknowledged: z.boolean(),
    }),
    z.strictObject({
      ...lifecycleFields,
      operation: z.literal("CANCEL"),
      confirmed: z.literal(true),
    }),
    z.strictObject({
      ...lifecycleFields,
      operation: z.literal("DELETE"),
      confirmed: z.literal(true),
    }),
  ])
  .refine(
    (c) =>
      c.expiresAt > c.issuedAt && c.expiresAt - c.issuedAt <= maximumTicketMs,
  );
export type LifecycleClaims = z.infer<typeof lifecycleClaimsSchema>;
export type LifecycleOperation = LifecycleClaims["operation"];

export function signLifecycleTicket(claims: LifecycleClaims): string {
  const parsed = lifecycleClaimsSchema.parse(claims);
  const body = Buffer.from(JSON.stringify(parsed)).toString("base64url");
  return `${body}.${mac(`${parsed.operation.toLowerCase()}-ticket`, body)}`;
}
export function verifyLifecycleTicket(
  raw: unknown,
  actor: Actor,
  operation: LifecycleOperation,
): LifecycleClaims | null {
  const claims = verifyTicket(
    raw,
    actor,
    lifecycleClaimsSchema,
    `${operation.toLowerCase()}-ticket`,
  );
  return claims?.operation === operation ? claims : null;
}
export function lifecycleRequestDigest(
  c: LifecycleClaims,
  evidence: boolean,
): string {
  return mac(
    `${c.operation.toLowerCase()}-request`,
    JSON.stringify([
      c.protocol,
      c.key,
      c.operation,
      c.requestId,
      c.sessionId,
      c.ownerBinding,
      c.authBinding,
      c.sessionVersion,
      c.issuedAt,
      c.expiresAt,
      c.operation === "COMPLETE" ? c.skippedSetsAcknowledged : c.confirmed,
      evidence,
    ]),
  );
}

function mac(purpose: string, value: string) {
  return createHmac("sha256", backendEnvironment().AUTH_SECRET)
    .update(JSON.stringify([`apexpro.workouts.${purpose}.v1`, value]))
    .digest("hex");
}
function equal(a: string, b: string) {
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}
export function ticketBindings(actor: Actor) {
  return {
    ownerBinding: mac("owner", actor.userId),
    authBinding: mac(
      "auth-session",
      JSON.stringify([actor.userId, actor.sessionId]),
    ),
  };
}

/** Trusted server-only signer. No public action accepts claims or reserved UUIDs. */
export function signStartTicket(claims: StartClaims): string {
  const parsed = claimsSchema.parse(claims);
  const body = Buffer.from(JSON.stringify(parsed)).toString("base64url");
  return `${body}.${mac("start-ticket", body)}`;
}
export function verifyStartTicket(
  raw: unknown,
  actor: Actor,
): StartClaims | null {
  return verifyTicket(raw, actor, claimsSchema, "start-ticket");
}
function verifyTicket<T extends { ownerBinding: string; authBinding: string }>(
  raw: unknown,
  actor: Actor,
  schema: z.ZodType<T>,
  purpose: string,
): T | null {
  if (typeof raw !== "string" || raw.length > 2048) return null;
  const match = /^([A-Za-z0-9_-]+)\.([a-f0-9]{64})$/.exec(raw);
  if (!match || !equal(mac(purpose, match[1]!), match[2]!)) return null;
  try {
    const body = Buffer.from(match[1]!, "base64url");
    if (body.toString("base64url") !== match[1]) return null;
    const parsed = schema.safeParse(JSON.parse(body.toString("utf8")));
    if (!parsed.success) return null;
    if (!body.equals(Buffer.from(JSON.stringify(parsed.data)))) return null;
    const binding = ticketBindings(actor);
    return equal(parsed.data.ownerBinding, binding.ownerBinding) &&
      equal(parsed.data.authBinding, binding.authBinding)
      ? parsed.data
      : null;
  } catch {
    return null;
  }
}

export function signSaveTicket(claims: SaveClaims): string {
  const body = Buffer.from(
    JSON.stringify(saveClaimsSchema.parse(claims)),
  ).toString("base64url");
  return `${body}.${mac("save-ticket", body)}`;
}
export function verifySaveTicket(
  raw: unknown,
  actor: Actor,
): SaveClaims | null {
  return verifyTicket(raw, actor, saveClaimsSchema, "save-ticket");
}
export function saveRequestDigest(
  c: SaveClaims,
  sets: readonly ExerciseSet[],
): string {
  return mac(
    "save-request",
    JSON.stringify([
      c.protocol,
      c.key,
      c.operation,
      c.requestId,
      c.sessionId,
      c.ownerBinding,
      c.authBinding,
      c.plannedEntryId,
      c.sessionVersion,
      c.issuedAt,
      c.expiresAt,
      sets.map((set) => [set.setOrdinal, ...canonicalObservation(set)]),
    ]),
  );
}

/** Fixed-order, domain-separated keyed digest; never a raw request or payload hash. */
export function startRequestDigest(c: StartClaims): string {
  return mac(
    "start-request",
    JSON.stringify([
      c.protocol,
      c.key,
      c.operation,
      c.requestId,
      c.sessionId,
      c.ownerBinding,
      c.authBinding,
      c.programId,
      c.revisionId,
      c.dayId,
      c.programVersion,
      c.generation,
      c.issuedAt,
      c.expiresAt,
    ]),
  );
}
