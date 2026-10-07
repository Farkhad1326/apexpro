import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
  createEmailVerificationToken,
} from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";
import { and, eq, gt } from "drizzle-orm";
import type { Database, IdentityTransaction } from "@/db/client";
import * as schema from "@/db/schema/identity";
import { sessionIsUsable } from "@/lib/authorization";
import type { EmailDelivery, IdentityEmail } from "@/server/email/delivery";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import {
  lockIdentity,
  identityForSession,
  appendSecurityAudit,
} from "@/server/identity/repository";
import { resolveActor } from "@/server/auth/actor";
import { revokeAllSessions } from "@/server/identity/security-service";
import { logSecurity } from "@/server/logging/security";
import { z } from "zod";
import { admitAuthRequest } from "@/server/auth/rate-limit";

const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
type AuthOptions = {
  db: Database;
  secret: string;
  origin: string;
  email: EmailDelivery;
  secureCookies: boolean;
  ipHeader: "x-vercel-forwarded-for" | "x-real-ip";
  /** Next's after() in production; tests explicitly drain deferred tasks. */
  deferEmail: (task: () => Promise<void>) => void;
  /** Deterministic synchronization seams; never supplied by runtime composition. */
  synchronization?: {
    beforeCredentialLock?: () => Promise<void>;
    afterPasswordVerified?: () => Promise<void>;
    beforeUserLock?: (userId: string) => Promise<void>;
    afterUserLock?: (userId: string) => Promise<void>;
  };
};
const claimSubject = z.object({ userId: z.uuid(), email: z.email() });
class AuthTransactionFailure extends Error {}

/** No raw vendor mutation API escapes this transaction boundary. */
export function createIdentityAuth(options: AuthOptions) {
  async function run<T>(
    operation: (auth: ReturnType<typeof transactionAuth>) => Promise<T>,
    requestId: string,
  ) {
    const messages: IdentityEmail[] = [];
    const result = await options.db.transaction(async (tx) => {
      const auth = transactionAuth(options, tx, messages, requestId);
      const value = await operation(auth);
      // Better Auth converts some thrown database errors into HTTP responses.
      // Roll back those responses too, and never expose cookies from an aborted operation.
      if (value instanceof Response && value.status >= 500)
        throw new AuthTransactionFailure();
      return value;
    });
    for (const message of messages)
      options.deferEmail(async () => {
        try {
          await options.email.send(message);
          logSecurity({ requestId, operation: "email.send", status: "ok" });
        } catch {
          logSecurity({
            requestId,
            operation: "email.send",
            status: "failed",
            category: "dependency",
          });
        }
      });
    return result;
  }
  return {
    handler: async (request: Request, requestId = randomUUID()) => {
      // Commit admission before opening any credential transaction or taking user locks.
      const denied = await admitAuthRequest(
        options.db,
        request,
        options.ipHeader,
      );
      if (denied) return denied;
      return run((auth) => auth.handler(request), requestId);
    },
    api: {
      getSession: (
        input: Parameters<
          ReturnType<typeof transactionAuth>["api"]["getSession"]
        >[0],
      ) => run((auth) => auth.api.getSession(input), randomUUID()),
    },
  };
}

