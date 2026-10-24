import { sessionFixtureClock } from "./session-fixture";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { and, eq, sql } from "drizzle-orm";
import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createDatabase } from "@/db/client";
import * as schema from "@/db/schema/identity";
import { assertSafeTestDatabase } from "@/lib/database-safety";
import { requirePermission } from "@/lib/authorization";
import { env } from "@/server/config/env";
import {
  createIdentityAuth,
  type IdentityAuth,
} from "@/server/auth/create-auth";
import { handleIdentityRequest } from "@/server/auth/http";
import { resolveActor } from "@/server/auth/actor";
import {
  revokeAllSessions,
  suspendAccount,
} from "@/server/identity/security-service";
import type { IdentityEmail } from "@/server/email/delivery";
import { provisionWorkoutOwners } from "./workout-provision";

// Never skip when credentials are missing. No fallback to runtime/direct URLs.
const testUrl = assertSafeTestDatabase(
  env.DATABASE_TEST_URL,
  env.DATABASE_URL,
  env.DATABASE_DIRECT_URL,
);
const databaseName = `apexpro_test_${randomUUID().replaceAll("-", "")}`;
const isolatedUrl = new URL(testUrl);
isolatedUrl.pathname = `/${databaseName}`;
const admin = new pg.Pool({ connectionString: testUrl, max: 1 });
const { db, pool } = createDatabase(assertSafeTestDatabase(isolatedUrl.href));
const outbox: IdentityEmail[] = [];
const deliveries: (() => Promise<void>)[] = [];
const origin = "http://localhost:3000";
const password = "Test-only-password-192!";
let auth: IdentityAuth;
let ipCounter = 1;
let dropWorkoutOwners: (() => Promise<void>) | undefined;

function makeAuth(
  overrides: Partial<Parameters<typeof createIdentityAuth>[0]> = {},
) {
  return createIdentityAuth({
    db,
    origin,
    secret: "test-only-secret-with-more-than-32-characters",
    secureCookies: false,
    ipHeader: "x-real-ip",
    deferEmail: (task) => {
      deliveries.push(task);
    },
    email: {
      send: async (message) => {
        outbox.push(message);
      },
    },
    ...overrides,
  });
}

async function request(
  path: string,
  body?: Record<string, unknown>,
  cookie = "",
  extraHeaders: Record<string, string> = {},
) {
  const method = body === undefined ? "GET" : "POST";
  const response = await handleIdentityRequest(
    new Request(path.startsWith("http") ? path : `${origin}/api/auth${path}`, {
      method,
      headers: {
        "content-type": "application/json",
        origin,
        "x-real-ip": `10.0.${Math.floor(ipCounter / 250)}.${(ipCounter++ % 250) + 1}`,
        cookie,
        ...extraHeaders,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
    () => ({ auth, db, ipHeader: "x-real-ip" }),
  );
  for (const task of deliveries.splice(0)) await task();
  const data: unknown =
    (response.status < 300 &&
      response.headers.get("content-type")?.includes("application/json")) ||
    response.status >= 400
      ? await response.json()
      : null;
  return {
    response,
    data,
    cookie: response.headers
      .getSetCookie()
      .map((item) => item.split(";")[0])
      .join("; "),
  };
}
const lookupActor = (cookie: string) =>
  resolveActor(db, async () => {
    const current = await auth.api.getSession({
      headers: new Headers({ cookie }),
      query: { disableCookieCache: true },
    });
    return current
      ? { sessionId: current.session.id, userId: current.user.id }
      : null;
  });
async function register(verified = true) {
  const email = `${randomUUID()}@example.com`;
  const signed = await request("/sign-up/email", {
    email,
    password,
    name: "Test User",
  });
  expect(signed.response.status).toBe(200);
  const [user] = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, email));
  if (!user) throw new Error("Registration did not persist a user.");
  const message = outbox.findLast(
    (mail) => mail.to === email && mail.kind === "verification",
  );
  if (!message) throw new Error("Verification email was not captured.");
  if (verified)
    expect((await request(message.url)).response.status).toBeLessThan(400);
  return { user, message, email };
}
async function login(email: string, suppliedPassword = password) {
  return request("/sign-in/email", { email, password: suppliedPassword });
}

beforeAll(async () => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  // Generated name contains only a constant prefix and UUID hex; no user-supplied SQL identifier.
  await admin.query(`CREATE DATABASE "${databaseName}"`);
  dropWorkoutOwners = await provisionWorkoutOwners(admin, databaseName);
  expect(
    (
      await pool.query(
        "SELECT count(*)::int AS count FROM pg_tables WHERE schemaname = 'public'",
      )
    ).rows[0]?.count,
  ).toBe(0);
  await migrate(db, { migrationsFolder: "./drizzle" });
  await migrate(db, { migrationsFolder: "./drizzle" }); // Re-running is a no-op.
  auth = makeAuth();
});

function signal() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

async function waitForDatabaseLock() {
  // Synchronize with PostgreSQL's actual wait state, not elapsed time.
  for (let attempt = 0; attempt < 500; attempt++) {
    const result = await pool.query(
      "SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
    );
    if (result.rows[0]?.count > 0) return;
  }
  throw new Error("Expected database lock waiter was not observed.");
}

async function enrollStaff() {
  const member = await register();
  await db
    .insert(schema.userRole)
    .values({ userId: member.user.id, role: "ADMIN" });
  const signed = await login(member.email);
  const enrollment = await request(
    "/two-factor/enable",
    { password },
    signed.cookie,
  );
  const data = z
    .object({ totpURI: z.string(), backupCodes: z.array(z.string()) })
    .parse(enrollment.data);
  const secret = new URL(data.totpURI).searchParams.get("secret");
  if (!secret) throw new Error("Missing enrollment secret.");
  const code = await createOTP(
    new TextDecoder().decode(base32.decode(secret)),
  ).totp();
  const verified = await request(
    "/two-factor/verify-totp",
    { code },
    signed.cookie,
  );
  expect(verified.response.status).toBe(200);
  const cookie = verified.cookie || signed.cookie;
  const actor = await lookupActor(cookie);
  if (!actor) throw new Error("Missing staff Actor.");
  return { ...member, cookie, actor, code, backupCodes: data.backupCodes };
}

async function refuseSessionDeletion(userId: string) {
  // UUID comes from PostgreSQL. These fixtures exist only in the disposable child DB.
  await pool.query(
    `CREATE FUNCTION test_refuse_session_delete() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF OLD.user_id = '${userId}'::uuid THEN RAISE EXCEPTION 'injected session deletion failure'; END IF; RETURN OLD; END $$`,
  );
  await pool.query(
    "CREATE TRIGGER test_refuse_session_delete BEFORE DELETE ON auth_session FOR EACH ROW EXECUTE FUNCTION test_refuse_session_delete()",
  );
  return async () => {
    await pool.query("DROP TRIGGER test_refuse_session_delete ON auth_session");
    await pool.query("DROP FUNCTION test_refuse_session_delete()");
  };
}

