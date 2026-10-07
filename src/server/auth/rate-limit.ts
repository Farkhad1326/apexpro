import "server-only";
import { sql, eq } from "drizzle-orm";
import { isIP } from "node:net";
import type { Database } from "@/db/client";
import { rateLimit } from "@/db/schema/identity";

/** Autocommitted atomic admission, independent of credential transaction rollback. */
export function postgresRateLimit(db: Database) {
  return {
    async consume(key: string, rule: { window: number; max: number }) {
      const now = Date.now();
      const cutoff = now - rule.window * 1000;
      const result = await db.execute(sql`
        INSERT INTO auth_rate_limit (key, count, last_request) VALUES (${key}, 1, ${now})
        ON CONFLICT (key) DO UPDATE SET
          count = CASE WHEN auth_rate_limit.last_request <= ${cutoff} THEN 1 ELSE auth_rate_limit.count + 1 END,
          last_request = ${now}
        WHERE auth_rate_limit.last_request <= ${cutoff} OR auth_rate_limit.count < ${rule.max}
        RETURNING count
      `);
      if (result.rows.length) return { allowed: true, retryAfter: null };
      const [row] = await db
        .select({ lastRequest: rateLimit.lastRequest })
        .from(rateLimit)
        .where(eq(rateLimit.key, key));
      return {
        allowed: false,
        retryAfter: Math.max(
          1,
          Math.ceil(
            ((row?.lastRequest ?? now) + rule.window * 1000 - now) / 1000,
          ),
        ),
      };
    },
  };
}

// Preserve the exposed Better Auth 1.7.7 defaults, two-factor plugin rules,
// and APEX overrides. Vendor upgrades must review this policy contract.
export async function admitAuthRequest(
  db: Database,
  request: Request,
  ipHeader: string,
) {
  const ip = request.headers.get(ipHeader)?.trim();
  if (!ip || !isIP(ip))
    throw new Error("Trusted ingress identity unavailable.");
  const path = new URL(request.url).pathname.slice("/api/auth".length);
  let rule = { window: 60, max: 100 };
  if (path.startsWith("/two-factor/") || path === "/change-password")
    rule = { window: 10, max: 3 };
  if (path === "/sign-in/email") rule = { window: 60, max: 10 };
  if (path === "/sign-up/email") rule = { window: 60, max: 5 };
  if (path === "/request-password-reset" || path === "/send-verification-email")
    rule = { window: 60, max: 3 };
  const result = await postgresRateLimit(db).consume(`${ip}|${path}`, rule);
  if (!result.allowed)
    return Response.json(
      { code: "RATE_LIMITED" },
      { status: 429, headers: { "x-retry-after": String(result.retryAfter) } },
    );
}
