import { describe, expect, it } from "vitest";
import {
  defaultReturnTo,
  extractTotpSecret,
  isValidBackupCode,
  isValidEmail,
  isValidTotpCode,
  mapAuthErrorKey,
  MAX_TOTP_INPUT_LENGTH,
  normalizeEmail,
  parseSignInNotice,
  resolveVerifyEmailQuery,
  sanitizeReturnTo,
  signInHref,
  validateName,
  validatePassword,
} from "@/features/auth/domain/contracts";

describe("sanitizeReturnTo", () => {
  it("allows valid internal locale-prefixed relative paths", () => {
    expect(sanitizeReturnTo("/az/my-programs", "az")).toBe("/az/my-programs");
    expect(sanitizeReturnTo("/en/my-workouts/123", "en")).toBe(
      "/en/my-workouts/123",
    );
    expect(sanitizeReturnTo("/en/profile/security", "en")).toBe(
      "/en/profile/security",
    );
    expect(sanitizeReturnTo("/az/programs/starter?page=2#day-1", "az")).toBe(
      "/az/programs/starter?page=2#day-1",
    );
  });

  it.each([
    ["protocol-relative host", "//evil.com"],
    ["protocol-relative with locale", "//evil.com/en/my-programs"],
    ["external https URL", "https://evil.com/en/my-programs"],
    ["external http URL", "http://evil.com/en/my-programs"],
    ["javascript scheme", "javascript:alert(1)"],
    ["leading backslash", "\\\\evil.com"],
    ["embedded backslash", "/en/\\evil.com"],
    ["encoded backslash", "/en/%5cevil.com"],
    ["encoded slash smuggling", "/en/%2f/evil.com"],
    ["double slash in pathname", "/en//evil.com"],
    ["dot-dot traversal", "/en/my-programs/../sign-in"],
    ["dot segment", "/en/./my-programs"],
    ["control char CR/LF", "/en/my-programs\r\nSet-Cookie: a=1"],
    ["control char NUL", "/en/my-programs\u0000"],
    ["encoded control char", "/en/my-programs%0d%0a"],
    ["leading whitespace", " /en/my-programs"],
    ["trailing whitespace", "/en/my-programs "],
    ["auth loop sign-in", "/en/sign-in"],
    ["auth loop sign-in with query", "/en/sign-in?returnTo=/en/profile"],
    ["auth loop uppercase", "/en/SIGN-IN"],
    ["percent-encoded auth loop sign-in", "/en/%73ign-in"],
    ["percent-encoded uppercase auth loop sign-in", "/en/%53IGN-IN"],
    ["percent-encoded auth loop sign-up", "/en/sign-%75p"],
    ["percent-encoded auth loop verify-email", "/en/%76erify-email"],
    ["percent-encoded auth loop reset-password", "/en/%72eset-password"],
    ["percent-encoded api path", "/en/%61pi/private-context"],
    ["percent-encoded dot-dot traversal", "/en/my-programs/%2e%2e/sign-in"],
    ["malformed percent-encoding UTF-8", "/en/%E0%A4%A"],
    ["malformed percent-encoding hex", "/en/%ZZ"],
    ["auth loop sign-up", "/en/sign-up"],
    ["auth loop verify-email", "/en/verify-email"],
    ["auth loop reset-password", "/en/reset-password"],
    ["auth loop reset-password subpath", "/en/reset-password/token123"],
    ["api root path", "/api/auth/sign-out"],
    ["locale api path", "/en/api/private-context"],
    ["different locale path", "/az/my-programs"],
    ["bare locale without trailing slash", "/en"],
    ["empty string", ""],
    ["overlong path", `/en/${"a".repeat(600)}`],
  ])("blocks unsafe returnTo (%s) and falls back cleanly", (_label, value) => {
    expect(sanitizeReturnTo(value, "en")).toBe(defaultReturnTo("en"));
  });

  it("falls back for non-string inputs", () => {
    expect(sanitizeReturnTo(undefined, "az")).toBe("/az/my-programs");
    expect(sanitizeReturnTo(null, "az")).toBe("/az/my-programs");
    expect(sanitizeReturnTo(["/az/profile"], "az")).toBe("/az/my-programs");
  });
});