describe("security remediation against real PostgreSQL", () => {
  it("fails before credential processing when durable admission is unavailable", async () => {
    const member = await register();
    let verified = false;
    auth = makeAuth({
      synchronization: {
        afterPasswordVerified: async () => {
          verified = true;
        },
      },
    });
    await pool.query(
      "CREATE FUNCTION test_refuse_admission() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected admission failure'; END $$",
    );
    await pool.query(
      "CREATE TRIGGER test_refuse_admission BEFORE INSERT OR UPDATE ON auth_rate_limit FOR EACH ROW EXECUTE FUNCTION test_refuse_admission()",
    );
    try {
      const result = await login(member.email);
      expect(result.response.status).toBe(503);
      expect(result.response.headers.getSetCookie()).toEqual([]);
      expect(verified).toBe(false);
      expect(
        await db
          .select()
          .from(schema.session)
          .where(eq(schema.session.userId, member.user.id)),
      ).toEqual([]);
    } finally {
      await pool.query("DROP TRIGGER test_refuse_admission ON auth_rate_limit");
      await pool.query("DROP FUNCTION test_refuse_admission()");
      auth = makeAuth();
    }
  });

  it("token reset ignores an unrelated suspended cookie owner", async () => {
    const subject = await register();
    const unrelated = await register();
    const signed = await login(unrelated.email);
    await db
      .update(schema.user)
      .set({ status: "SUSPENDED" })
      .where(eq(schema.user.id, unrelated.user.id));
    const before = await db
      .select()
      .from(schema.session)
      .where(eq(schema.session.userId, unrelated.user.id));
    await request("/request-password-reset", { email: subject.email });
    const token = new URL(
      outbox.findLast(
        (mail) => mail.to === subject.email && mail.kind === "reset",
      )!.url,
    ).pathname
      .split("/")
      .at(-1);
    expect(
      (
        await request(
          "/reset-password",
          { token, newPassword: "subject-reset-password-123!" },
          signed.cookie,
        )
      ).response.status,
    ).toBe(200);
    expect(
      await db
        .select()
        .from(schema.session)
        .where(eq(schema.session.userId, unrelated.user.id)),
    ).toEqual(before);
    expect(
      await db
        .select()
        .from(schema.securityAudit)
        .where(eq(schema.securityAudit.subjectId, unrelated.user.id)),
    ).toEqual([]);
    expect(
      (await login(subject.email, "subject-reset-password-123!")).response
        .status,
    ).toBe(200);
  });

  it("replaces exposed pending TOTP and recovery codes before legitimate confirmation", async () => {
    const member = await register();
    const signed = await login(member.email);
    const parseEnrollment = (data: unknown) =>
      z
        .object({
          totpURI: z.string(),
          backupCodes: z.array(z.string()).min(1),
        })
        .parse(data);
    const previous = parseEnrollment(
      (await request("/two-factor/enable", { password }, signed.cookie)).data,
    );
    const replacement = parseEnrollment(
      (await request("/two-factor/enable", { password }, signed.cookie)).data,
    );
    const otp = (uri: string) =>
      createOTP(
        new TextDecoder().decode(
          base32.decode(new URL(uri).searchParams.get("secret")!),
        ),
      );
    // Boolean assertions never include enrollment material in failed diagnostics.
    expect(previous.totpURI !== replacement.totpURI).toBe(true);
    expect(
      previous.backupCodes.every(
        (code) => !replacement.backupCodes.includes(code),
      ),
    ).toBe(true);
    const [pending] = await db
      .select({ verified: schema.twoFactor.verified })
      .from(schema.twoFactor)
      .where(eq(schema.twoFactor.userId, member.user.id));
    expect(pending?.verified).toBe(false);
    const code = await otp(replacement.totpURI).totp();
    const oldCode = await otp(previous.totpURI).totp();
    // TOTP collisions are possible; a distinct code from the exposed seed must fail.
    if (oldCode !== code)
      expect(
        (
          await request(
            "/two-factor/verify-totp",
            { code: oldCode },
            signed.cookie,
          )
        ).response.status,
      ).toBeGreaterThanOrEqual(400);
    expect(
      (
        await request(
          "/two-factor/verify-backup-code",
          { code: previous.backupCodes[0] },
          signed.cookie,
        )
      ).response.status,
    ).toBeGreaterThanOrEqual(400);
    const verification = await request(
      "/two-factor/verify-totp",
      { code },
      signed.cookie,
    );
    expect(verification.response.status).toBe(200);
    const [confirmed] = await db
      .select({ enabled: schema.user.twoFactorEnabled })
      .from(schema.user)
      .where(eq(schema.user.id, member.user.id));
    expect(confirmed?.enabled).toBe(true);
    expect(
      (
        await request(
          "/two-factor/enable",
          { password },
          verification.cookie || signed.cookie,
        )
      ).response.status,
    ).toBe(400);
  });

  it.each(["login", "disable"] as const)(
    "rejects stale MFA state during enrollment versus %s",
    async (kind) => {
      const member = await register();
      const enrolling = await login(member.email);
      const other = await login(member.email);
      const enrollment = await request(
        "/two-factor/enable",
        { password },
        enrolling.cookie,
      );
      const { totpURI } = z
        .object({ totpURI: z.string() })
        .parse(enrollment.data);
      const secret = new URL(totpURI).searchParams.get("secret")!;
      const code = await createOTP(
        new TextDecoder().decode(base32.decode(secret)),
      ).totp();
      const captured = signal();
      const resume = signal();
      let paused = false;
      const pause = async () => {
        if (paused) return;
        paused = true;
        captured.resolve();
        await resume.promise;
      };
      auth = makeAuth({
        synchronization:
          kind === "login"
            ? { beforeCredentialLock: pause }
            : { beforeUserLock: pause },
      });
      const pending =
        kind === "login"
          ? login(member.email)
          : request("/two-factor/disable", { password }, other.cookie);
      try {
        await captured.promise;
        expect(
          (await request("/two-factor/verify-totp", { code }, enrolling.cookie))
            .response.status,
        ).toBe(200);
        const sessionsBefore = await db
          .select()
          .from(schema.session)
          .where(eq(schema.session.userId, member.user.id));
        resume.resolve();
        const result = await pending;
        expect(result.response.status).toBe(kind === "login" ? 401 : 403);
        expect(result.response.headers.getSetCookie()).toEqual([]);
        expect(
          (
            await db
              .select()
              .from(schema.user)
              .where(eq(schema.user.id, member.user.id))
          )[0]?.twoFactorEnabled,
        ).toBe(true);
        expect(
          await db
            .select()
            .from(schema.session)
            .where(eq(schema.session.userId, member.user.id)),
        ).toEqual(sessionsBefore);
        expect(
          await db
            .select()
            .from(schema.securityAudit)
            .where(eq(schema.securityAudit.subjectId, member.user.id)),
        ).toEqual([]);
      } finally {
        resume.resolve();
        await pending;
        auth = makeAuth();
      }
      expect((await login(member.email)).data).toMatchObject({
        twoFactorRedirect: true,
      });
    },
  );

  it("completes inverse token resets without locking unrelated cookie owners", async () => {
    const first = await register();
    const second = await register();
    const a = await login(first.email);
    const b = await login(second.email);
    const tokenFor = async (email: string) => {
      await request("/request-password-reset", { email });
      return new URL(
        outbox.findLast((mail) => mail.to === email && mail.kind === "reset")!
          .url,
      ).pathname
        .split("/")
        .at(-1);
    };
    const ta = await tokenFor(first.email);
    const tb = await tokenFor(second.email);
    const bothLocked = signal();
    const resume = signal();
    const locked = new Set<string>();
    const lockCounts = new Map<string, number>();
    auth = makeAuth({
      synchronization: {
        afterUserLock: async (id) => {
          lockCounts.set(id, (lockCounts.get(id) ?? 0) + 1);
          if (locked.has(id)) return;
          locked.add(id);
          if (locked.size === 2) bothLocked.resolve();
          await resume.promise;
        },
      },
    });
    const before = await pool.query(
      "SELECT deadlocks FROM pg_stat_database WHERE datname = current_database()",
    );
    const pending = Promise.all([
      request(
        "/reset-password",
        { token: ta, newPassword: "inverse-reset-password-123!" },
        b.cookie,
      ),
      request(
        "/reset-password",
        { token: tb, newPassword: "inverse-reset-password-123!" },
        a.cookie,
      ),
    ]);
    try {
      await bothLocked.promise;
      resume.resolve();
      expect((await pending).map((result) => result.response.status)).toEqual([
        200, 200,
      ]);
      expect([...lockCounts.values()]).toEqual([1, 1]);
      expect(
        (
          await pool.query(
            "SELECT deadlocks FROM pg_stat_database WHERE datname = current_database()",
          )
        ).rows,
      ).toEqual(before.rows);
    } finally {
      resume.resolve();
      await pending;
      auth = makeAuth();
    }
    expect(await lookupActor(a.cookie)).toBeNull();
    expect(await lookupActor(b.cookie)).toBeNull();
    for (const member of [first, second]) {
      expect(
        (await login(member.email, "inverse-reset-password-123!")).response
          .status,
      ).toBe(200);
      expect(
        (
          await db
            .select()
            .from(schema.securityAudit)
            .where(eq(schema.securityAudit.subjectId, member.user.id))
        ).map((row) => row.operation),
      ).toEqual(["password.reset"]);
    }
  });

  it.each(["exception", "vendor-5xx", "commit-exception"] as const)(
    "persists admission when %s rolls back authentication",
    async (kind) => {
      const member = await register();
      const signed = await login(member.email);
      const ip =
        kind === "exception"
          ? "192.0.2.81"
          : kind === "vendor-5xx"
            ? "192.0.2.82"
            : "192.0.2.83";
      const restore =
        kind === "vendor-5xx"
          ? await refuseSessionDeletion(member.user.id)
          : async () => {};
      if (kind === "commit-exception") {
        await pool.query(
          "CREATE FUNCTION test_refuse_commit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected deferred audit failure'; END $$",
        );
        await pool.query(
          "CREATE CONSTRAINT TRIGGER test_refuse_commit AFTER INSERT ON security_audit DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION test_refuse_commit()",
        );
      }
      if (kind === "exception")
        auth = makeAuth({
          synchronization: {
            afterPasswordVerified: async () => {
              throw new Error("injected verification failure");
            },
          },
        });
      try {
        const result = await request(
          "/change-password",
          {
            currentPassword: password,
            newPassword: "rollback-rate-password-123!",
          },
          signed.cookie,
          { "x-real-ip": ip },
        );
        expect(result.response.status).toBe(503);
        expect(result.response.headers.getSetCookie()).toEqual([]);
        expect(
          (
            await db
              .select()
              .from(schema.rateLimit)
              .where(eq(schema.rateLimit.key, `${ip}|/change-password`))
          )[0]?.count,
        ).toBe(1);
        expect(
          await db
            .select()
            .from(schema.securityAudit)
            .where(eq(schema.securityAudit.subjectId, member.user.id)),
        ).toEqual([]);
      } finally {
        await restore();
        if (kind === "commit-exception") {
          await pool.query("DROP TRIGGER test_refuse_commit ON security_audit");
          await pool.query("DROP FUNCTION test_refuse_commit()");
        }
        auth = makeAuth();
      }
      expect(await lookupActor(signed.cookie)).not.toBeNull();
      expect((await login(member.email)).response.status).toBe(200);
    },
  );
  it.each(["change", "reset"] as const)(
    "rolls back %s credential/audit changes when physical session deletion fails",
    async (kind) => {
      const member = await register();
      const signed = await login(member.email);
      let token: string | undefined;
      if (kind === "reset") {
        await request("/request-password-reset", { email: member.email });
        token = new URL(
          outbox.findLast(
            (mail) => mail.to === member.email && mail.kind === "reset",
          )!.url,
        ).pathname
          .split("/")
          .at(-1);
      }
      const restore = await refuseSessionDeletion(member.user.id);
      try {
        const result =
          kind === "change"
            ? await request(
                "/change-password",
                {
                  currentPassword: password,
                  newPassword: "replacement-password-123!",
                },
                signed.cookie,
              )
            : await request("/reset-password", {
                token,
                newPassword: "replacement-password-123!",
              });
        expect(result.response.status).toBe(503);
        expect(result.response.headers.getSetCookie()).toEqual([]);
        expect(await lookupActor(signed.cookie)).not.toBeNull();
        expect((await login(member.email)).response.status).toBe(200);
        expect(
          (await login(member.email, "replacement-password-123!")).response
            .status,
        ).toBe(401);
        expect(
          await db
            .select()
            .from(schema.securityAudit)
            .where(eq(schema.securityAudit.subjectId, member.user.id)),
        ).toEqual([]);
      } finally {
        await restore();
      }
      const retry =
        kind === "change"
          ? await request(
              "/change-password",
              {
                currentPassword: password,
                newPassword: "replacement-password-123!",
              },
              signed.cookie,
            )
          : await request("/reset-password", {
              token,
              newPassword: "replacement-password-123!",
            });
      expect(retry.response.status).toBe(200);
      expect(await lookupActor(signed.cookie)).toBeNull();
      expect(
        (
          await db
            .select()
            .from(schema.securityAudit)
            .where(eq(schema.securityAudit.subjectId, member.user.id))
        ).map((row) => row.operation),
      ).toEqual([kind === "change" ? "password.changed" : "password.reset"]);
      expect(
        (await login(member.email, "replacement-password-123!")).response
          .status,
      ).toBe(200);
    },
  );

  it("rejects a login whose captured password hash became stale before its user lock", async () => {
    const member = await register();
    await request("/request-password-reset", { email: member.email });
    const token = new URL(
      outbox.findLast(
        (mail) => mail.to === member.email && mail.kind === "reset",
      )!.url,
    ).pathname
      .split("/")
      .at(-1);
    const captured = signal();
    const resume = signal();
    auth = makeAuth({
      synchronization: {
        beforeCredentialLock: async () => {
          captured.resolve();
          await resume.promise;
        },
      },
    });
    const pending = login(member.email);
    try {
      await captured.promise;
      expect(
        (
          await request("/reset-password", {
            token,
            newPassword: "reset-race-password-123!",
          })
        ).response.status,
      ).toBe(200);
      resume.resolve();
      expect((await pending).response.status).toBe(401);
      expect(
        await db
          .select()
          .from(schema.session)
          .where(eq(schema.session.userId, member.user.id)),
      ).toEqual([]);
    } finally {
      resume.resolve();
      await pending;
      auth = makeAuth();
    }
    expect(
      (await login(member.email, "reset-race-password-123!")).response.status,
    ).toBe(200);
  });

  it.each(["change", "reset"] as const)(
    "serializes %s with successful old-password verification and session issuance",
    async (kind) => {
      const member = await register();
      const initial = await login(member.email);
      await request("/request-password-reset", { email: member.email });
      const token = new URL(
        outbox.findLast(
          (mail) => mail.to === member.email && mail.kind === "reset",
        )!.url,
      ).pathname
        .split("/")
        .at(-1);
      const verified = signal();
      const resume = signal();
      let held = false;
      auth = makeAuth({
        synchronization: {
          afterPasswordVerified: async () => {
            if (!held) {
              held = true;
              verified.resolve();
              await resume.promise;
            }
          },
        },
      });
      const pending = login(member.email);
      let changing: ReturnType<typeof request> | undefined;
      try {
        await verified.promise;
        changing =
          kind === "change"
            ? request(
                "/change-password",
                {
                  currentPassword: password,
                  newPassword: "concurrent-password-123!",
                },
                initial.cookie,
              )
            : request("/reset-password", {
                token,
                newPassword: "concurrent-password-123!",
              });
        await waitForDatabaseLock();
        resume.resolve();
        const signed = await pending;
        expect(signed.response.status).toBe(200);
        expect((await changing).response.status).toBe(200);
        expect(await lookupActor(signed.cookie)).toBeNull();
        expect(await lookupActor(initial.cookie)).toBeNull();
      } finally {
        resume.resolve();
        await pending;
        await changing;
        auth = makeAuth();
      }
      expect((await login(member.email)).response.status).toBe(401);
      expect(
        (await login(member.email, "concurrent-password-123!")).response.status,
      ).toBe(200);
    },
  );

  it("invalidates pending password-authenticated MFA challenges on reset", async () => {
    const member = await enrollStaff();
    await request("/sign-out", {}, member.cookie);
    const challenge = await login(member.email);
    expect(challenge.data).toMatchObject({ twoFactorRedirect: true });
    await request("/request-password-reset", { email: member.email });
    const token = new URL(
      outbox.findLast(
        (mail) => mail.to === member.email && mail.kind === "reset",
      )!.url,
    ).pathname
      .split("/")
      .at(-1);
    expect(
      (
        await request("/reset-password", {
          token,
          newPassword: "mfa-reset-password-123!",
        })
      ).response.status,
    ).toBe(200);
    expect(
      (
        await request(
          "/two-factor/verify-backup-code",
          { code: member.backupCodes[0] },
          challenge.cookie,
        )
      ).response.status,
    ).toBe(401);
    expect(await lookupActor(challenge.cookie)).toBeNull();
  });

  it("rejects MFA completion that captured a challenge before reset acquired its lock", async () => {
    const member = await enrollStaff();
    const challenge = await login(member.email);
    await request("/request-password-reset", { email: member.email });
    const token = new URL(
      outbox.findLast(
        (mail) => mail.to === member.email && mail.kind === "reset",
      )!.url,
    ).pathname
      .split("/")
      .at(-1);
    const captured = signal();
    const resume = signal();
    let held = false;
    auth = makeAuth({
      synchronization: {
        beforeUserLock: async () => {
          if (!held) {
            held = true;
            captured.resolve();
            await resume.promise;
          }
        },
      },
    });
    const pending = request(
      "/two-factor/verify-backup-code",
      { code: member.backupCodes[0] },
      challenge.cookie,
    );
    try {
      await captured.promise;
      expect(
        (
          await request("/reset-password", {
            token,
            newPassword: "challenge-race-password-123!",
          })
        ).response.status,
      ).toBe(200);
      resume.resolve();
      expect((await pending).response.status).toBe(401);
      expect(
        await db
          .select()
          .from(schema.session)
          .where(eq(schema.session.userId, member.user.id)),
      ).toEqual([]);
    } finally {
      resume.resolve();
      await pending;
      auth = makeAuth();
    }
    const fresh = await login(member.email, "challenge-race-password-123!");
    const completed = await request(
      "/two-factor/verify-backup-code",
      { code: member.backupCodes[0] },
      fresh.cookie,
    );
    expect(completed.response.status).toBe(200);
    expect(await lookupActor(completed.cookie)).not.toBeNull();
  });

  it("rolls back MFA disable on deletion failure and invalidates assurance on success", async () => {
    const member = await enrollStaff();
    const pendingChallenge = await login(member.email);
    const restore = await refuseSessionDeletion(member.user.id);
    try {
      expect(
        (await request("/two-factor/disable", { password }, member.cookie))
          .response.status,
      ).toBe(503);
      const current = await lookupActor(member.cookie);
      expect(current && requirePermission(current, "users.manage").ok).toBe(
        true,
      );
      expect(
        (
          await db
            .select()
            .from(schema.user)
            .where(eq(schema.user.id, member.user.id))
        )[0]?.twoFactorEnabled,
      ).toBe(true);
    } finally {
      await restore();
    }
    expect(
      (await request("/two-factor/disable", { password }, member.cookie))
        .response.status,
    ).toBe(200);
    expect(await lookupActor(member.cookie)).toBeNull();
    expect(
      (
        await request(
          "/two-factor/verify-backup-code",
          { code: member.backupCodes[0] },
          pendingChallenge.cookie,
        )
      ).response.status,
    ).toBe(401);
    expect(
      (
        await db
          .select()
          .from(schema.securityAudit)
          .where(eq(schema.securityAudit.subjectId, member.user.id))
      ).map((row) => row.operation),
    ).toContain("mfa.disabled");
  });

  it("rolls back reset token, password and revocation when the required audit fails", async () => {
    const member = await register();
    const signed = await login(member.email);
    await request("/request-password-reset", { email: member.email });
    const token = new URL(
      outbox.findLast(
        (mail) => mail.to === member.email && mail.kind === "reset",
      )!.url,
    ).pathname
      .split("/")
      .at(-1);
    await pool.query(
      `ALTER TABLE security_audit ADD CONSTRAINT test_lifecycle_audit_failure CHECK (subject_id <> '${member.user.id}'::uuid)`,
    );
    try {
      expect(
        (
          await request("/reset-password", {
            token,
            newPassword: "audit-retry-password-123!",
          })
        ).response.status,
      ).toBe(503);
      expect(await lookupActor(signed.cookie)).not.toBeNull();
      expect((await login(member.email)).response.status).toBe(200);
    } finally {
      await pool.query(
        "ALTER TABLE security_audit DROP CONSTRAINT test_lifecycle_audit_failure",
      );
    }
    expect(
      (
        await request("/reset-password", {
          token,
          newPassword: "audit-retry-password-123!",
        })
      ).response.status,
    ).toBe(200);
    expect(await lookupActor(signed.cookie)).toBeNull();
  });

  it("audits public revoke-all transactionally and rejects reuse of the caller", async () => {
    const member = await register();
    const signed = await login(member.email);
    expect(
      (await request("/revoke-sessions", {}, signed.cookie)).response.status,
    ).toBe(200);
    expect(await lookupActor(signed.cookie)).toBeNull();
    expect(
      (
        await db
          .select()
          .from(schema.securityAudit)
          .where(eq(schema.securityAudit.subjectId, member.user.id))
      ).map((row) => row.operation),
    ).toEqual(["sessions.revoked"]);
    expect(
      (await request("/revoke-sessions", {}, signed.cookie)).response.status,
    ).toBe(401);
  });

  it.each(["role", "session", "status", "verification", "mfa", "age"] as const)(
    "revalidates a caller losing %s while waiting for the administration lock",
    async (change) => {
      const member = await enrollStaff();
      const victim = await register();
      const blocker = await pool.connect();
      await blocker.query("BEGIN");
      await blocker.query("SELECT pg_advisory_xact_lock(1329462608)");
      const pending = suspendAccount(
        db,
        member.actor,
        victim.user.id,
        randomUUID(),
      );
      try {
        await waitForDatabaseLock();
        if (change === "role")
          await blocker.query(
            "DELETE FROM user_role WHERE user_id = $1 AND role = 'ADMIN'",
            [member.user.id],
          );
        if (change === "session")
          await db
            .delete(schema.session)
            .where(eq(schema.session.id, member.actor.sessionId));
        if (change === "status")
          await db
            .update(schema.user)
            .set({ status: "SUSPENDED" })
            .where(eq(schema.user.id, member.user.id));
        if (change === "verification")
          await db
            .update(schema.user)
            .set({ emailVerified: false })
            .where(eq(schema.user.id, member.user.id));
        if (change === "mfa")
          await db
            .update(schema.session)
            .set({ mfaVerifiedAt: null })
            .where(eq(schema.session.id, member.actor.sessionId));
        if (change === "age")
          await db
            .update(schema.session)
            .set({ createdAt: new Date(Date.now() - 900_001) })
            .where(eq(schema.session.id, member.actor.sessionId));
        await blocker.query("COMMIT");
        expect((await pending).ok).toBe(false);
        expect(
          (
            await db
              .select()
              .from(schema.user)
              .where(eq(schema.user.id, victim.user.id))
          )[0]?.status,
        ).toBe("ACTIVE");
        expect(
          await db
            .select()
            .from(schema.securityAudit)
            .where(eq(schema.securityAudit.subjectId, victim.user.id)),
        ).toEqual([]);
      } finally {
        await blocker.query("ROLLBACK");
        blocker.release();
        await pending;
      }
    },
  );

  it("keeps verification and reset replies generic while delivery is blocked/failing", async () => {
    const member = await register(false);
    const deferred: (() => Promise<void>)[] = [];
    const logs = vi.mocked(console.info);
    logs.mockClear();
    const failing = makeAuth({
      deferEmail: (task) => {
        deferred.push(task);
      },
      email: {
        send: async () => {
          throw new Error("private-provider-response");
        },
      },
    });
    const send = (path: string, email: string) =>
      handleIdentityRequest(
        new Request(`${origin}/api/auth${path}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin,
            "x-real-ip": `192.0.2.${(ipCounter++ % 200) + 1}`,
          },
          body: JSON.stringify({ email }),
        }),
        () => ({ auth: failing, db, ipHeader: "x-real-ip" }),
      );
    for (const path of [
      "/send-verification-email",
      "/request-password-reset",
    ]) {
      const known = await send(path, member.email);
      const missing = await send(path, `${randomUUID()}@example.com`);
      expect(known.status).toBe(200);
      expect(missing.status).toBe(200);
      expect(await known.json()).toEqual(await missing.json());
    }
    expect(deferred).toHaveLength(2);
    expect(
      logs.mock.calls.some(([entry]) =>
        String(entry).includes('"operation":"email.send"'),
      ),
    ).toBe(false);
    for (const task of deferred) await task();
    const emitted = logs.mock.calls.map(
      ([entry]) =>
        JSON.parse(String(entry)) as { operation: string; status: string },
    );
    expect(
      emitted
        .filter((entry) => entry.operation === "email.send")
        .map((entry) => entry.status),
    ).toEqual(["failed", "failed"]);
    expect(JSON.stringify(logs.mock.calls)).not.toContain(member.email);
    expect(JSON.stringify(logs.mock.calls)).not.toContain(
      "private-provider-response",
    );
  });

  it("uses unique subject-bound links and consumes each once across concurrent resend/verification", async () => {
    const member = await register(false);
    await Promise.all([
      request("/send-verification-email", { email: member.email }),
      request("/send-verification-email", { email: member.email }),
    ]);
    const links = outbox
      .filter((mail) => mail.to === member.email)
      .map((mail) => mail.url);
    expect(
      new Set(links.map((url) => new URL(url).searchParams.get("token"))).size,
    ).toBe(3);
    const results = await Promise.all([
      request(links[0]!),
      request(links[0]!),
      request("/send-verification-email", { email: member.email }),
    ]);
    expect(
      results.slice(0, 2).filter((result) => result.response.status < 400),
    ).toHaveLength(1);
    expect(
      results.slice(0, 2).filter((result) => result.response.status === 400),
    ).toHaveLength(1);
    expect((await request(links[0]!)).response.status).toBe(400);
    const other = await register(false);
    await db
      .update(schema.user)
      .set({ email: `${randomUUID()}@example.com` })
      .where(eq(schema.user.id, other.user.id));
    expect((await request(other.message.url)).response.status).toBe(400);
    expect(
      (
        await db
          .select()
          .from(schema.user)
          .where(eq(schema.user.id, other.user.id))
      )[0]?.emailVerified,
    ).toBe(false);
  });
});
afterAll(async () => {
  await pool.end();
  await admin.query(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`);
  await dropWorkoutOwners?.();
  await admin.end();
  vi.restoreAllMocks();
});

describe("real PostgreSQL identity foundation", () => {
  it("migrates empty PostgreSQL and installs integrity/authority triggers", async () => {
    const tables = await pool.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
    );
    expect(
      tables.rows.map((row: { tablename: string }) => row.tablename).sort(),
    ).toEqual([
      "anthropometric_observation",
      "auth_account",
      "auth_rate_limit",
      "auth_session",
      "auth_two_factor",
      "auth_user",
      "auth_verification",
      "equipment",
      "equipment_translation",
      "exercise",
      "exercise_equipment",
      "exercise_muscle",
      "exercise_translation",
      "fitness_profile",
      "muscle",
      "muscle_translation",
      "planned_exercise",
      "profile_equipment",
      "program_day",
      "program_revision",
      "security_audit",
      "template_publication",
      "training_program",
      "user_role",
      "workout_mutation_receipt",
      "workout_owner_state",
      "workout_session",
      "workout_session_set",
    ]);
    const { user } = await register(false);
    expect(
      await db
        .select({ role: schema.userRole.role })
        .from(schema.userRole)
        .where(eq(schema.userRole.userId, user.id)),
    ).toEqual([{ role: "USER" }]);
    const [account] = await db
      .select()
      .from(schema.account)
      .where(eq(schema.account.userId, user.id));
    expect(account?.password).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$/);
    expect(
      await db
        .select()
        .from(schema.session)
        .where(eq(schema.session.userId, user.id)),
    ).toEqual([]);
  });
  it.each([
    { role: "ADMIN" },
    { roles: ["SUPERADMIN"] },
    { permissions: ["roles.manage"] },
    { status: "ACTIVE" },
    { emailVerified: true },
    { twoFactorEnabled: true },
  ])("rejects client authority fields: %j", async (attempt) => {
    const email = `${randomUUID()}@example.com`;
    const result = await request("/sign-up/email", {
      email,
      name: "Escalation",
      password,
      ...attempt,
    });
    expect(result.response.status).toBe(400);
    expect(
      await db.select().from(schema.user).where(eq(schema.user.email, email)),
    ).toEqual([]);
  });
  it("normalizes email and returns a generic duplicate signup without duplicate authority", async () => {
    const { email, user } = await register(false);
    const result = await request("/sign-up/email", {
      email: email.toUpperCase(),
      name: "Duplicate",
      password,
    });
    expect(result.response.status).toBe(200);
    expect(
      (await db.select().from(schema.user).where(eq(schema.user.email, email)))
        .length,
    ).toBe(1);
    expect(
      (
        await db
          .select()
          .from(schema.userRole)
          .where(eq(schema.userRole.userId, user.id))
      ).length,
    ).toBe(1);
  });
  it("denies unverified login and independently denies an unverified Actor with an existing DB session", async () => {
    const { email, user } = await register(false);
    expect((await login(email)).response.status).toBe(403);
    const id = randomUUID();
    const clock = sessionFixtureClock();
    await db.insert(schema.session).values({
      id,
      userId: user.id,
      token: randomUUID(),
      ...clock,
      expiresAt: new Date(clock.createdAt.getTime() + 60_000),
    });
    expect(
      await resolveActor(
        db,
        async () => ({ userId: user.id, sessionId: id }),
        clock.createdAt,
      ),
    ).toBeNull();
  });
  it("verifies once, authenticates with opaque cookies, resolves an Actor, and logs out", async () => {
    const { email, user, message } = await register();
    expect((await request(message.url)).response.status).toBe(400);
    const signed = await login(email);
    expect(signed.response.status).toBe(200);
    const setCookie = signed.response.headers.getSetCookie().join(";");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
    expect(signed.data).not.toHaveProperty("token");
    const actor = await lookupActor(signed.cookie);
    expect(actor).toMatchObject({
      userId: user.id,
      roles: ["USER"],
      permissions: [],
      status: "ACTIVE",
    });
    expect(actor).not.toHaveProperty("token");
    const current = await request("/get-session", undefined, signed.cookie);
    expect(current.data).toEqual({
      user: {
        id: user.id,
        displayName: "Test User",
        email,
        emailVerified: true,
      },
    });
    expect(
      (await request("/sign-out", {}, signed.cookie)).response.status,
    ).toBe(200);
    expect(await lookupActor(signed.cookie)).toBeNull();
  });
  it("denies expired verification claims and unsafe origins/return URLs", async () => {
    const { message, email } = await register(false);
    await db
      .update(schema.verification)
      .set({ expiresAt: new Date(0) })
      .where(sql`${schema.verification.identifier} LIKE 'apex-email:%'`);
    expect((await request(message.url)).response.status).toBe(400);
    expect(
      (
        await request("/sign-in/email", { email, password }, "", {
          origin: "https://evil.example",
        })
      ).response.status,
    ).toBe(403);
    expect(
      (
        await request("/request-password-reset", {
          email,
          redirectTo: "https://evil.example",
        })
      ).response.status,
    ).toBe(403);
  });
  it("re-evaluates roles and status immediately without cached cookie authority", async () => {
    const { email, user } = await register();
    const signed = await login(email);
    await db.insert(schema.userRole).values({ userId: user.id, role: "ADMIN" });
    const staff = await lookupActor(signed.cookie);
    expect(staff?.permissions).toContain("users.manage");
    if (!staff) throw new Error("Missing Actor.");
    expect(requirePermission(staff, "users.manage").ok).toBe(false);
    expect((await suspendAccount(db, staff, user.id, randomUUID())).ok).toBe(
      false,
    );
    await db
      .delete(schema.userRole)
      .where(
        and(
          eq(schema.userRole.userId, user.id),
          eq(schema.userRole.role, "ADMIN"),
        ),
      );
    expect((await lookupActor(signed.cookie))?.permissions).toEqual([]);
    await db
      .update(schema.user)
      .set({ status: "SUSPENDED" })
      .where(eq(schema.user.id, user.id));
    expect(await lookupActor(signed.cookie)).toBeNull();
    expect(
      (await request("/get-session", undefined, signed.cookie)).data,
    ).toBeNull();
    expect((await login(email)).response.status).toBeGreaterThanOrEqual(400);
  });
  it("enforces absolute lifetime even when rolling session expiry is in the future", async () => {
    const { email, user } = await register();
    const signed = await login(email);
    await db
      .update(schema.session)
      .set({
        createdAt: new Date(Date.now() - 31 * 86_400_000),
        expiresAt: new Date(Date.now() + 86_400_000),
      })
      .where(eq(schema.session.userId, user.id));
    expect(await lookupActor(signed.cookie)).toBeNull();
    expect(
      (
        await request(
          "/change-password",
          { currentPassword: password, newPassword: "New-test-password-123!" },
          signed.cookie,
        )
      ).response.status,
    ).toBe(401);
  });
  it("revokes all sessions and appends immutable audit history transactionally", async () => {
    const { email, user } = await register();
    const first = await login(email);
    const second = await login(email);
    const actor = await lookupActor(first.cookie);
    if (!actor) throw new Error("Missing Actor.");
    expect((await revokeAllSessions(db, actor, randomUUID())).ok).toBe(true);
    expect(await lookupActor(first.cookie)).toBeNull();
    expect(await lookupActor(second.cookie)).toBeNull();
    const [audit] = await db
      .select()
      .from(schema.securityAudit)
      .where(eq(schema.securityAudit.subjectId, user.id));
    expect(audit?.operation).toBe("sessions.revoked");
    await expect(
      db
        .delete(schema.securityAudit)
        .where(eq(schema.securityAudit.subjectId, user.id)),
    ).rejects.toThrow();
  });
  it("rolls back session deletion when the security audit insert fails", async () => {
    const { email } = await register();
    const signed = await login(email);
    const actor = await lookupActor(signed.cookie);
    if (!actor) throw new Error("Missing Actor.");
    const failingRequestId = randomUUID();
    await pool.query(
      `ALTER TABLE security_audit ADD CONSTRAINT test_audit_failure CHECK (request_id <> '${failingRequestId}'::uuid)`,
    );
    try {
      await expect(
        revokeAllSessions(db, actor, failingRequestId),
      ).rejects.toThrow();
    } finally {
      await pool.query(
        "ALTER TABLE security_audit DROP CONSTRAINT test_audit_failure",
      );
    }
    expect(await lookupActor(signed.cookie)).not.toBeNull();
    const second = await login(email);
    expect(
      (await request("/revoke-sessions", {}, signed.cookie)).response.status,
    ).toBe(200);
    expect(await lookupActor(signed.cookie)).toBeNull();
    expect(await lookupActor(second.cookie)).toBeNull();
  });
  it("resets with a single-use token, rejects invalid/expired tokens and invalidates old sessions/password", async () => {
    const { email, user } = await register();
    const signed = await login(email);
    const known = await request("/request-password-reset", {
      email,
      redirectTo: "/az",
    });
    const unknown = await request("/request-password-reset", {
      email: "nobody@example.com",
    });
    expect(known.data).toEqual(unknown.data);
    const message = outbox.findLast(
      (mail) => mail.to === email && mail.kind === "reset",
    );
    if (!message) throw new Error("Reset email not captured.");
    const callback = await request(message.url);
    expect(callback.response.status).toBe(302);
    expect(
      new URL(callback.response.headers.get("location") ?? "", origin).origin,
    ).toBe(origin);
    const token = new URL(message.url).pathname.split("/").at(-1);
    expect(
      (
        await db
          .select({ identifier: schema.verification.identifier })
          .from(schema.verification)
          .where(eq(schema.verification.value, user.id))
      ).some((record) => record.identifier.includes(token ?? "")),
    ).toBe(false);
    expect(
      (
        await request("/reset-password", {
          token: "invalid",
          newPassword: "new-test-password-123!",
        })
      ).response.status,
    ).toBe(400);
    expect(
      (
        await request("/reset-password", {
          token,
          newPassword: "new-test-password-123!",
        })
      ).response.status,
    ).toBe(200);
    expect(
      (
        await request("/reset-password", {
          token,
          newPassword: "another-test-password-123!",
        })
      ).response.status,
    ).toBe(400);
    expect(await lookupActor(signed.cookie)).toBeNull();
    expect((await login(email)).response.status).toBe(401);
    expect((await login(email, "new-test-password-123!")).response.status).toBe(
      200,
    );
    await request("/request-password-reset", { email });
    const expired = outbox.findLast(
      (mail) => mail.to === email && mail.kind === "reset",
    );
    if (!expired) throw new Error("Reset email not captured.");
    const expiredToken = new URL(expired.url).pathname.split("/").at(-1);
    await db
      .update(schema.verification)
      .set({ expiresAt: new Date(0) })
      .where(eq(schema.verification.value, user.id));
    expect(
      (
        await request("/reset-password", {
          token: expiredToken,
          newPassword: password,
        })
      ).response.status,
    ).toBe(400);
  });
  it("revokes every session after a password change", async () => {
    const { email } = await register();
    const signed = await login(email);
    const second = await login(email);
    expect(
      (
        await request(
          "/change-password",
          { currentPassword: password, newPassword: "changed-password-123!" },
          signed.cookie,
        )
      ).response.status,
    ).toBe(200);
    expect(await lookupActor(signed.cookie)).toBeNull();
    expect(await lookupActor(second.cookie)).toBeNull();
    expect((await login(email)).response.status).toBe(401);
    expect((await login(email, "changed-password-123!")).response.status).toBe(
      200,
    );
  });
  it("enrolls staff MFA through the official plugin and requires a completed second-factor challenge", async () => {
    const { email, user } = await register();
    await db.insert(schema.userRole).values({ userId: user.id, role: "ADMIN" });
    const signed = await login(email);
    const enrolled = await request(
      "/two-factor/enable",
      { password },
      signed.cookie,
    );
    expect(enrolled.response.status).toBe(200);
    const data = z
      .object({ totpURI: z.string(), backupCodes: z.array(z.string()) })
      .parse(enrolled.data);
    const secret = new URL(data.totpURI).searchParams.get("secret");
    if (!secret) throw new Error("No TOTP secret in enrollment URI.");
    const validCode = await createOTP(
      new TextDecoder().decode(base32.decode(secret)),
    ).totp();
    const rejected = await request(
      "/two-factor/verify-totp",
      { code: validCode === "000000" ? "111111" : "000000" },
      signed.cookie,
    );
    expect(rejected.response.status).toBe(401);
    expect(
      (
        await db
          .select()
          .from(schema.session)
          .where(eq(schema.session.userId, user.id))
      )[0]?.mfaVerifiedAt,
    ).toBeNull();
    const verified = await request(
      "/two-factor/verify-totp",
      { code: validCode },
      signed.cookie,
    );
    expect(verified.response.status).toBe(200);
    const enrollmentCookie = verified.cookie || signed.cookie;
    const enrolledActor = await lookupActor(enrollmentCookie);
    if (!enrolledActor) throw new Error("Missing enrolled Actor.");
    expect(requirePermission(enrolledActor, "users.manage").ok).toBe(true);
    await request("/sign-out", {}, enrollmentCookie);
    const challenge = await login(email);
    expect(challenge.data).toMatchObject({ twoFactorRedirect: true });
    expect(await lookupActor(challenge.cookie)).toBeNull();
    // Backup codes are generated by Better Auth and consumed atomically by its plugin.
    const completed = await request(
      "/two-factor/verify-backup-code",
      { code: data.backupCodes[0] },
      challenge.cookie,
    );
    expect(completed.response.status).toBe(200);
    const actor = await lookupActor(completed.cookie);
    if (!actor) throw new Error("Missing MFA Actor.");
    expect(requirePermission(actor, "users.manage").ok).toBe(true);
    await db
      .insert(schema.userRole)
      .values({ userId: user.id, role: "SUPERADMIN" });
    const superadmin = await lookupActor(completed.cookie);
    if (!superadmin) throw new Error("Missing SUPERADMIN Actor.");
    expect(
      (await suspendAccount(db, superadmin, user.id, randomUUID())).ok,
    ).toBe(false);
    const victim = await register();
    const victimSession = await login(victim.email);
    expect(
      (await suspendAccount(db, actor, victim.user.id, randomUUID())).ok,
    ).toBe(true);
    expect(await lookupActor(victimSession.cookie)).toBeNull();
    expect(
      await db
        .select()
        .from(schema.session)
        .where(eq(schema.session.userId, victim.user.id)),
    ).toEqual([]);
    expect(
      (await request("/two-factor/disable", { password }, completed.cookie))
        .response.status,
    ).toBe(200);
    expect(await lookupActor(completed.cookie)).toBeNull();
  });
  it("enforces PostgreSQL constraints on roles, normalized email and foreign keys", async () => {
    const { user } = await register();
    await expect(
      db.insert(schema.userRole).values({ userId: user.id, role: "USER" }),
    ).rejects.toThrow();
    await expect(
      pool.query("INSERT INTO user_role (user_id, role) VALUES ($1, 'ROOT')", [
        user.id,
      ]),
    ).rejects.toThrow();
    await expect(
      db
        .insert(schema.userRole)
        .values({ userId: randomUUID(), role: "ADMIN" }),
    ).rejects.toThrow();
    await expect(
      db
        .update(schema.user)
        .set({ email: "UPPER@example.com" })
        .where(eq(schema.user.id, user.id)),
    ).rejects.toThrow();
  });
  it("uses durable atomic rate limits under concurrent requests", async () => {
    const results = await Promise.all(
      Array.from({ length: 12 }, () =>
        request(
          "/sign-in/email",
          { email: "missing@example.com", password },
          "",
          { "x-real-ip": "192.0.2.77" },
        ),
      ),
    );
    expect(
      results.filter((result) => result.response.status === 401),
    ).toHaveLength(10);
    expect(
      results.filter((result) => result.response.status === 429),
    ).toHaveLength(2);
    expect((await db.select().from(schema.rateLimit)).length).toBeGreaterThan(
      0,
    );
    await db
      .update(schema.rateLimit)
      .set({ lastRequest: Date.now() - 61_000 })
      .where(eq(schema.rateLimit.key, "192.0.2.77|/sign-in/email"));
    const rollover = await Promise.all(
      Array.from({ length: 12 }, () =>
        request(
          "/sign-in/email",
          { email: "missing@example.com", password },
          "",
          { "x-real-ip": "192.0.2.77" },
        ),
      ),
    );
    expect(
      rollover.filter((result) => result.response.status === 401),
    ).toHaveLength(10);
    expect(
      rollover.filter((result) => result.response.status === 429),
    ).toHaveLength(2);
  });
  it("sets production Secure cookies and fails closed when ingress identity is missing", async () => {
    const email = `${randomUUID()}@example.com`;
    const secureAuth = createIdentityAuth({
      db,
      origin: "https://apex.example",
      secret: "separate-test-secret-with-more-than-32-characters",
      secureCookies: true,
      ipHeader: "x-real-ip",
      deferEmail: (task) => {
        deliveries.push(task);
      },
      email: { send: async () => {} },
    });
    await secureAuth.handler(
      new Request("https://apex.example/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://apex.example",
          "x-real-ip": "192.0.2.51",
        },
        body: JSON.stringify({ email, password, name: "Cookie test" }),
      }),
    );
    await db
      .update(schema.user)
      .set({ emailVerified: true })
      .where(eq(schema.user.email, email));
    const response = await secureAuth.handler(
      new Request("https://apex.example/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://apex.example",
          "x-real-ip": "192.0.2.50",
        },
        body: JSON.stringify({ email, password }),
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie().join(";")).toContain("Secure");
    const missing = await handleIdentityRequest(
      new Request(`${origin}/api/auth/get-session`),
      () => ({ auth, db, ipHeader: "x-real-ip" }),
    );
    expect(missing.status).toBe(503);
    expect(await missing.json()).toEqual({ code: "DEPENDENCY_UNAVAILABLE" });
  });
});

