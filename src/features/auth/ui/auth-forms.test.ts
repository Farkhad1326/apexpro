import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement, type ReactNode } from "react";
import { jsx } from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Locale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import {
  beginAuthRedirect,
  clearAuthRedirect,
  isAuthRedirectPending,
} from "@/lib/auth-transition";
import { ResetPasswordForm } from "@/features/auth/ui/reset-password-form";
import { SecurityPanel } from "@/features/auth/ui/security-panel";
import { SignInForm } from "@/features/auth/ui/sign-in-form";
import { SignUpForm } from "@/features/auth/ui/sign-up-form";
import { VerifyEmailView } from "@/features/auth/ui/verify-email-view";

const serverMocks = vi.hoisted(() => ({
  activeLocale: "en" as Locale,
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: serverMocks.notFound,
}));

vi.mock("next/dynamic", () => ({
  default: () => () => null,
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    width,
    height,
    className,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    className?: string;
  }) => createElement("img", { src, alt, width, height, className }),
}));

vi.mock("next-intl/server", () => ({
  setRequestLocale: (locale: Locale) => {
    serverMocks.activeLocale = locale;
  },
  getLocale: async () => serverMocks.activeLocale,
  getMessages: async () => (serverMocks.activeLocale === "az" ? az : en),
  getTranslations: async (namespace?: string) => {
    const root: Record<string, unknown> =
      serverMocks.activeLocale === "az" ? az : en;
    const scope = namespace
      ? namespace.split(".").reduce<unknown>((current, part) => {
          if (current && typeof current === "object" && part in current) {
            return (current as Record<string, unknown>)[part];
          }
          return {};
        }, root)
      : root;
    return (key: string) => {
      const resolved = key.split(".").reduce<unknown>((current, part) => {
        if (current && typeof current === "object" && part in current) {
          return (current as Record<string, unknown>)[part];
        }
        return key;
      }, scope);
      return typeof resolved === "string" ? resolved : key;
    };
  },
}));

vi.mock("@/components/private-link", () => ({
  PrivateLink: ({
    href,
    locale,
    children,
    ...props
  }: {
    href: string;
    locale?: string;
    children?: ReactNode;
    className?: string;
  }) => {
    const language = locale ?? serverMocks.activeLocale;
    return createElement(
      "a",
      {
        ...props,
        href: `/${language}${href === "/" ? "" : href}`,
        "data-full-document-link": "true",
      },
      children,
    );
  },
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    locale,
    children,
    ...props
  }: {
    href: string;
    locale?: string;
    children?: ReactNode;
    className?: string;
  }) => {
    const language = locale ?? serverMocks.activeLocale;
    return createElement(
      "a",
      {
        ...props,
        href: `/${language}${href === "/" ? "" : href}`,
        "data-client-link": "true",
      },
      children,
    );
  },
}));

import FoundationPage from "@/app/[locale]/(marketing)/page";
import VerifyEmailPage from "@/app/[locale]/verify-email/page";
import { AuthShell } from "@/features/auth/ui/shell";

function renderAuth(locale: Locale, node: ReactNode): string {
  const messages = locale === "az" ? az : en;
  return renderToStaticMarkup(
    jsx(NextIntlClientProvider, {
      locale,
      timeZone: "Asia/Baku",
      messages: { Auth: messages.Auth },
      children: node,
    }),
  );
}