function transactionAuth(
  options: AuthOptions,
  db: IdentityTransaction,
  messages: IdentityEmail[],
  requestId: string,
) {
  const lock = async (userId: string) => {
    await options.synchronization?.beforeUserLock?.(userId);
    await lockIdentity(db, userId);
    await options.synchronization?.afterUserLock?.(userId);
  };
  const invalidateChallenges = async (userId: string) => {
    // Includes outstanding reset tokens and password-authenticated MFA challenges.
    await db
      .delete(schema.verification)
      .where(eq(schema.verification.value, userId));
  };
  let resetSubject: string | undefined;
  let passwordSubject: string | undefined;
  let signingIn = false;
  const capturedMfa = new Map<string, boolean>();
  const adapterFactory = drizzleAdapter(db, {
    provider: "pg",
    schema,
    transaction: true,
  });
  const database: typeof adapterFactory = (config) => {
    const adapter = adapterFactory(config);
    const findOne = async <T>(
      input: Parameters<typeof adapter.findOne>[0],
    ): Promise<T | null> => {
      const value = await adapter.findOne<T>(input);
      // Capture the exact user snapshot the vendor returns to sign-in. Never
      // mutate that object or depend on after-hook ordering to fix authorization.
      if (input.model === "user") {
        const user = z
          .object({ id: z.string(), twoFactorEnabled: z.boolean().nullish() })
          .safeParse(value);
        if (user.success)
          capturedMfa.set(user.data.id, user.data.twoFactorEnabled === true);
      }
      return value;
    };
    return { ...adapter, findOne };
  };
  return betterAuth({
    appName: "APEXPRO",
    secret: options.secret,
    baseURL: options.origin,
    trustedOrigins: [options.origin],
    database,
    logger: { disabled: true }, // Vendor diagnostics can contain credentials/URLs. The route logs an allowlisted envelope.
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: options.secureCookies,
      disableOriginCheck: false,
      disableCSRFCheck: false,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: options.secureCookies,
      },
      ipAddress: { ipAddressHeaders: [options.ipHeader] },
    },
    user: {
      additionalFields: {
        status: {
          type: ["ACTIVE", "SUSPENDED"],
          defaultValue: "ACTIVE",
          input: false,
          returned: false,
        },
      },
    },
    session: {
      expiresIn: 7 * 24 * 60 * 60,
      updateAge: 24 * 60 * 60,
      freshAge: 15 * 60,
      cookieCache: { enabled: false },
      additionalFields: {
        mfaVerifiedAt: {
          type: "date",
          required: false,
          input: false,
          returned: false,
        },
      },
    },
    verification: { storeIdentifier: "hashed" },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      password: {
        hash: hashPassword,
        verify: async (input) => {
          if (!passwordSubject) return false;
          // The vendor may have read this hash before a concurrent reset committed.
          const [reference] = await db
            .select({ id: schema.account.id, userId: schema.account.userId })
            .from(schema.account)
            .where(
              and(
                eq(schema.account.providerId, "credential"),
                eq(schema.account.userId, passwordSubject),
                eq(schema.account.password, input.hash),
              ),
            );
          if (!reference) return false;
          await options.synchronization?.beforeCredentialLock?.();
          await lock(reference.userId);
          const [current] = await db
            .select({ password: schema.account.password })
            .from(schema.account)
            .where(eq(schema.account.id, reference.id));
          if (current?.password !== input.hash) return false;
          const [user] = await db
            .select({ enabled: schema.user.twoFactorEnabled })
            .from(schema.user)
            .where(eq(schema.user.id, reference.userId));
          if (
            signingIn &&
            (!capturedMfa.has(reference.userId) ||
              capturedMfa.get(reference.userId) !== (user?.enabled === true))
          )
            return false;
          const valid = await verifyPassword(input);
          if (valid) await options.synchronization?.afterPasswordVerified?.();
          // The user lock is held until session issuance/challenge creation and COMMIT.
          return valid;
        },
      },
      resetPasswordTokenExpiresIn: 30 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        messages.push({ to: user.email, url, kind: "reset" });
      },
      onPasswordReset: async ({ user }) => {
        if (resetSubject !== user.id) throw new AuthTransactionFailure();
        await invalidateChallenges(user.id);
        await appendSecurityAudit(db, {
          actorId: null,
          subjectId: user.id,
          operation: "password.reset",
          requestId,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }) => {
        // The emailed identity is random, not Better Auth's deterministic JWT.
        const token = randomBytes(32).toString("hex");
        await db.insert(schema.verification).values({
          id: randomUUID(),
          identifier: `apex-email:${digest(token)}`,
          value: JSON.stringify({ userId: user.id, email: user.email }),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        });
        const link = new URL(url);
        link.searchParams.set("token", token);
        messages.push({ to: user.email, url: link.href, kind: "verification" });
      },
    },
    // One durable APEX admission per HTTP request; no second vendor increment.
    rateLimit: { enabled: false },
    plugins: [
      twoFactor({
        issuer: "APEXPRO",
        accountLockout: {
          enabled: true,
          maxFailedAttempts: 10,
          durationSeconds: 900,
        },
      }),
    ],
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            await lock(session.userId);
            const [user] = await db
              .select({ status: schema.user.status })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId));
            if (!user || user.status !== "ACTIVE") return false;
            // Rotation must never copy an earlier session's second-factor assurance.
            return { data: { ...session, mfaVerifiedAt: null } };
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-up/email") {
          const allowed = [
            "email",
            "password",
            "name",
            "image",
            "callbackURL",
            "rememberMe",
          ];
          if (
            Object.keys(ctx.body ?? {}).some((key) => !allowed.includes(key))
          ) {
            throw new APIError("BAD_REQUEST", { message: "VALIDATION_FAILED" });
          }
        }
        if (typeof ctx.body?.email === "string")
          ctx.body.email = ctx.body.email.trim().toLowerCase();
        if (
          ctx.path === "/sign-in/email" &&
          typeof ctx.body?.email === "string"
        ) {
          const [subject] = await db
            .select({ id: schema.user.id })
            .from(schema.user)
            .where(eq(schema.user.email, ctx.body.email));
          passwordSubject = subject?.id;
          signingIn = true;
        }
        if (ctx.body?.trustDevice === true)
          throw new APIError("BAD_REQUEST", { message: "VALIDATION_FAILED" });
        if (ctx.path === "/verify-email") {
          const token: unknown = ctx.query?.token;
          if (!ctx.query || typeof token !== "string")
            throw new APIError("BAD_REQUEST", { message: "INVALID_TOKEN" });
          const identifier = `apex-email:${digest(token)}`;
          const [reference] = await db
            .select()
            .from(schema.verification)
            .where(eq(schema.verification.identifier, identifier));
          if (!reference)
            throw new APIError("BAD_REQUEST", { message: "INVALID_TOKEN" });
          const subject = claimSubject.parse(JSON.parse(reference.value));
          await lock(subject.userId);
          const [user] = await db
            .select({ email: schema.user.email })
            .from(schema.user)
            .where(eq(schema.user.id, subject.userId));
          if (user?.email !== subject.email)
            throw new APIError("BAD_REQUEST", { message: "INVALID_TOKEN" });
          const [claimed] = await db
            .delete(schema.verification)
            .where(
              and(
                eq(schema.verification.identifier, identifier),
                gt(schema.verification.expiresAt, new Date()),
              ),
            )
            .returning({ id: schema.verification.id });
          if (!claimed)
            throw new APIError("BAD_REQUEST", { message: "INVALID_TOKEN" });
          // The database claim is authoritative for subject and expiry. Use the
          // public vendor token generator only to enter its verified-email lifecycle.
          ctx.query.token = await createEmailVerificationToken(
            options.secret,
            subject.email,
            undefined,
            60,
          );
        }
        if (ctx.path === "/reset-password") {
          const token = ctx.body?.token ?? ctx.query?.token;
          if (typeof token === "string") {
            const reference =
              await ctx.context.internalAdapter.findVerificationValue(
                `reset-password:${token}`,
              );
            if (reference && z.uuid().safeParse(reference.value).success) {
              resetSubject = reference.value;
              await lock(reference.value);
              // The endpoint consumes/rechecks the token after this lock.
            }
          }
          // Reset authority comes solely from its token, never a cookie owner.
          // Do not load, revoke, or lock an unrelated authenticated identity.
          return;
        }
        if (
          [
            "/two-factor/verify-totp",
            "/two-factor/verify-backup-code",
          ].includes(ctx.path)
        ) {
          const cookie = ctx.context.createAuthCookie("two_factor");
          const identifier = await ctx.getSignedCookie(
            cookie.name,
            ctx.context.secret,
          );
          if (identifier) {
            const reference =
              await ctx.context.internalAdapter.findVerificationValue(
                identifier,
              );
            if (reference && z.uuid().safeParse(reference.value).success)
              await lock(reference.value);
          }
        }
        // Apply status and absolute lifetime to authenticated auth operations as well as product Actors.
        const current = signingIn
          ? null
          : await getSessionFromCtx(ctx, { disableRefresh: true });
        if (current) {
          if (ctx.path !== "/sign-in/email") passwordSubject = current.user.id;
          await lock(current.user.id);
          const [authoritativeUser] = await db
            .select({ twoFactorEnabled: schema.user.twoFactorEnabled })
            .from(schema.user)
            .where(eq(schema.user.id, current.user.id));
          const identity = await identityForSession(
            db,
            current.session.id,
            current.user.id,
          );
          if (
            !identity ||
            identity.status !== "ACTIVE" ||
            !sessionIsUsable(identity, new Date())
          ) {
            await db
              .delete(schema.session)
              .where(eq(schema.session.id, current.session.id));
            if (ctx.path === "/get-session") return ctx.json(null);
            throw new APIError("UNAUTHORIZED", { message: "UNAUTHENTICATED" });
          }
          if (ctx.path === "/revoke-sessions") {
            const actor = await resolveActor(db, async () => ({
              sessionId: current.session.id,
              userId: current.user.id,
            }));
            if (!actor || !(await revokeAllSessions(db, actor, requestId)).ok)
              throw new APIError("UNAUTHORIZED", {
                message: "UNAUTHENTICATED",
              });
            return ctx.json({ status: true });
          }
          if (
            [
              "/two-factor/disable",
              "/two-factor/get-totp-uri",
              "/two-factor/generate-backup-codes",
            ].includes(ctx.path) &&
            authoritativeUser?.twoFactorEnabled
          ) {
            const [assurance] = await db
              .select({ mfaVerifiedAt: schema.session.mfaVerifiedAt })
              .from(schema.session)
              .where(eq(schema.session.id, current.session.id));
            const age = assurance?.mfaVerifiedAt
              ? Date.now() - assurance.mfaVerifiedAt.getTime()
              : Infinity;
            if (age < 0 || age >= 15 * 60 * 1000)
              throw new APIError("FORBIDDEN", { message: "FORBIDDEN" });
          }
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.context.returned instanceof APIError) return;
        if (
          [
            "/two-factor/verify-totp",
            "/two-factor/verify-backup-code",
          ].includes(ctx.path)
        ) {
          const current =
            ctx.context.newSession ?? (await getSessionFromCtx(ctx));
          if (current)
            await db
              .update(schema.session)
              .set({ mfaVerifiedAt: new Date() })
              .where(eq(schema.session.id, current.session.id));
        }
        if (["/change-password", "/two-factor/disable"].includes(ctx.path)) {
          const current =
            ctx.context.newSession ?? (await getSessionFromCtx(ctx));
          if (current) {
            await invalidateChallenges(current.user.id);
            await db
              .delete(schema.session)
              .where(eq(schema.session.userId, current.user.id));
            await appendSecurityAudit(db, {
              actorId: current.user.id,
              subjectId: current.user.id,
              requestId,
              operation:
                ctx.path === "/change-password"
                  ? "password.changed"
                  : "mfa.disabled",
            });
          }
        }
      }),
    },
  });
}
export type IdentityAuth = ReturnType<typeof createIdentityAuth>;