describe("administrative concurrency", () => {
  it("preserves the last active SUPERADMIN across competing suspensions and role deletion", async () => {
    // Prior scenarios leave historical staff fixtures. Isolate the active invariant.
    const historical = await db
      .select({ userId: schema.userRole.userId })
      .from(schema.userRole)
      .where(eq(schema.userRole.role, "SUPERADMIN"));
    for (const row of historical)
      await db
        .update(schema.user)
        .set({ status: "SUSPENDED" })
        .where(eq(schema.user.id, row.userId));
    const first = await enrollStaff();
    const second = await enrollStaff();
    await db.insert(schema.userRole).values([
      { userId: first.user.id, role: "SUPERADMIN" },
      { userId: second.user.id, role: "SUPERADMIN" },
    ]);
    const a = await lookupActor(first.cookie);
    const b = await lookupActor(second.cookie);
    if (!a || !b) throw new Error("Missing administrator Actors.");
    const results = await Promise.all([
      suspendAccount(db, a, second.user.id, randomUUID()),
      suspendAccount(db, b, first.user.id, randomUUID()),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    const active = await pool.query(
      "SELECT u.id FROM auth_user u JOIN user_role r ON r.user_id = u.id WHERE u.status = 'ACTIVE' AND r.role = 'SUPERADMIN'",
    );
    expect(active.rows).toHaveLength(1);
    await expect(
      pool.query(
        "DELETE FROM user_role WHERE user_id = $1 AND role = 'SUPERADMIN'",
        [active.rows[0]?.id],
      ),
    ).rejects.toThrow("last active SUPERADMIN");
  });
});
