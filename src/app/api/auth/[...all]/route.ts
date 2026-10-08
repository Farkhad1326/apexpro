import { database } from "@/db/client";
import { handleIdentityRequest } from "@/server/auth/http";
import { identityAuth } from "@/server/auth/runtime";
import { backendEnvironment, manualQaEnabled } from "@/server/config/env";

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
  return handleIdentityRequest(request, () => ({
    auth: identityAuth(),
    db: database(),
    ipHeader: backendEnvironment().AUTH_IP_HEADER ?? "x-real-ip",
  }));
};
export const GET = handler;
export const POST = handler;
