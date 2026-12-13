"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { Locale } from "@/i18n/locales";
import {
  isValidEmail,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  normalizeEmail,
  validateName,
  validatePassword,
  type AuthErrorKey,
} from "@/features/auth/domain/contracts";
import {
  sendVerificationEmail,
  signUpWithEmail,
} from "@/features/auth/ui/auth-client";
import { PasswordField } from "@/features/auth/ui/password-field";

export function SignUpForm({ locale }: { locale: Locale }) {
  const t = useTranslations("Auth");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const submitInFlightRef = useRef(false);
  const resendInFlightRef = useRef(false);

  const verificationCallback = `/${locale}/verify-email?verified=1`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitInFlightRef.current || pending) return;
    setErrorKey(null);
    const nextErrors: {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    const nameIssue = validateName(name);
    if (nameIssue === "required")
      nextErrors.name = t("validation.nameRequired");
    if (nameIssue === "tooLong") nextErrors.name = t("validation.nameTooLong");

    if (!isValidEmail(email)) {
      nextErrors.email = t("validation.invalidEmail");
    }

    const passwordIssue = validatePassword(password);
    if (passwordIssue === "tooShort") {
      nextErrors.password = t("validation.passwordTooShort");
    } else if (passwordIssue === "tooLong") {
      nextErrors.password = t("validation.passwordTooLong");
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = t("validation.passwordsMismatch");
    }

    if (
      nextErrors.name ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    submitInFlightRef.current = true;
    setPending(true);
    try {
      const normalizedEmail = normalizeEmail(email);
      const result = await signUpWithEmail({
        name,
        email: normalizedEmail,
        password,
        callbackURL: verificationCallback,
      });
      if (!result.ok) {
        setErrorKey(result.errorKey);
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setSubmittedEmail(normalizedEmail);
      setResent(false);
    } finally {
      submitInFlightRef.current = false;
      setPending(false);
    }
  }

  async function handleResend() {
    if (resendInFlightRef.current || resending || !submittedEmail) return;
    setErrorKey(null);
    setResent(false);
    resendInFlightRef.current = true;
    setResending(true);
    try {
      const result = await sendVerificationEmail({
        email: submittedEmail,
        callbackURL: verificationCallback,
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

  if (submittedEmail) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
            {t("signUp.successTitle")}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("signUp.successBody")}
          </p>
        </div>

        {resent && (
          <Alert variant="success" role="status">
            {t("signUp.resentStatus")}
          </Alert>
        )}

        {errorKey && (
          <Alert variant="destructive" role="alert">
            {t(`errors.${errorKey}`)}
          </Alert>
        )}

        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={resending}
            onClick={() => void handleResend()}
          >
            {resending ? t("common.working") : t("signUp.resendButton")}
          </Button>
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">
          {t("signUp.title")}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("signUp.intro")}
        </p>
      </div>

      {errorKey && (
        <Alert variant="destructive" role="alert">
          {t(`errors.${errorKey}`)}
        </Alert>
      )}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-5"
      >
        <div className="space-y-1.5">
          <Label htmlFor="sign-up-name">{t("common.name")}</Label>
          <Input
            id="sign-up-name"
            name="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            maxLength={MAX_NAME_LENGTH}
            required
            disabled={pending}
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={
              fieldErrors.name ? "sign-up-name-error" : undefined
            }
          />
          {fieldErrors.name && (
            <p
              id="sign-up-name-error"
              className="text-sm text-destructive-text"
            >
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sign-up-email">{t("common.email")}</Label>
          <Input
            id="sign-up-email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            disabled={pending}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={
              fieldErrors.email ? "sign-up-email-error" : undefined
            }
          />
          {fieldErrors.email && (
            <p
              id="sign-up-email-error"
              className="text-sm text-destructive-text"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <PasswordField
          id="sign-up-password"
          name="password"
          label={t("common.password")}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          maxLength={MAX_PASSWORD_LENGTH}
          disabled={pending}
          hint={t("common.passwordPolicy")}
          error={fieldErrors.password}
          showLabel={t("common.showPassword")}
          hideLabel={t("common.hidePassword")}
        />

        <PasswordField
          id="sign-up-confirm-password"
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
          {pending ? t("common.working") : t("signUp.submit")}
        </Button>
      </form>

      <Separator />

      <div className="text-sm text-muted-foreground">
        {t("signUp.hasAccount")}{" "}
        <a
          href={`/${locale}/sign-in`}
          className="font-semibold text-foreground underline underline-offset-4 transition-colors duration-(--motion-fast) hover:text-primary"
        >
          {t("common.goToSignIn")}
        </a>
      </div>
    </div>
  );
}
