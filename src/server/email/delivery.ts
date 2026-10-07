import "server-only";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import { backendEnvironment } from "@/server/config/env";

export type IdentityEmail = Readonly<{
  to: string;
  url: string;
  kind: "verification" | "reset";
}>;
export type EmailDelivery = { send(message: IdentityEmail): Promise<void> };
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