describe("signInHref", () => {
  it("builds locale-preserving encoded returnTo URLs for valid internal paths", () => {
    expect(signInHref("az")).toBe("/az/sign-in");
    expect(signInHref("az", "/az/profile")).toBe(
      "/az/sign-in?returnTo=%2Faz%2Fprofile",
    );
    expect(signInHref("en", "/en/my-workouts/session-1")).toBe(
      "/en/sign-in?returnTo=%2Fen%2Fmy-workouts%2Fsession-1",
    );
    expect(signInHref("en", "/en/programs/strength-101")).toBe(
      "/en/sign-in?returnTo=%2Fen%2Fprograms%2Fstrength-101",
    );
  });

  it.each([
    "//evil.com",
    "https://evil.com/en/profile",
    "/en/sign-in",
    "/az/profile",
    "/en/my-programs/../sign-in",
  ])("sanitizes unsafe returnPath (%s) to the locale default", (unsafe) => {
    expect(signInHref("en", unsafe)).toBe(
      `/en/sign-in?returnTo=${encodeURIComponent(defaultReturnTo("en"))}`,
    );
  });
});

describe("auth field validators", () => {
  it("normalizes and validates email addresses", () => {
    expect(normalizeEmail("  User@Example.COM  ")).toBe("user@example.com");
    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("  USER+tag@sub.example.az ")).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("user@domain")).toBe(false);
    expect(isValidEmail("user@\r\nexample.com")).toBe(false);
    expect(isValidEmail(`${"a".repeat(250)}@example.com`)).toBe(false);
  });

  it("enforces the server 12-to-128 character password policy", () => {
    expect(validatePassword("")).toBe("tooShort");
    expect(validatePassword("12345678901")).toBe("tooShort");
    expect(validatePassword("123456789012")).toBeNull();
    expect(validatePassword("a".repeat(128))).toBeNull();
    expect(validatePassword("a".repeat(129))).toBe("tooLong");
  });

  it("validates account display names", () => {
    expect(validateName("   ")).toBe("required");
    expect(validateName("Farhad")).toBeNull();
    expect(validateName("a".repeat(100))).toBeNull();
    expect(validateName("a".repeat(101))).toBe("tooLong");
  });

  it("validates 6-digit TOTP codes and backup recovery codes", () => {
    expect(MAX_TOTP_INPUT_LENGTH).toBe(12);
    expect(isValidTotpCode("123456")).toBe(true);
    expect(isValidTotpCode("123 456")).toBe(true);
    expect(isValidTotpCode("12345")).toBe(false);
    expect(isValidTotpCode("1234567")).toBe(false);
    expect(isValidTotpCode("12345a")).toBe(false);

    expect(isValidBackupCode("abc12-def34")).toBe(true);
    expect(isValidBackupCode("short")).toBe(false);
    expect(isValidBackupCode("bad code with spaces")).toBe(false);
  });

  it("extracts manual TOTP secret only from otpauth URIs", () => {
    expect(
      extractTotpSecret(
        "otpauth://totp/APEXPRO:user%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=APEXPRO",
      ),
    ).toBe("JBSWY3DPEHPK3PXP");
    expect(extractTotpSecret("https://example.com/?secret=LEAK")).toBeNull();
    expect(extractTotpSecret("otpauth://totp/APEXPRO:user")).toBeNull();
    expect(extractTotpSecret("not-a-uri")).toBeNull();
  });

  it("parses only allowlisted sign-in notices", () => {
    expect(parseSignInNotice("password-changed")).toBe("password-changed");
    expect(parseSignInNotice("mfa-disabled")).toBe("mfa-disabled");
    expect(parseSignInNotice("signed-out")).toBe("signed-out");
    expect(parseSignInNotice("sessions-revoked")).toBe("sessions-revoked");
    expect(parseSignInNotice("arbitrary-xss")).toBeNull();
    expect(parseSignInNotice(undefined)).toBeNull();
  });
});

