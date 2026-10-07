import { database } from "@/db/client";
import { handleIdentityRequest } from "@/server/auth/http";
import { identityAuth } from "@/server/auth/runtime";
import { backendEnvironment } from "@/server/config/env";

export const runtime = "nodejs";
const handler = (request: Request) =>
  handleIdentityRequest(request, () => ({
    auth: identityAuth(),
    db: database(),
    ipHeader: backendEnvironment().AUTH_IP_HEADER ?? "x-real-ip",
  }));
export const GET = handler;
export const POST = handler;
