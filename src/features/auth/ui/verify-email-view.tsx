"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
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
          <Badge variant="success">{t("verifyEmail.verifiedTitle")}</Badge>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
            {t("verifyEmail.verifiedTitle")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("verifyEmail.verifiedBody")}
          </p>
        </div>

        <a
          href={`/${locale}/sign-in`}
          className={buttonVariants({
            variant: "primary",
            className: "w-full",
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
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
            {t("verifyEmail.title")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("verifyEmail.confirmIntro")}
          </p>
        </div>

        {errorKey && (
          <Alert variant="destructive" role="alert">
            {t(`errors.${errorKey}`)}
          </Alert>
        )}

        <Button
          type="button"
          variant="primary"
          className="w-full"
          disabled={verifying}
          onClick={() => void handleConfirmVerification()}
        >
          {verifying ? t("common.working") : t("verifyEmail.confirmButton")}
        </Button>

        <Separator />

        <div className="text-sm">
          <a
            href={`/${locale}/sign-in`}
            className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 transition-colors duration-(--motion-fast) hover:text-primary"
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
        <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
          {t("verifyEmail.title")}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("verifyEmail.resendIntro")}
        </p>
      </div>

      {errorKey && (
        <Alert variant="destructive" role="alert">
          {t(`errors.${errorKey}`)}
        </Alert>
      )}

      {resent && (
        <Alert variant="success" role="status">
          {t("verifyEmail.resentStatus")}
        </Alert>
      )}

      <form
        onSubmit={(event) => void handleResend(event)}
        noValidate
        className="space-y-5"
      >
        <div className="space-y-1.5">
          <Label htmlFor="verify-resend-email">{t("common.email")}</Label>
          <Input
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
          />
          {emailError && (
            <p
              id="verify-resend-email-error"
              className="text-sm text-destructive-text"
            >
              {emailError}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={resending}
        >
          {resending ? t("common.working") : t("verifyEmail.resendSubmit")}
        </Button>
      </form>

      <Separator />

      <div className="text-sm">
        <a
          href={`/${locale}/sign-in`}
          className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 transition-colors duration-(--motion-fast) hover:text-primary"
        >
          {t("common.backToSignIn")}
        </a>
      </div>
    </div>
  );
}
