import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Actor } from "@/lib/identity";
import { backendEnvironment } from "@/server/config/env";

/** Opaque consistency proof, never an authentication credential or owner input. */
export function renderContext(actor: Actor | null): string {
  return createHmac("sha256", backendEnvironment().AUTH_SECRET)
    .update(
      JSON.stringify([
        "apexpro.render-context.v1",
        actor?.userId ?? null,
        actor?.sessionId ?? null,
      ]),
    )
    .digest("hex");
}

export function matchesRenderContext(
  proof: unknown,
  actor: Actor | null,
): boolean {
  if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) return false;
  return timingSafeEqual(
    Buffer.from(proof, "hex"),
    Buffer.from(renderContext(actor), "hex"),
  );
}
