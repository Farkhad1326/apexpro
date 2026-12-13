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
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  validatePassword,
  type AuthErrorKey,
} from "@/features/auth/domain/contracts";
import {
  confirmPasswordReset,
  requestPasswordReset,
} from "@/features/auth/ui/auth-client";
import { PasswordField } from "@/features/auth/ui/password-field";

export function ResetPasswordForm({
  locale,
  token,
  initialInvalidToken,
}: {
  locale: Locale;
  token: string | null;
  initialInvalidToken: boolean;
}) {
  const t = useTranslations("Auth");
  const [activeToken, setActiveToken] = useState<string | null>(token);
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [resetCompleted, setResetCompleted] = useState(false);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(
    !token && initialInvalidToken ? "invalidResetToken" : null,
  );
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("token")) {
      window.history.replaceState(null, "", `/${locale}/reset-password`);
    }
  }, [locale]);

  async function handleRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current || pending) return;
    setErrorKey(null);
    setRequestSent(false);
    if (!isValidEmail(email)) {
      setFieldErrors({ email: t("validation.invalidEmail") });
      return;
    }
    setFieldErrors({});
    inFlightRef.current = true;
    setPending(true);
    try {
      const result = await requestPasswordReset({
        email,
        redirectTo: `/${locale}/reset-password`,
      });
      if (!result.ok) {
        setErrorKey(result.errorKey);
        return;
      }
      setRequestSent(true);
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  async function handleConfirmSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current || pending || !activeToken) return;
    setErrorKey(null);
    const nextErrors: { newPassword?: string; confirmPassword?: string } = {};

    const passwordIssue = validatePassword(newPassword);
    if (passwordIssue === "tooShort") {
      nextErrors.newPassword = t("validation.passwordTooShort");
    } else if (passwordIssue === "tooLong") {
      nextErrors.newPassword = t("validation.passwordTooLong");
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = t("validation.passwordsMismatch");
    }
    if (nextErrors.newPassword || nextErrors.confirmPassword) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    inFlightRef.current = true;
    setPending(true);
    try {
      const result = await confirmPasswordReset({
        token: activeToken,
        newPassword,
      });
      if (!result.ok) {
        setErrorKey(result.errorKey);
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", `/${locale}/reset-password`);
        }
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setActiveToken(null);
      setResetCompleted(true);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", `/${locale}/reset-password`);
      }
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  if (resetCompleted) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Badge variant="success">
            {t("resetPassword.confirmSuccessTitle")}
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
            {t("resetPassword.confirmSuccessTitle")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("resetPassword.confirmSuccessBody")}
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

  if (activeToken) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
            {t("resetPassword.confirmTitle")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("resetPassword.confirmIntro")}
          </p>
        </div>

        {errorKey && (
          <Alert variant="destructive" role="alert">
            <p>{t(`errors.${errorKey}`)}</p>
            {errorKey === "invalidResetToken" && (
              <button
                type="button"
                onClick={() => {
                  setActiveToken(null);
                  setNewPassword("");
                  setConfirmPassword("");
                  setErrorKey(null);
                  setFieldErrors({});
                  if (typeof window !== "undefined") {
                    window.history.replaceState(
                      null,
                      "",
                      `/${locale}/reset-password`,
                    );
                  }
                }}
                className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-foreground underline underline-offset-4 hover:text-primary"
              >
                {t("resetPassword.requestNewLink")}
              </button>
            )}
          </Alert>
        )}

        <form
          onSubmit={(event) => void handleConfirmSubmit(event)}
          noValidate
          className="space-y-5"
        >
          <PasswordField
            id="reset-new-password"
            name="newPassword"
            label={t("common.newPassword")}
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            disabled={pending}
            hint={t("common.passwordPolicy")}
            error={fieldErrors.newPassword}
            showLabel={t("common.showPassword")}
            hideLabel={t("common.hidePassword")}
          />

          <PasswordField
            id="reset-confirm-password"
            name="confirmPassword"
            label={t("common.confirmPassword")}
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            disabled={pending}
            error={fieldErrors.confirmPassword}
            showLabel={t("common.showPassword")}
            hideLabel={t("common.hidePassword")}
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={pending}
          >
            {pending ? t("common.working") : t("resetPassword.confirmSubmit")}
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

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
          {t("resetPassword.title")}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("resetPassword.requestIntro")}
        </p>
      </div>

      {errorKey && (
        <Alert variant="destructive" role="alert">
          {t(`errors.${errorKey}`)}
        </Alert>
      )}

      {requestSent && (
        <Alert variant="success" role="status">
          {t("resetPassword.requestSuccess")}
        </Alert>
      )}

      <form
        onSubmit={(event) => void handleRequestSubmit(event)}
        noValidate
        className="space-y-5"
      >
        <div className="space-y-1.5">
          <Label htmlFor="reset-email">{t("common.email")}</Label>
          <Input
            id="reset-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            disabled={pending}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={
              fieldErrors.email ? "reset-email-error" : undefined
            }
          />
          {fieldErrors.email && (
            <p id="reset-email-error" className="text-sm text-destructive-text">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={pending}
        >
          {pending ? t("common.working") : t("resetPassword.requestSubmit")}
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
