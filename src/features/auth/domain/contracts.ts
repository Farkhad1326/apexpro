import type { Locale } from "@/i18n/locales";

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_NAME_LENGTH = 100;
export const TOTP_CODE_LENGTH = 6;
export const MAX_TOTP_INPUT_LENGTH = 12;

const MAX_RETURN_TO_LENGTH = 512;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;
const ENCODED_UNSAFE_PATTERN = /%(?:0[0-9a-f]|1[0-9a-f]|2f|5c|7f)/i;
const BLOCKED_AUTH_PREFIXES = [
  "/sign-in",
  "/sign-up",
  "/verify-email",
  "/reset-password",
  "/api",
] as const;

export function defaultReturnTo(locale: Locale): string {
  return `/${locale}/my-programs`;
}

/**
 * Strictly allows only same-origin relative paths under `/${locale}/` and
 * blocks protocol-relative URLs, external origins, backslashes, control
 * characters, path traversal, auth loop pages, and `/api/` paths.
 */
export function sanitizeReturnTo(raw: unknown, locale: Locale): string {
  const fallback = defaultReturnTo(locale);
  if (typeof raw !== "string") return fallback;
  if (
    raw.length === 0 ||
    raw.length > MAX_RETURN_TO_LENGTH ||
    raw.trim() !== raw ||
    CONTROL_CHAR_PATTERN.test(raw) ||
    raw.includes("\\") ||
    ENCODED_UNSAFE_PATTERN.test(raw)
  ) {
    return fallback;
  }

  const localePrefix = `/${locale}/`;
  if (!raw.startsWith(localePrefix) || raw.startsWith("//")) return fallback;

  const pathEndIndex = raw.search(/[?#]/);
  const rawPathname = pathEndIndex === -1 ? raw : raw.slice(0, pathEndIndex);
  if (
    rawPathname.includes("//") ||
    rawPathname
      .split("/")
      .some((segment) => segment === "." || segment === "..")
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(raw, "https://apexpro.invalid");
  } catch {
    return fallback;
  }

  if (
    parsed.origin !== "https://apexpro.invalid" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.pathname !== rawPathname ||
    !parsed.pathname.startsWith(localePrefix)
  ) {
    return fallback;
  }

  let decodedPathname: string;
  try {
    decodedPathname = decodeURIComponent(parsed.pathname);
  } catch {
    return fallback;
  }

  if (
    CONTROL_CHAR_PATTERN.test(decodedPathname) ||
    decodedPathname.includes("\\") ||
    decodedPathname.includes("//") ||
    !decodedPathname.startsWith(localePrefix) ||
    decodedPathname
      .split("/")
      .some((segment) => segment === "." || segment === "..")
  ) {
    return fallback;
  }

  const subpath = decodedPathname.slice(`/${locale}`.length).toLowerCase();
  if (
    BLOCKED_AUTH_PREFIXES.some(
      (prefix) => subpath === prefix || subpath.startsWith(`${prefix}/`),
    )
  ) {
    return fallback;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

export function signInHref(locale: Locale, returnPath?: string): string {
  if (!returnPath) return `/${locale}/sign-in`;
  const safeTarget = sanitizeReturnTo(returnPath, locale);
  return `/${locale}/sign-in?returnTo=${encodeURIComponent(safeTarget)}`;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  const normalized = normalizeEmail(value);
  if (
    normalized.length === 0 ||
    normalized.length > 254 ||
    CONTROL_CHAR_PATTERN.test(normalized)
  ) {
    return false;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

export type PasswordIssue = "tooShort" | "tooLong" | null;

export function validatePassword(value: string): PasswordIssue {
  if (value.length < MIN_PASSWORD_LENGTH) return "tooShort";
  if (value.length > MAX_PASSWORD_LENGTH) return "tooLong";
  return null;
}

export type NameIssue = "required" | "tooLong" | null;

export function validateName(value: string): NameIssue {
  const trimmed = value.trim();
  if (trimmed.length === 0) return "required";
  if (trimmed.length > MAX_NAME_LENGTH) return "tooLong";
  return null;
}

export function normalizeTotpCode(value: string): string {
  return value.replace(/\s+/g, "");
}

export function isValidTotpCode(value: string): boolean {
  return /^\d{6}$/.test(normalizeTotpCode(value));
}

export function normalizeBackupCode(value: string): string {
  return value.trim();
}

export function isValidBackupCode(value: string): boolean {
  const normalized = normalizeBackupCode(value);
  return /^[A-Za-z0-9_-]{6,64}$/.test(normalized);
}

export function extractTotpSecret(totpURI: string): string | null {
  try {
    const parsed = new URL(totpURI);
    if (parsed.protocol !== "otpauth:") return null;
    const secret = parsed.searchParams.get("secret")?.trim();
    return secret ? secret : null;
  } catch {
    return null;
  }
}

export const signInNotices = [
  "password-changed",
  "mfa-disabled",
  "signed-out",
  "sessions-revoked",
] as const;

export type SignInNotice = (typeof signInNotices)[number];

export function parseSignInNotice(raw: unknown): SignInNotice | null {
  if (typeof raw !== "string") return null;
  return (signInNotices as readonly string[]).includes(raw)
    ? (raw as SignInNotice)
    : null;
}

export type VerifyEmailInitialState =
  "verified" | "confirm" | "invalid" | "resend";

export type VerifyEmailQueryResolution = Readonly<{
  initialState: VerifyEmailInitialState;
  token: string | null;
}>;

/**
 * Evaluates verification error and single-use token parameters before
 * `?verified=1` so error redirects such as `?verified=1&error=invalid_token`
 * never falsely display a verified confirmation state.
 */
export function resolveVerifyEmailQuery(query: {
  verified?: string | string[];
  token?: string | string[];
  error?: string | string[];
}): VerifyEmailQueryResolution {
  const verified = Array.isArray(query.verified)
    ? query.verified[0]
    : query.verified;
  const rawToken = Array.isArray(query.token) ? query.token[0] : query.token;
  const rawError = Array.isArray(query.error) ? query.error[0] : query.error;

  const trimmedError = typeof rawError === "string" ? rawError.trim() : "";
  if (trimmedError.length > 0) {
    return { initialState: "invalid", token: null };
  }

  const trimmedToken = typeof rawToken === "string" ? rawToken.trim() : "";
  if (trimmedToken.length > 0) {
    return { initialState: "confirm", token: trimmedToken };
  }

  if (verified === "1") {
    return { initialState: "verified", token: null };
  }

  return { initialState: "resend", token: null };
}

export type AccountSecurityState = Readonly<{
  email: string;
  displayName: string;
  twoFactorEnabled: boolean;
  mfaFresh: boolean;
  isStaff: boolean;
}>;

export type AuthErrorContext =
  | "signIn"
  | "signUp"
  | "verifyEmail"
  | "resendVerification"
  | "resetRequest"
  | "resetConfirm"
  | "changePassword"
  | "totpVerify"
  | "backupVerify"
  | "totpEnable"
  | "totpDisable"
  | "backupGenerate"
  | "signOut"
  | "revokeSessions";

export type AuthErrorKey =
  | "rateLimited"
  | "unavailable"
  | "network"
  | "invalidCredentials"
  | "unverifiedOrDenied"
  | "invalidTotp"
  | "totpLocked"
  | "invalidBackupCode"
  | "invalidVerificationToken"
  | "invalidResetToken"
  | "invalidCurrentPassword"
  | "wrongCurrentPassword"
  | "mfaRenewalRequired"
  | "sessionExpired"
  | "validationFailed"
  | "genericFailed";

export function mapAuthErrorKey(
  context: AuthErrorContext,
  status: number,
  code?: string,
): AuthErrorKey {
  if (status === 0) return "network";
  if (status === 429 || code === "RATE_LIMITED") return "rateLimited";
  if (status >= 500 || code === "DEPENDENCY_UNAVAILABLE") return "unavailable";

  switch (context) {
    case "signIn":
      if (status === 401 || code === "UNAUTHENTICATED") {
        return "invalidCredentials";
      }
      if (status === 403 || code === "FORBIDDEN") {
        return "unverifiedOrDenied";
      }
      return status === 400 ? "validationFailed" : "genericFailed";

    case "signUp":
      return status === 400 || code === "VALIDATION_FAILED"
        ? "validationFailed"
        : "genericFailed";

    case "verifyEmail":
      return status >= 400 && status < 500
        ? "invalidVerificationToken"
        : "genericFailed";

    case "resendVerification":
    case "resetRequest":
      return status === 400 ? "validationFailed" : "genericFailed";

    case "resetConfirm":
      return status >= 400 && status < 500
        ? "invalidResetToken"
        : "genericFailed";

    case "totpVerify":
      if (status === 403 || code === "FORBIDDEN") return "totpLocked";
      if (status === 400 || status === 401) return "invalidTotp";
      return "genericFailed";

    case "backupVerify":
      if (status === 403 || code === "FORBIDDEN") return "totpLocked";
      if (status === 400 || status === 401) return "invalidBackupCode";
      return "genericFailed";

    case "changePassword":
      if (status === 401 || code === "UNAUTHENTICATED") return "sessionExpired";
      if (status === 400) return "invalidCurrentPassword";
      return "genericFailed";

    case "totpEnable":
      if (status === 401 || code === "UNAUTHENTICATED") return "sessionExpired";
      if (status === 400) return "wrongCurrentPassword";
      return "genericFailed";

    case "totpDisable":
    case "backupGenerate":
      if (status === 401 || code === "UNAUTHENTICATED") return "sessionExpired";
      if (status === 403 || code === "FORBIDDEN") return "mfaRenewalRequired";
      if (status === 400) return "wrongCurrentPassword";
      return "genericFailed";

    case "signOut":
    case "revokeSessions":
      if (status === 401 || code === "UNAUTHENTICATED") return "sessionExpired";
      return "genericFailed";
  }
}
