import "server-only";
import { after } from "next/server";
import { database } from "@/db/client";
import { backendEnvironment, manualQaEnabled } from "@/server/config/env";
import {
  createIdentityAuth,
  type IdentityAuth,
} from "@/server/auth/create-auth";
import { localEmail, productionEmail } from "@/server/email/delivery";
import {
  resolveActor,
  resolveActorResult,
  type ActorLookupResult,
} from "@/server/auth/actor";

let instance: IdentityAuth | undefined;
export function identityAuth() {
  const config = backendEnvironment();
  instance ??= createIdentityAuth({
    db: database(),
    secret: config.AUTH_SECRET,
    origin: config.PUBLIC_SITE_URL,
    email: manualQaEnabled() ? localEmail : productionEmail,
    deferEmail: (task) => after(task),
    secureCookies: config.NODE_ENV === "production",
    ipHeader: config.AUTH_IP_HEADER ?? "x-real-ip",
  });
  return instance;
}
export async function currentActor(headers: Headers) {
  return resolveActor(database(), async () => {
    const current = await identityAuth().api.getSession({
      headers,
      query: { disableCookieCache: true },
    });
    return current
      ? { sessionId: current.session.id, userId: current.user.id }
      : null;
  });
}

export async function safeCurrentActor(
  headers: Headers,
): Promise<ActorLookupResult> {
  return resolveActorResult(() => currentActor(headers));
}
