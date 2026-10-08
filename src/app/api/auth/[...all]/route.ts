import { database } from "@/db/client";
import { handleIdentityRequest } from "@/server/auth/http";
import { identityAuth } from "@/server/auth/runtime";
import { backendEnvironment, manualQaEnabled } from "@/server/config/env";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
const handler = async (request: Request) => {
  // Loopback-only QA server has no ingress proxy. One shared local rate-limit bucket.
  // Origin/CSRF checks still run in Better Auth. Never applied in production.
  if (manualQaEnabled()) {
    const headers = new Headers(request.headers);
    headers.set(
      backendEnvironment().AUTH_IP_HEADER ?? "x-real-ip",
      "127.0.0.1",
    );
    request = new Request(request.url, {
      method: request.method,
      headers,
      body: request.method === "POST" ? await request.text() : null,
    });
  }
  const response = await handleIdentityRequest(request, () => ({
    auth: identityAuth(),
    db: database(),
    ipHeader: backendEnvironment().AUTH_IP_HEADER ?? "x-real-ip",
  }));
  // Non-sensitive invalidation only. Never consulted for authentication.
  if (
    response.status < 400 &&
    (request.method === "POST" || response.headers.has("set-cookie"))
  ) {
    response.headers.append(
      "set-cookie",
      `apexpro-auth-change=${randomUUID()}; Path=/; SameSite=Lax${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`,
    );
  }
  return response;
};
export const GET = handler;
export const POST = handler;
