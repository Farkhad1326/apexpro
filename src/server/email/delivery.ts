import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { backendEnvironment, manualQaEnabled } from "@/server/config/env";

export type IdentityEmail = Readonly<{
  to: string;
  url: string;
  kind: "verification" | "reset";
}>;
export type EmailDelivery = { send(message: IdentityEmail): Promise<void> };

/** Private ignored files, never console output or a public HTTP mailbox. */
export const localEmail: EmailDelivery = {
  async send(message) {
    if (!manualQaEnabled()) throw new Error("Local email capture is disabled.");
    const directory = join(process.cwd(), ".stage2-local/manual-qa/mail");
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeFile(
      join(directory, `${Date.now()}-${randomUUID()}.json`),
      JSON.stringify(message, null, 2),
      { flag: "wx", mode: 0o600 },
    );
  },
};
/** Plain bilingual text avoids interpolating untrusted display names into HTML. */
export const productionEmail: EmailDelivery = {
  async send(message) {
    const config = backendEnvironment();
    if (!config.RESEND_API_KEY || !config.EMAIL_FROM)
      throw new Error("Email delivery is not configured.");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.EMAIL_FROM,
        to: [message.to],
        subject: `${az.SecurityEmail[message.kind]} / ${en.SecurityEmail[message.kind]}`,
        text: `${az.SecurityEmail[message.kind]}\n${en.SecurityEmail[message.kind]}\n\n${message.url}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("Email delivery failed.");
  },
};