function collectSourceFiles(directory: string): string[] {
  const entries = readdirSync(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !entry.name.endsWith(".test.ts") &&
      !entry.name.endsWith(".test.tsx")
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("auth forms SSR localization (AZ and EN)", () => {
  it.each([
    ["az", az.Auth],
    ["en", en.Auth],
  ] as const)("renders SignInForm cleanly in %s", (locale, copy) => {
    const html = renderAuth(
      locale,
      createElement(SignInForm, {
        locale,
        returnTo: `/${locale}/my-programs`,
        notice: "password-changed",
      }),
    );
    expect(html).toContain(copy.signIn.title);
    expect(html).toContain(copy.notices["password-changed"]);
    expect(html).toContain('autoComplete="email"');
    expect(html).toContain('autoComplete="current-password"');
    expect(html).toContain(`href="/${locale}/sign-up"`);
    expect(html).toContain(`href="/${locale}/reset-password"`);
    expect(html).not.toContain("Auth.");
  });

  it.each([
    ["az", az.Auth],
    ["en", en.Auth],
  ] as const)("renders SignUpForm cleanly in %s", (locale, copy) => {
    const html = renderAuth(locale, createElement(SignUpForm, { locale }));
    expect(html).toContain(copy.signUp.title);
    expect(html).toContain(copy.common.passwordPolicy);
    expect(html).toContain('minLength="12"');
    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain(`href="/${locale}/sign-in"`);
    expect(html).not.toContain("Auth.");
  });

  it.each([
    ["az", az.Auth],
    ["en", en.Auth],
  ] as const)(
    "renders VerifyEmailView states in %s without leaking tokens in DOM",
    (locale, copy) => {
      const secretToken = "super-secret-one-time-email-token";
      const confirmHtml = renderAuth(
        locale,
        createElement(VerifyEmailView, {
          locale,
          initialState: "confirm",
          token: secretToken,
        }),
      );
      expect(confirmHtml).toContain(copy.verifyEmail.confirmButton);
      expect(confirmHtml).not.toContain(secretToken);

      const verifiedHtml = renderAuth(
        locale,
        createElement(VerifyEmailView, {
          locale,
          initialState: "verified",
          token: null,
        }),
      );
      expect(verifiedHtml).toContain(copy.verifyEmail.verifiedTitle);
      expect(verifiedHtml).toContain(`href="/${locale}/sign-in"`);

      const invalidHtml = renderAuth(
        locale,
        createElement(VerifyEmailView, {
          locale,
          initialState: "invalid",
          token: null,
        }),
      );
      expect(invalidHtml).toContain(copy.errors.invalidVerificationToken);
      expect(invalidHtml).toContain(copy.verifyEmail.resendSubmit);
    },
  );

  it.each([
    ["az", az.Auth],
    ["en", en.Auth],
  ] as const)(
    "renders ResetPasswordForm request and confirm states in %s without leaking tokens",
    (locale, copy) => {
      const requestHtml = renderAuth(
        locale,
        createElement(ResetPasswordForm, {
          locale,
          token: null,
          initialInvalidToken: true,
        }),
      );
      expect(requestHtml).toContain(copy.resetPassword.title);
      expect(requestHtml).toContain(copy.errors.invalidResetToken);
      expect(requestHtml).toContain(copy.resetPassword.requestSubmit);

      const secretResetToken = "super-secret-reset-token-999";
      const confirmHtml = renderAuth(
        locale,
        createElement(ResetPasswordForm, {
          locale,
          token: secretResetToken,
          initialInvalidToken: false,
        }),
      );
      expect(confirmHtml).toContain(copy.resetPassword.confirmTitle);
      expect(confirmHtml).toContain(copy.resetPassword.confirmSubmit);
      expect(confirmHtml).toContain('minLength="12"');
      expect(confirmHtml).not.toContain(secretResetToken);
    },
  );

  it.each([
    ["az", az.Auth],
    ["en", en.Auth],
  ] as const)(
    "renders SecurityPanel for both 2FA-disabled and 2FA-enabled accounts in %s",
    (locale, copy) => {
      const disabledHtml = renderAuth(
        locale,
        createElement(SecurityPanel, {
          locale,
          context: "a".repeat(64),
          initialState: {
            email: "member@example.com",
            displayName: "Member",
            twoFactorEnabled: false,
            mfaFresh: false,
            isStaff: false,
          },
        }),
      );
      expect(disabledHtml).toContain("member@example.com");
      expect(disabledHtml).toContain(copy.security.twoFactorDisabled);
      expect(disabledHtml).toContain(copy.security.startTwoFactor);
      expect(disabledHtml).toContain(copy.security.passwordSubmit);
      expect(disabledHtml).toContain(copy.security.signOut);
      expect(disabledHtml).toContain(copy.security.revokeAllSessions);
      expect(disabledHtml).not.toContain("Auth.");

      const enabledStaleHtml = renderAuth(
        locale,
        createElement(SecurityPanel, {
          locale,
          context: "a".repeat(64),
          initialState: {
            email: "staff@example.com",
            displayName: "Staff",
            twoFactorEnabled: true,
            mfaFresh: false,
            isStaff: true,
          },
        }),
      );
      expect(enabledStaleHtml).toContain("staff@example.com");
      expect(enabledStaleHtml).toContain(copy.security.twoFactorEnabled);
      expect(enabledStaleHtml).toContain(copy.security.mfaStale);
      expect(enabledStaleHtml).toContain(copy.security.renewMfaSubmit);
      expect(enabledStaleHtml).toContain('id="security-renew-totp"');
      expect(enabledStaleHtml).toContain('maxLength="12"');
      expect(enabledStaleHtml).toContain(copy.security.backupRegenerateSubmit);
      expect(enabledStaleHtml).toContain(copy.security.disableTwoFactorSubmit);

      const enabledFreshHtml = renderAuth(
        locale,
        createElement(SecurityPanel, {
          locale,
          context: "a".repeat(64),
          initialState: {
            email: "staff@example.com",
            displayName: "Staff",
            twoFactorEnabled: true,
            mfaFresh: true,
            isStaff: true,
          },
        }),
      );
      expect(enabledFreshHtml).toContain(copy.security.mfaFresh);
      expect(enabledFreshHtml).not.toContain(copy.security.renewMfaSubmit);
    },
  );
});

describe("browser storage hygiene in src/features/auth", () => {
  it("contains zero references to localStorage, sessionStorage, or IndexedDB", () => {
    const authDir = resolve(process.cwd(), "src/features/auth");
    const files = collectSourceFiles(authDir);
    expect(files.length).toBeGreaterThan(0);

    const forbidden = /\b(localStorage|sessionStorage|indexedDB|IndexedDB)\b/;
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(
        forbidden.test(source),
        `Forbidden browser storage usage detected in ${file}`,
      ).toBe(false);
    }
  });
});

async function renderServerMarkup(element: ReactNode): Promise<string> {
  if (
    element &&
    typeof element === "object" &&
    "type" in element &&
    typeof element.type === "function"
  ) {
    const candidate = element as {
      type: (props: Record<string, unknown>) => unknown;
      props: Record<string, unknown>;
    };
    if (candidate.type.constructor.name === "AsyncFunction") {
      const resolved = await candidate.type(candidate.props);
      return renderServerMarkup(resolved as ReactNode);
    }
  }
  return renderToStaticMarkup(element);
}

describe("auth boundary navigation, query precedence, and TOTP input hardening", () => {
  afterEach(() => {
    clearAuthRedirect();
    vi.useRealTimers();
  });

  it("renders error state instead of verified when /verify-email receives ?verified=1&error=invalid_token", async () => {
    const element = await VerifyEmailPage({
      params: Promise.resolve({ locale: "en" }),
      searchParams: Promise.resolve({
        verified: "1",
        error: "invalid_token",
      }),
    });
    const html = await renderServerMarkup(element);
    expect(html).toContain(en.Auth.errors.invalidVerificationToken);
    expect(html).not.toContain(en.Auth.verifyEmail.verifiedTitle);
    expect(html).not.toContain("data-client-link");
  });

  it("renders confirm state instead of verified when /verify-email receives ?verified=1&token=...", async () => {
    const secretToken = "one-time-verify-secret-123";
    const element = await VerifyEmailPage({
      params: Promise.resolve({ locale: "az" }),
      searchParams: Promise.resolve({
        verified: "1",
        token: secretToken,
      }),
    });
    const html = await renderServerMarkup(element);
    expect(html).toContain(az.Auth.verifyEmail.confirmButton);
    expect(html).not.toContain(az.Auth.verifyEmail.verifiedTitle);
    expect(html).not.toContain(secretToken);
  });

  it("renders verified state when /verify-email receives ?verified=1 without error or token", async () => {
    const element = await VerifyEmailPage({
      params: Promise.resolve({ locale: "en" }),
      searchParams: Promise.resolve({ verified: "1" }),
    });
    const html = await renderServerMarkup(element);
    expect(html).toContain(en.Auth.verifyEmail.verifiedTitle);
    expect(html).not.toContain(en.Auth.errors.invalidVerificationToken);
  });

  it("renders AuthShell with full-document anchors and zero client <Link> transitions", async () => {
    serverMocks.activeLocale = "en";
    const element = await AuthShell({
      locale: "en",
      path: "/sign-in",
      children: createElement("p", null, "form"),
    });
    const html = renderToStaticMarkup(element);
    expect(html).toContain('href="/en"');
    expect(html).toContain('href="/az/sign-in"');
    expect(html).toContain('href="/en/sign-in"');
    expect(html).not.toContain("data-client-link");

    const shellSource = readFileSync(
      resolve(process.cwd(), "src/features/auth/ui/shell.tsx"),
      "utf8",
    );
    expect(shellSource).not.toContain("@/i18n/navigation");
    expect(shellSource).not.toContain("next/link");
  });

  it("keeps (marketing)/page.tsx public/DB-free and uses full-document links for /sign-in", async () => {
    const element = await FoundationPage({
      params: Promise.resolve({ locale: "en" }),
    });
    const html = await renderServerMarkup(element);
    expect(html).toContain('href="/en/sign-in" data-full-document-link="true"');
    expect(html).toContain(
      'href="/en/exercises" data-full-document-link="true"',
    );
    expect(html).toContain(
      'href="/en/programs" data-full-document-link="true"',
    );
    expect(html).not.toContain('href="/en/sign-in" data-client-link="true"');

    const homeSource = readFileSync(
      resolve(process.cwd(), "src/app/[locale]/(marketing)/page.tsx"),
      "utf8",
    );
    expect(homeSource).not.toContain("optionalPublicActor");
    expect(homeSource).not.toContain("next/headers");
  });

  it("uses MAX_TOTP_INPUT_LENGTH (12) on all TOTP inputs instead of hardcoding 6", () => {
    const signInSource = readFileSync(
      resolve(process.cwd(), "src/features/auth/ui/sign-in-form.tsx"),
      "utf8",
    );
    const securitySource = readFileSync(
      resolve(process.cwd(), "src/features/auth/ui/security-panel.tsx"),
      "utf8",
    );
    expect(signInSource).toContain("MAX_TOTP_INPUT_LENGTH");
    expect(signInSource).not.toMatch(/maxLength=\{[^}]*\b6\b/);
    expect(securitySource).toContain("MAX_TOTP_INPUT_LENGTH");
    expect(securitySource).not.toContain("maxLength={6}");
  });

  it("coordinates same-tab auth redirects with automatic safety timeout fallback", () => {
    vi.useFakeTimers();
    expect(isAuthRedirectPending()).toBe(false);
    beginAuthRedirect(1000);
    expect(isAuthRedirectPending()).toBe(true);
    clearAuthRedirect();
    expect(isAuthRedirectPending()).toBe(false);

    beginAuthRedirect(1000);
    expect(isAuthRedirectPending()).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(isAuthRedirectPending()).toBe(false);
  });
});