describe("mapAuthErrorKey", () => {
  it("maps HTTP statuses and server error envelopes cleanly per context", () => {
    expect(mapAuthErrorKey("signIn", 0)).toBe("network");
    expect(mapAuthErrorKey("signIn", 429, "RATE_LIMITED")).toBe("rateLimited");
    expect(mapAuthErrorKey("signIn", 503, "DEPENDENCY_UNAVAILABLE")).toBe(
      "unavailable",
    );
    expect(mapAuthErrorKey("signIn", 401, "UNAUTHENTICATED")).toBe(
      "invalidCredentials",
    );
    expect(mapAuthErrorKey("signIn", 403, "FORBIDDEN")).toBe(
      "unverifiedOrDenied",
    );
    expect(mapAuthErrorKey("signUp", 400, "VALIDATION_FAILED")).toBe(
      "validationFailed",
    );
    expect(mapAuthErrorKey("verifyEmail", 400, "VALIDATION_FAILED")).toBe(
      "invalidVerificationToken",
    );
    expect(mapAuthErrorKey("resetConfirm", 400, "VALIDATION_FAILED")).toBe(
      "invalidResetToken",
    );
    expect(mapAuthErrorKey("totpVerify", 401, "UNAUTHENTICATED")).toBe(
      "invalidTotp",
    );
    expect(mapAuthErrorKey("totpVerify", 403, "FORBIDDEN")).toBe("totpLocked");
    expect(mapAuthErrorKey("backupVerify", 401, "UNAUTHENTICATED")).toBe(
      "invalidBackupCode",
    );
    expect(mapAuthErrorKey("changePassword", 400, "VALIDATION_FAILED")).toBe(
      "invalidCurrentPassword",
    );
    expect(mapAuthErrorKey("changePassword", 401, "UNAUTHENTICATED")).toBe(
      "sessionExpired",
    );
    expect(mapAuthErrorKey("totpEnable", 400, "VALIDATION_FAILED")).toBe(
      "wrongCurrentPassword",
    );
    expect(mapAuthErrorKey("totpDisable", 400, "VALIDATION_FAILED")).toBe(
      "wrongCurrentPassword",
    );
    expect(mapAuthErrorKey("backupGenerate", 400, "VALIDATION_FAILED")).toBe(
      "wrongCurrentPassword",
    );
    expect(mapAuthErrorKey("totpDisable", 403, "FORBIDDEN")).toBe(
      "mfaRenewalRequired",
    );
    expect(mapAuthErrorKey("backupGenerate", 403, "FORBIDDEN")).toBe(
      "mfaRenewalRequired",
    );
    expect(mapAuthErrorKey("revokeSessions", 401, "UNAUTHENTICATED")).toBe(
      "sessionExpired",
    );
  });
});

describe("resolveVerifyEmailQuery", () => {
  it("prioritizes error and token parameters ahead of verified=1", () => {
    expect(
      resolveVerifyEmailQuery({ verified: "1", error: "invalid_token" }),
    ).toEqual({ initialState: "invalid", token: null });
    expect(
      resolveVerifyEmailQuery({
        verified: "1",
        token: "one-time-token",
        error: "token_expired",
      }),
    ).toEqual({ initialState: "invalid", token: null });
    expect(
      resolveVerifyEmailQuery({ verified: "1", token: "  one-time-token  " }),
    ).toEqual({ initialState: "confirm", token: "one-time-token" });
    expect(resolveVerifyEmailQuery({ verified: "1" })).toEqual({
      initialState: "verified",
      token: null,
    });
    expect(resolveVerifyEmailQuery({ error: "   ", token: "   " })).toEqual({
      initialState: "resend",
      token: null,
    });
  });
});
