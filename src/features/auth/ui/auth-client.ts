"use client";

import {
  authFetch,
  beginAuthRedirect,
  broadcastAuthTransition,
} from "@/lib/auth-transition";
import {
  mapAuthErrorKey,
  normalizeBackupCode,
  normalizeEmail,
  normalizeTotpCode,
  type AuthErrorContext,
  type AuthErrorKey,
} from "@/features/auth/domain/contracts";

export type AuthClientResult<T> =
  | { readonly ok: true; readonly data: T }
  | {
      readonly ok: false;
      readonly status: number;
      readonly errorKey: AuthErrorKey;
    };

export type SignInResponse = Readonly<{
  twoFactorRequired: boolean;
}>;

export type TwoFactorEnrollment = Readonly<{
  totpURI: string;
  backupCodes: readonly string[];
}>;

export type GeneratedBackupCodes = Readonly<{
  backupCodes: readonly string[];
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readErrorCode(body: unknown): string | undefined {
  if (!isRecord(body)) return undefined;
  return typeof body.code === "string" ? body.code : undefined;
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function requestAuth<T>(
  path: string,
  options: {
    method: "GET" | "POST";
    body?: Record<string, unknown>;
    signal?: AbortSignal;
  },
  context: AuthErrorContext,
  parse: (body: unknown) => T | null,
): Promise<AuthClientResult<T>> {
  const init: RequestInit = {
    method: options.method,
    credentials: "same-origin",
    cache: "no-store",
  };
  if (options.signal) init.signal = options.signal;
  if (options.method === "POST") {
    init.headers = { "content-type": "application/json" };
    init.body = JSON.stringify(options.body ?? {});
  }

  let response: Response;
  try {
    response = await authFetch(`/api/auth${path}`, init);
  } catch {
    return { ok: false, status: 0, errorKey: "network" };
  }

  const body = await parseJsonSafe(response);
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      errorKey: mapAuthErrorKey(context, response.status, readErrorCode(body)),
    };
  }

  const parsed = parse(body);
  if (parsed === null) {
    return {
      ok: false,
      status: response.status,
      errorKey: "genericFailed",
    };
  }
  return { ok: true, data: parsed };
}

export async function signInWithEmail(input: {
  email: string;
  password: string;
}): Promise<AuthClientResult<SignInResponse>> {
  return requestAuth(
    "/sign-in/email",
    {
      method: "POST",
      body: {
        email: normalizeEmail(input.email),
        password: input.password,
      },
    },
    "signIn",
    (body) => ({
      twoFactorRequired: isRecord(body) && body.twoFactorRedirect === true,
    }),
  );
}

export async function signUpWithEmail(input: {
  name: string;
  email: string;
  password: string;
  callbackURL: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/sign-up/email",
    {
      method: "POST",
      body: {
        name: input.name.trim(),
        email: normalizeEmail(input.email),
        password: input.password,
        callbackURL: input.callbackURL,
      },
    },
    "signUp",
    () => ({ status: true }),
  );
}

export async function sendVerificationEmail(input: {
  email: string;
  callbackURL: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/send-verification-email",
    {
      method: "POST",
      body: {
        email: normalizeEmail(input.email),
        callbackURL: input.callbackURL,
      },
    },
    "resendVerification",
    () => ({ status: true }),
  );
}

export async function verifyEmailToken(
  token: string,
): Promise<AuthClientResult<{ status: true }>> {
  const query = new URLSearchParams({ token }).toString();
  return requestAuth(
    `/verify-email?${query}`,
    { method: "GET" },
    "verifyEmail",
    () => ({ status: true }),
  );
}

export async function requestPasswordReset(input: {
  email: string;
  redirectTo: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/request-password-reset",
    {
      method: "POST",
      body: {
        email: normalizeEmail(input.email),
        redirectTo: input.redirectTo,
      },
    },
    "resetRequest",
    () => ({ status: true }),
  );
}

export async function confirmPasswordReset(input: {
  token: string;
  newPassword: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/reset-password",
    {
      method: "POST",
      body: {
        token: input.token,
        newPassword: input.newPassword,
      },
    },
    "resetConfirm",
    () => ({ status: true }),
  );
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/change-password",
    {
      method: "POST",
      body: {
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
        revokeOtherSessions: true,
      },
    },
    "changePassword",
    () => ({ status: true }),
  );
}

export async function enableTwoFactor(input: {
  password: string;
}): Promise<AuthClientResult<TwoFactorEnrollment>> {
  return requestAuth(
    "/two-factor/enable",
    {
      method: "POST",
      body: { password: input.password },
    },
    "totpEnable",
    (body) => {
      if (!isRecord(body) || typeof body.totpURI !== "string") return null;
      return {
        totpURI: body.totpURI,
        backupCodes: readStringArray(body.backupCodes),
      };
    },
  );
}

export async function verifyTotpCode(input: {
  code: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/two-factor/verify-totp",
    {
      method: "POST",
      body: { code: normalizeTotpCode(input.code) },
    },
    "totpVerify",
    () => ({ status: true }),
  );
}

export async function verifyBackupCode(input: {
  code: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/two-factor/verify-backup-code",
    {
      method: "POST",
      body: { code: normalizeBackupCode(input.code) },
    },
    "backupVerify",
    () => ({ status: true }),
  );
}

export async function disableTwoFactor(input: {
  password: string;
}): Promise<AuthClientResult<{ status: true }>> {
  return requestAuth(
    "/two-factor/disable",
    {
      method: "POST",
      body: { password: input.password },
    },
    "totpDisable",
    () => ({ status: true }),
  );
}

export async function generateBackupCodes(input: {
  password: string;
}): Promise<AuthClientResult<GeneratedBackupCodes>> {
  return requestAuth(
    "/two-factor/generate-backup-codes",
    {
      method: "POST",
      body: { password: input.password },
    },
    "backupGenerate",
    (body) => {
      if (!isRecord(body)) return null;
      const codes = readStringArray(body.backupCodes);
      return codes.length > 0 ? { backupCodes: codes } : null;
    },
  );
}

export async function signOutCurrentSession(): Promise<
  AuthClientResult<{ status: true }>
> {
  return requestAuth(
    "/sign-out",
    { method: "POST", body: {} },
    "signOut",
    () => ({
      status: true,
    }),
  );
}

export async function revokeAllUserSessions(): Promise<
  AuthClientResult<{ status: true }>
> {
  return requestAuth(
    "/revoke-sessions",
    { method: "POST", body: {} },
    "revokeSessions",
    () => ({ status: true }),
  );
}

export async function confirmPrivateContext(context: string): Promise<boolean> {
  try {
    const response = await fetch("/api/private-context", {
      method: "POST",
      body: context,
      cache: "no-store",
      credentials: "same-origin",
    });
    return response.status === 204;
  } catch {
    return false;
  }
}

/**
 * Synchronizes cross-tab PrivateBoundary state and performs a full-document
 * navigation so cached RSC payloads and stale client router state are discarded.
 */
export function completeAuthNavigation(targetUrl: string): void {
  beginAuthRedirect();
  broadcastAuthTransition();
  window.location.assign(targetUrl);
}
