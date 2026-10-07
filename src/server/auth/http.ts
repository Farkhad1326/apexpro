import "server-only";
import { isIP } from "node:net";
import { randomUUID } from "node:crypto";
import type { IdentityAuth } from "@/server/auth/create-auth";
import type { Database } from "@/db/client";
import { resolveActor } from "@/server/auth/actor";
import { accountSummary } from "@/lib/identity";
import { logSecurity } from "@/server/logging/security";

const exposed = new Set([
  "POST /sign-up/email",
  "POST /sign-in/email",
  "POST /sign-out",
  "GET /get-session",
  "GET /verify-email",
  "POST /send-verification-email",
  "POST /request-password-reset",
  "POST /reset-password",
  "POST /change-password",
  "POST /revoke-sessions",
  "POST /two-factor/enable",
  "POST /two-factor/disable",
  "POST /two-factor/get-totp-uri",
  "POST /two-factor/verify-totp",
  "POST /two-factor/verify-backup-code",
  "POST /two-factor/generate-backup-codes",
]);

export async function handleIdentityRequest(
  request: Request,
  dependencies: () => {
    auth: IdentityAuth;
    db: Database;
    ipHeader: string;
  },
): Promise<Response> {
  const requestId = randomUUID();
  const started = performance.now();
  const respond = (data: unknown, status: number, headers = new Headers()) => {
    headers.set("x-request-id", requestId);
    headers.set("cache-control", "no-store");
    logSecurity({
      requestId,
      operation: "auth.request",
      status: status < 400 ? "ok" : "denied",
      durationMs: Math.round(performance.now() - started),
    });
    return Response.json(data, { status, headers });
  };
  try {
    const path = new URL(request.url).pathname.slice("/api/auth".length);
    if (
      !exposed.has(`${request.method} ${path}`) &&
      !(
        request.method === "GET" &&
        /^\/reset-password\/[a-zA-Z0-9_-]+$/.test(path)
      )
    )
      return respond({ code: "NOT_FOUND" }, 404);
    const { auth, db, ipHeader } = dependencies();
    // This header must be overwritten by the trusted ingress. Never accept arbitrary X-Forwarded-For.
    const ip = request.headers.get(ipHeader);
    if (!ip || !isIP(ip.trim()))
      return respond({ code: "DEPENDENCY_UNAVAILABLE" }, 503);
    const response = await auth.handler(request, requestId);
    const headers = new Headers(response.headers);
    if (response.status >= 400)
      return respond(
        {
          code:
            response.status === 429
              ? "RATE_LIMITED"
              : response.status >= 500
                ? "DEPENDENCY_UNAVAILABLE"
                : response.status === 401
                  ? "UNAUTHENTICATED"
                  : response.status === 403
                    ? "FORBIDDEN"
                    : "VALIDATION_FAILED",
        },
        response.status,
        headers,
      );
    if (
      (response.status >= 300 && response.status < 400) ||
      !headers.get("content-type")?.includes("application/json")
    ) {
      headers.set("x-request-id", requestId);
      headers.set("cache-control", "no-store");
      return new Response(response.body, { status: response.status, headers });
    }
    const body: unknown = await response.json();
    if (path === "/get-session") {
      const actor = await resolveActor(db, async () => {
        const current = await auth.api.getSession({
          headers: request.headers,
          query: { disableCookieCache: true },
        });
        return current
          ? { sessionId: current.session.id, userId: current.user.id }
          : null;
      });
      if (!actor || !body || typeof body !== "object" || !("user" in body))
        return respond(null, 200, headers);
      return respond({ user: safeUser(body.user) }, 200, headers);
    }
    if (!body || typeof body !== "object")
      return respond(body, response.status, headers);
    // Explicit outputs keep Better Auth's token/provider/session rows behind this adapter.
    const safe: Record<string, unknown> = {};
    for (const key of [
      "status",
      "twoFactorRedirect",
      "twoFactorMethods",
      "method",
      "totpURI",
      "backupCodes",
    ]) {
      if (key in body) safe[key] = body[key as keyof typeof body];
    }
    if ("user" in body) safe.user = safeUser(body.user);
    if (
      path === "/request-password-reset" ||
      path === "/send-verification-email"
    )
      return respond({ status: true }, 200, headers);
    return respond(safe, response.status, headers);
  } catch {
    logSecurity({
      requestId,
      operation: "auth.request",
      status: "failed",
      category: "dependency",
    });
    return Response.json(
      { code: "DEPENDENCY_UNAVAILABLE", requestId },
      {
        status: 503,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
}

function safeUser(value: unknown) {
  if (
    !value ||
    typeof value !== "object" ||
    !("id" in value) ||
    !("name" in value) ||
    !("email" in value) ||
    !("emailVerified" in value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.email !== "string" ||
    typeof value.emailVerified !== "boolean"
  )
    return null;
  return accountSummary({
    id: value.id,
    name: value.name,
    email: value.email,
    emailVerified: value.emailVerified,
  });
}
