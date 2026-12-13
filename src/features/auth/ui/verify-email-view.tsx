"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/locales";
import {
  isValidEmail,
  type AuthErrorKey,
  type VerifyEmailInitialState,
} from "@/features/auth/domain/contracts";
import {
  sendVerificationEmail,
  verifyEmailToken,
} from "@/features/auth/ui/auth-client";
import { authInputClass } from "@/features/auth/ui/password-field";

export type { VerifyEmailInitialState };

export function VerifyEmailView({
  locale,
  initialState,
  token,
}: {
  locale: Locale;
  initialState: VerifyEmailInitialState;
  token: string | null;
}) {
  const t = useTranslations("Auth");
  const [viewState, setViewState] =
    useState<VerifyEmailInitialState>(initialState);
  const [pendingToken, setPendingToken] = useState<string | null>(token);
  const [verifying, setVerifying] = useState(false);
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(
    initialState === "invalid" ? "invalidVerificationToken" : null,
  );
  const verifyInFlightRef = useRef(false);
  const resendInFlightRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("token")) {
      window.history.replaceState(null, "", `/${locale}/verify-email`);
    }
  }, [locale]);

  async function handleConfirmVerification() {
    if (verifyInFlightRef.current || verifying || !pendingToken) return;
    verifyInFlightRef.current = true;
    setVerifying(true);
    setErrorKey(null);
    const currentToken = pendingToken;
    try {
      const result = await verifyEmailToken(currentToken);
      if (!result.ok) {
        const isTransient =
          result.status === 0 || result.status === 429 || result.status >= 500;
        if (isTransient) {
          setErrorKey(result.errorKey);
          return;
        }
        setPendingToken(null);
        setErrorKey(result.errorKey);
        setViewState("invalid");
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", `/${locale}/verify-email`);
        }
        return;
      }
      setPendingToken(null);
      setViewState("verified");
      if (typeof window !== "undefined") {
        window.history.replaceState(
          null,
          "",
          `/${locale}/verify-email?verified=1`,
        );
      }
    } finally {
      verifyInFlightRef.current = false;
      setVerifying(false);
    }
  }

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (resendInFlightRef.current || resending) return;
    setErrorKey(null);
    setResent(false);
    if (!isValidEmail(email)) {
      setEmailError(t("validation.invalidEmail"));
      return;
    }
    setEmailError(undefined);
    resendInFlightRef.current = true;
    setResending(true);
    try {
      const result = await sendVerificationEmail({
        email,
        callbackURL: `/${locale}/verify-email?verified=1`,
      });
      if (!result.ok) {
        setErrorKey(result.errorKey);
        return;
      }
      setResent(true);
    } finally {
      resendInFlightRef.current = false;
      setResending(false);
    }
  }

  if (viewState === "verified") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("verifyEmail.verifiedTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("verifyEmail.verifiedBody")}
          </p>
        </div>

        <a
          href={`/${locale}/sign-in`}
          className={buttonVariants({
            className: "min-h-11 w-full cursor-pointer",
          })}
        >
          {t("common.goToSignIn")}
        </a>
      </div>
    );
  }

  if (viewState === "confirm" && pendingToken) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("verifyEmail.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("verifyEmail.confirmIntro")}
          </p>
        </div>

        {errorKey && (
          <div
            role="alert"
            className="rounded-md border border-destructive bg-surface p-4 text-sm text-destructive"
          >
            {t(`errors.${errorKey}`)}
          </div>
        )}

        <Button
          type="button"
          className="min-h-11 w-full cursor-pointer"
          disabled={verifying}
          onClick={() => void handleConfirmVerification()}
        >
          {verifying ? t("common.working") : t("verifyEmail.confirmButton")}
        </Button>

        <div className="border-t pt-5 text-sm">
          <a
            href={`/${locale}/sign-in`}
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            {t("common.backToSignIn")}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          {t("verifyEmail.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("verifyEmail.resendIntro")}
        </p>
      </div>

      {errorKey && (
        <div
          role="alert"
          className="rounded-md border border-destructive bg-surface p-4 text-sm text-destructive"
        >
          {t(`errors.${errorKey}`)}
        </div>
      )}

      {resent && (
        <div
          role="status"
          className="rounded-md border border-border-strong bg-surface p-4 text-sm"
        >
          {t("verifyEmail.resentStatus")}
        </div>
      )}

      <form
        onSubmit={(event) => void handleResend(event)}
        noValidate
        className="space-y-5"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="verify-resend-email"
            className="block text-sm font-semibold"
          >
            {t("common.email")}
          </label>
          <input
            id="verify-resend-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            disabled={resending}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={
              emailError ? "verify-resend-email-error" : undefined
            }
            className={authInputClass}
          />
          {emailError && (
            <p
              id="verify-resend-email-error"
              className="text-sm text-destructive"
            >
              {emailError}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="min-h-11 w-full cursor-pointer"
          disabled={resending}
        >
          {resending ? t("common.working") : t("verifyEmail.resendSubmit")}
        </Button>
      </form>

      <div className="border-t pt-5 text-sm">
        <a
          href={`/${locale}/sign-in`}
          className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          {t("common.backToSignIn")}
        </a>
      </div>
    </div>
  );
}
