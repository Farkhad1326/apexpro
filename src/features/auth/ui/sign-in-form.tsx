"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/locales";
import {
  isValidBackupCode,
  isValidEmail,
  isValidTotpCode,
  MAX_PASSWORD_LENGTH,
  MAX_TOTP_INPUT_LENGTH,
  type AuthErrorKey,
  type SignInNotice,
} from "@/features/auth/domain/contracts";
import {
  completeAuthNavigation,
  signInWithEmail,
  verifyBackupCode,
  verifyTotpCode,
} from "@/features/auth/ui/auth-client";
import {
  authInputClass,
  PasswordField,
} from "@/features/auth/ui/password-field";

export function SignInForm({
  locale,
  returnTo,
  notice,
}: {
  locale: Locale;
  returnTo: string;
  notice: SignInNotice | null;
}) {
  const t = useTranslations("Auth");
  const [step, setStep] = useState<"credentials" | "twoFactor">("credentials");
  const [twoFactorMethod, setTwoFactorMethod] = useState<"totp" | "backup">(
    "totp",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null);
  const [fieldError, setFieldError] = useState<{
    email?: string;
    password?: string;
    code?: string;
  }>({});
  const inFlightRef = useRef(false);

  async function handleCredentialsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current || pending) return;
    setErrorKey(null);
    const nextFieldErrors: { email?: string; password?: string } = {};
    if (!isValidEmail(email)) {
      nextFieldErrors.email = t("validation.invalidEmail");
    }
    if (password.length === 0) {
      nextFieldErrors.password = t("validation.passwordRequired");
    }
    if (nextFieldErrors.email || nextFieldErrors.password) {
      setFieldError(nextFieldErrors);
      return;
    }

    setFieldError({});
    inFlightRef.current = true;
    setPending(true);
    try {
      const result = await signInWithEmail({ email, password });
      if (!result.ok) {
        setErrorKey(result.errorKey);
        return;
      }
      setPassword("");
      if (result.data.twoFactorRequired) {
        setStep("twoFactor");
        setTwoFactorMethod("totp");
        setCode("");
        return;
      }
      completeAuthNavigation(returnTo);
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  async function handleTwoFactorSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current || pending) return;
    setErrorKey(null);
    if (twoFactorMethod === "totp" && !isValidTotpCode(code)) {
      setFieldError({ code: t("validation.invalidTotp") });
      return;
    }
    if (twoFactorMethod === "backup" && !isValidBackupCode(code)) {
      setFieldError({ code: t("validation.invalidBackupCode") });
      return;
    }

    setFieldError({});
    inFlightRef.current = true;
    setPending(true);
    try {
      const result =
        twoFactorMethod === "totp"
          ? await verifyTotpCode({ code })
          : await verifyBackupCode({ code });
      if (!result.ok) {
        setErrorKey(result.errorKey);
        return;
      }
      setCode("");
      completeAuthNavigation(returnTo);
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  if (step === "twoFactor") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("signIn.twoFactorTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {twoFactorMethod === "totp"
              ? t("signIn.twoFactorIntro")
              : t("signIn.backupIntro")}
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

        <form
          onSubmit={(event) => void handleTwoFactorSubmit(event)}
          noValidate
          className="space-y-5"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="two-factor-code"
              className="block text-sm font-semibold"
            >
              {twoFactorMethod === "totp"
                ? t("signIn.totpCode")
                : t("signIn.backupCode")}
            </label>
            <input
              id="two-factor-code"
              name="code"
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              inputMode={twoFactorMethod === "totp" ? "numeric" : "text"}
              autoComplete={
                twoFactorMethod === "totp" ? "one-time-code" : "off"
              }
              spellCheck={false}
              maxLength={
                twoFactorMethod === "totp" ? MAX_TOTP_INPUT_LENGTH : 64
              }
              required
              disabled={pending}
              aria-invalid={fieldError.code ? true : undefined}
              aria-describedby={
                fieldError.code ? "two-factor-code-error" : undefined
              }
              className={authInputClass}
            />
            {fieldError.code && (
              <p
                id="two-factor-code-error"
                className="text-sm text-destructive"
              >
                {fieldError.code}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="min-h-11 w-full cursor-pointer"
            disabled={pending}
          >
            {pending ? t("common.working") : t("signIn.verifySubmit")}
          </Button>
        </form>

        <div className="flex flex-col gap-2 border-t pt-4 text-sm">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setTwoFactorMethod((prev) =>
                prev === "totp" ? "backup" : "totp",
              );
              setCode("");
              setErrorKey(null);
              setFieldError({});
            }}
            className="inline-flex min-h-11 cursor-pointer items-center justify-start font-medium underline underline-offset-4 disabled:opacity-50"
          >
            {twoFactorMethod === "totp"
              ? t("signIn.useBackupCode")
              : t("signIn.useTotpCode")}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setStep("credentials");
              setCode("");
              setPassword("");
              setErrorKey(null);
              setFieldError({});
            }}
            className="inline-flex min-h-11 cursor-pointer items-center justify-start text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-50"
          >
            {t("signIn.cancelTwoFactor")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          {t("signIn.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("signIn.intro")}</p>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-md border border-border-strong bg-surface p-4 text-sm"
        >
          {t(`notices.${notice}`)}
        </div>
      )}

      {errorKey && (
        <div
          role="alert"
          className="space-y-2 rounded-md border border-destructive bg-surface p-4 text-sm text-destructive"
        >
          <p>{t(`errors.${errorKey}`)}</p>
          {errorKey === "unverifiedOrDenied" && (
            <p>
              <a
                href={`/${locale}/verify-email`}
                className="font-semibold underline underline-offset-4"
              >
                {t("signIn.verifyEmailLink")}
              </a>
            </p>
          )}
        </div>
      )}

      <form
        onSubmit={(event) => void handleCredentialsSubmit(event)}
        noValidate
        className="space-y-5"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="sign-in-email"
            className="block text-sm font-semibold"
          >
            {t("common.email")}
          </label>
          <input
            id="sign-in-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            disabled={pending}
            aria-invalid={fieldError.email ? true : undefined}
            aria-describedby={
              fieldError.email ? "sign-in-email-error" : undefined
            }
            className={authInputClass}
          />
          {fieldError.email && (
            <p id="sign-in-email-error" className="text-sm text-destructive">
              {fieldError.email}
            </p>
          )}
        </div>

        <PasswordField
          id="sign-in-password"
          name="password"
          label={t("common.password")}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          maxLength={MAX_PASSWORD_LENGTH}
          disabled={pending}
          error={fieldError.password}
          showLabel={t("common.showPassword")}
          hideLabel={t("common.hidePassword")}
        />

        <Button
          type="submit"
          className="min-h-11 w-full cursor-pointer"
          disabled={pending}
        >
          {pending ? t("common.working") : t("signIn.submit")}
        </Button>
      </form>

      <div className="space-y-2 border-t pt-5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a
            href={`/${locale}/reset-password`}
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            {t("common.forgotPassword")}
          </a>
          <a
            href={`/${locale}/verify-email`}
            className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {t("signIn.verifyEmailLink")}
          </a>
        </div>
        <p className="text-muted-foreground">
          {t("signIn.noAccount")}{" "}
          <a
            href={`/${locale}/sign-up`}
            className="font-semibold text-foreground underline underline-offset-4"
          >
            {t("common.goToSignUp")}
          </a>
        </p>
      </div>
    </div>
  );
}
