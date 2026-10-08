import { z } from "zod";

// Editorial web references: ASCII DNS names (IDNs use punycode), optional
// valid TCP port, and RFC 3986 URI characters/percent escapes. No credentials,
// IP literals, browser URL repair, whitespace or backslashes. Mirrored in 0008.
export const sourceReferencePattern =
  /^https:\/\/([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}(:([1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5]))?([/?#]([A-Za-z0-9._~!$&'()*+,;=:@/?#-]|%[0-9A-Fa-f]{2})*)?$/;

export const sourceReferenceSchema = z
  .string()
  .max(2048)
  .regex(sourceReferencePattern)
  .refine((value) => !/\s/.test(value))
  .refine((value) => (value.slice(8).split(/[/:?#]/)[0]?.length ?? 0) <= 253);

export function safeSourceReference(value: unknown) {
  const parsed = sourceReferenceSchema.safeParse(value);
  if (!parsed.success) return null;
  // Defense in depth for legacy/operator-corrupted data at the rendering boundary.
  try {
    const url = new URL(parsed.data);
    return { href: parsed.data, hostname: url.hostname };
  } catch {
    return null;
  }
}
