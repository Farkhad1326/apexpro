"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { Locale } from "@/i18n/locales";
import {
  beginAuthRedirect,
  clearAuthRedirect,
  isAuthRedirectPending,
} from "@/lib/auth-transition";
import {
  extractTotpSecret,
  isValidTotpCode,
  MAX_PASSWORD_LENGTH,
  MAX_TOTP_INPUT_LENGTH,
  MIN_PASSWORD_LENGTH,
  validatePassword,
  type AccountSecurityState,
  type AuthErrorKey,
} from "@/features/auth/domain/contracts";
import {
  changePassword,
  completeAuthNavigation,
  confirmPrivateContext,
  disableTwoFactor,
  enableTwoFactor,
  generateBackupCodes,
  revokeAllUserSessions,
  signOutCurrentSession,
  verifyTotpCode,
  type TwoFactorEnrollment,
} from "@/features/auth/ui/auth-client";
import { PasswordField } from "@/features/auth/ui/password-field";

export function SecurityPanel({
  locale,
  context,
  initialState,
}: {
  locale: Locale;
  context: string;
  initialState: AccountSecurityState;
}) {
  const t = useTranslations("Auth");

  // Non-sensitive security state mirrored locally for in-page 2FA updates.
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    initialState.twoFactorEnabled,
  );
  const [mfaFresh, setMfaFresh] = useState(initialState.mfaFresh);

  // Change password state (in-memory only).
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordPending, setPasswordPending] = useState(false);
  const [passwordError, setPasswordError] = useState<AuthErrorKey | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  // Two-factor enrollment / management state (secrets kept strictly in memory).
  const [enablePassword, setEnablePassword] = useState("");
  const [enrollment, setEnrollment] = useState<TwoFactorEnrollment | null>(
    null,
  );
  const [confirmCode, setConfirmCode] = useState("");
  const [renewCode, setRenewCode] = useState("");
  const [backupPassword, setBackupPassword] = useState("");
  const [generatedBackupCodes, setGeneratedBackupCodes] = useState<
    readonly string[] | null
  >(null);
  const [disablePassword, setDisablePassword] = useState("");
  const [twoFactorPending, setTwoFactorPending] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState<AuthErrorKey | null>(
    null,
  );
  const [twoFactorStatus, setTwoFactorStatus] = useState<string | null>(null);
  const [twoFactorFieldError, setTwoFactorFieldError] = useState<
    string | undefined
  >();
  const [renewFieldError, setRenewFieldError] = useState<string | undefined>();
  const [backupFieldError, setBackupFieldError] = useState<
    string | undefined
  >();
  const [disableFieldError, setDisableFieldError] = useState<
    string | undefined
  >();
  const [copyFeedback, setCopyFeedback] = useState<{
    target: "secret" | "uri" | "codes";
    state: "copied" | "failed";
  } | null>(null);

  // Session control state.
  const [sessionPending, setSessionPending] = useState(false);
  const [sessionError, setSessionError] = useState<AuthErrorKey | null>(null);
  const passwordInFlightRef = useRef(false);
  const twoFactorInFlightRef = useRef(false);
  const sessionInFlightRef = useRef(false);

  async function handleCopy(target: "secret" | "uri" | "codes", value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyFeedback({ target, state: "copied" });
    } catch {
      setCopyFeedback({ target, state: "failed" });
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      passwordInFlightRef.current ||
      passwordPending ||
      isAuthRedirectPending()
    )
      return;
    setPasswordError(null);
    const nextErrors: {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    } = {};

    if (currentPassword.length === 0) {
      nextErrors.currentPassword = t("validation.passwordRequired");
    }
    const newIssue = validatePassword(newPassword);
    if (newIssue === "tooShort") {
      nextErrors.newPassword = t("validation.passwordTooShort");
    } else if (newIssue === "tooLong") {
      nextErrors.newPassword = t("validation.passwordTooLong");
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = t("validation.passwordsMismatch");
    }

    if (
      nextErrors.currentPassword ||
      nextErrors.newPassword ||
      nextErrors.confirmPassword
    ) {
      setPasswordFieldErrors(nextErrors);
      return;
    }

    setPasswordFieldErrors({});
    passwordInFlightRef.current = true;
    setPasswordPending(true);
    let redirecting = false;
    beginAuthRedirect();
    try {
      const result = await changePassword({ currentPassword, newPassword });
      if (!result.ok) {
        setPasswordError(result.errorKey);
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      redirecting = true;
      completeAuthNavigation(`/${locale}/sign-in?notice=password-changed`);
    } finally {
      if (!redirecting) clearAuthRedirect();
      passwordInFlightRef.current = false;
      setPasswordPending(false);
    }
  }

  async function handleStartTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      twoFactorInFlightRef.current ||
      twoFactorPending ||
      isAuthRedirectPending()
    )
      return;
    setTwoFactorError(null);
    setTwoFactorStatus(null);
    if (enablePassword.length === 0) {
      setTwoFactorFieldError(t("validation.passwordRequired"));
      return;
    }
    setTwoFactorFieldError(undefined);
    twoFactorInFlightRef.current = true;
    setTwoFactorPending(true);
    try {
      const result = await enableTwoFactor({ password: enablePassword });
      if (!result.ok) {
        setTwoFactorError(result.errorKey);
        return;
      }
      setEnablePassword("");
      setEnrollment(result.data);
      setConfirmCode("");
      setCopyFeedback(null);
    } finally {
      twoFactorInFlightRef.current = false;
      setTwoFactorPending(false);
    }
  }

  async function handleConfirmEnableTwoFactor(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (
      twoFactorInFlightRef.current ||
      twoFactorPending ||
      isAuthRedirectPending()
    )
      return;
    setTwoFactorError(null);
    setTwoFactorStatus(null);
    if (!isValidTotpCode(confirmCode)) {
      setTwoFactorFieldError(t("validation.invalidTotp"));
      return;
    }
    setTwoFactorFieldError(undefined);
    twoFactorInFlightRef.current = true;
    setTwoFactorPending(true);
    try {
      const result = await verifyTotpCode({ code: confirmCode });
      if (!result.ok) {
        setTwoFactorError(result.errorKey);
        return;
      }
      const sameContext = await confirmPrivateContext(context);
      if (!sameContext) {
        setTwoFactorError("sessionExpired");
        return;
      }
      setEnrollment(null);
      setConfirmCode("");
      setCopyFeedback(null);
      setTwoFactorEnabled(true);
      setMfaFresh(true);
      setTwoFactorStatus(t("security.twoFactorActivated"));
    } finally {
      twoFactorInFlightRef.current = false;
      setTwoFactorPending(false);
    }
  }

  async function handleRenewMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      twoFactorInFlightRef.current ||
      twoFactorPending ||
      isAuthRedirectPending()
    )
      return;
    setTwoFactorError(null);
    setTwoFactorStatus(null);
    if (!isValidTotpCode(renewCode)) {
      setRenewFieldError(t("validation.invalidTotp"));
      return;
    }
    setRenewFieldError(undefined);
    twoFactorInFlightRef.current = true;
    setTwoFactorPending(true);
    try {
      const result = await verifyTotpCode({ code: renewCode });
      if (!result.ok) {
        setTwoFactorError(result.errorKey);
        return;
      }
      const sameContext = await confirmPrivateContext(context);
      if (!sameContext) {
        setTwoFactorError("sessionExpired");
        return;
      }
      setRenewCode("");
      setMfaFresh(true);
      setTwoFactorStatus(t("security.mfaRenewed"));
    } finally {
      twoFactorInFlightRef.current = false;
      setTwoFactorPending(false);
    }
  }

  async function handleGenerateBackupCodes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      twoFactorInFlightRef.current ||
      twoFactorPending ||
      isAuthRedirectPending()
    )
      return;
    setTwoFactorError(null);
    setTwoFactorStatus(null);
    if (backupPassword.length === 0) {
      setBackupFieldError(t("validation.passwordRequired"));
      return;
    }
    setBackupFieldError(undefined);
    twoFactorInFlightRef.current = true;
    setTwoFactorPending(true);
    try {
      const result = await generateBackupCodes({ password: backupPassword });
      if (!result.ok) {
        if (result.errorKey === "mfaRenewalRequired") setMfaFresh(false);
        setTwoFactorError(result.errorKey);
        return;
      }
      setBackupPassword("");
      setGeneratedBackupCodes(result.data.backupCodes);
      setCopyFeedback(null);
    } finally {
      twoFactorInFlightRef.current = false;
      setTwoFactorPending(false);
    }
  }

  async function handleDisableTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      twoFactorInFlightRef.current ||
      twoFactorPending ||
      isAuthRedirectPending()
    )
      return;
    setTwoFactorError(null);
    setTwoFactorStatus(null);
    if (disablePassword.length === 0) {
      setDisableFieldError(t("validation.passwordRequired"));
      return;
    }
    setDisableFieldError(undefined);
    twoFactorInFlightRef.current = true;
    setTwoFactorPending(true);
    let redirecting = false;
    beginAuthRedirect();
    try {
      const result = await disableTwoFactor({ password: disablePassword });
      if (!result.ok) {
        if (result.errorKey === "mfaRenewalRequired") setMfaFresh(false);
        setTwoFactorError(result.errorKey);
        return;
      }
      setDisablePassword("");
      setGeneratedBackupCodes(null);
      redirecting = true;
      completeAuthNavigation(`/${locale}/sign-in?notice=mfa-disabled`);
    } finally {
      if (!redirecting) clearAuthRedirect();
      twoFactorInFlightRef.current = false;
      setTwoFactorPending(false);
    }
  }

  async function handleSignOut() {
    if (sessionInFlightRef.current || sessionPending || isAuthRedirectPending())
      return;
    setSessionError(null);
    sessionInFlightRef.current = true;
    setSessionPending(true);
    let redirecting = false;
    beginAuthRedirect();
    try {
      const result = await signOutCurrentSession();
      if (!result.ok) {
        setSessionError(result.errorKey);
        return;
      }
      redirecting = true;
      completeAuthNavigation(`/${locale}/sign-in?notice=signed-out`);
    } finally {
      if (!redirecting) clearAuthRedirect();
      sessionInFlightRef.current = false;
      setSessionPending(false);
    }
  }

  async function handleRevokeAllSessions() {
    if (sessionInFlightRef.current || sessionPending || isAuthRedirectPending())
      return;
    setSessionError(null);
    sessionInFlightRef.current = true;
    setSessionPending(true);
    let redirecting = false;
    beginAuthRedirect();
    try {
      const result = await revokeAllUserSessions();
      if (!result.ok) {
        setSessionError(result.errorKey);
        return;
      }
      redirecting = true;
      completeAuthNavigation(`/${locale}/sign-in?notice=sessions-revoked`);
    } finally {
      if (!redirecting) clearAuthRedirect();
      sessionInFlightRef.current = false;
      setSessionPending(false);
    }
  }

  const manualSecret = enrollment
    ? extractTotpSecret(enrollment.totpURI)
    : null;

  return (
    <div className="mt-8 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle id="security-overview-heading" className="text-xl">
              {t("security.summaryTitle")}
            </CardTitle>
            <Badge variant={twoFactorEnabled ? "success" : "neutral"}>
              {twoFactorEnabled
                ? t("security.twoFactorEnabled")
                : t("security.twoFactorDisabled")}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface-raised/60 p-4">
              <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("security.signedInAs")}
              </dt>
              <dd className="mt-1.5 font-mono text-sm font-medium break-all text-foreground">
                {initialState.email}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-surface-raised/60 p-4">
              <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("security.twoFactorStatusLabel")}
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-foreground">
                {twoFactorEnabled
                  ? t("security.twoFactorEnabled")
                  : t("security.twoFactorDisabled")}
              </dd>
            </div>
            {(twoFactorEnabled || initialState.isStaff) && (
              <div className="rounded-lg border border-border bg-surface-raised/60 p-4 sm:col-span-2">
                <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {t("security.mfaAssuranceLabel")}
                </dt>
                <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-medium">
                  <Badge variant={mfaFresh ? "success" : "warning"}>
                    {mfaFresh ? t("security.mfaFresh") : t("security.mfaStale")}
                  </Badge>
                </dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle id="security-password-heading" className="text-xl">
            {t("security.passwordTitle")}
          </CardTitle>
          <CardDescription className="max-w-2xl">
            {t("security.passwordIntro")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {passwordError && (
            <Alert variant="destructive" role="alert">
              {t(`errors.${passwordError}`)}
            </Alert>
          )}

          <form
            onSubmit={(event) => void handleChangePassword(event)}
            noValidate
            className="max-w-md space-y-4"
          >
            <PasswordField
              id="security-current-password"
              name="currentPassword"
              label={t("common.currentPassword")}
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              maxLength={MAX_PASSWORD_LENGTH}
              disabled={passwordPending}
              error={passwordFieldErrors.currentPassword}
              showLabel={t("common.showPassword")}
              hideLabel={t("common.hidePassword")}
            />

            <PasswordField
              id="security-new-password"
              name="newPassword"
              label={t("common.newPassword")}
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              disabled={passwordPending}
              hint={t("common.passwordPolicy")}
              error={passwordFieldErrors.newPassword}
              showLabel={t("common.showPassword")}
              hideLabel={t("common.hidePassword")}
            />

            <PasswordField
              id="security-confirm-password"
              name="confirmPassword"
              label={t("common.confirmPassword")}
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              maxLength={MAX_PASSWORD_LENGTH}
              disabled={passwordPending}
              error={passwordFieldErrors.confirmPassword}
              showLabel={t("common.showPassword")}
              hideLabel={t("common.hidePassword")}
            />

            <Button type="submit" variant="primary" disabled={passwordPending}>
              {passwordPending
                ? t("common.working")
                : t("security.passwordSubmit")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle id="security-2fa-heading" className="text-xl">
            {t("security.twoFactorTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {twoFactorStatus && (
            <Alert variant="success" role="status">
              {twoFactorStatus}
            </Alert>
          )}

          {twoFactorError && (
            <Alert variant="destructive" role="alert">
              {t(`errors.${twoFactorError}`)}
            </Alert>
          )}

          {!twoFactorEnabled ? (
            <div className="space-y-6">
              {!enrollment ? (
                <>
                  <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    {t("security.twoFactorDisabledIntro")}
                  </p>
                  <form
                    onSubmit={(event) => void handleStartTwoFactor(event)}
                    noValidate
                    className="max-w-md space-y-4"
                  >
                    <PasswordField
                      id="security-enable-2fa-password"
                      name="password"
                      label={t("common.currentPassword")}
                      value={enablePassword}
                      onChange={setEnablePassword}
                      autoComplete="current-password"
                      maxLength={MAX_PASSWORD_LENGTH}
                      disabled={twoFactorPending}
                      error={twoFactorFieldError}
                      showLabel={t("common.showPassword")}
                      hideLabel={t("common.hidePassword")}
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={twoFactorPending}
                    >
                      {twoFactorPending
                        ? t("common.working")
                        : t("security.startTwoFactor")}
                    </Button>
                  </form>
                </>
              ) : (
                <div className="space-y-6">
                  <Alert variant="warning" role="status" className="max-w-2xl">
                    {t("security.setupWarning")}
                  </Alert>

                  <div className="inline-block rounded-lg border border-border-strong bg-white p-3">
                    <QRCodeSVG
                      value={enrollment.totpURI}
                      size={220}
                      marginSize={4}
                      level="M"
                      title={t("security.qrTitle")}
                      role="img"
                      className="h-auto max-w-full"
                    />
                  </div>

                  {manualSecret && (
                    <div className="max-w-xl space-y-1.5">
                      <Label htmlFor="totp-manual-secret">
                        {t("security.manualKeyLabel")}
                      </Label>
                      <div className="flex flex-wrap gap-2">
                        <Input
                          id="totp-manual-secret"
                          readOnly
                          autoComplete="off"
                          spellCheck={false}
                          value={manualSecret}
                          className="flex-1 font-mono text-sm tracking-[0.04em]"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() =>
                            void handleCopy("secret", manualSecret)
                          }
                        >
                          {copyFeedback?.target === "secret" &&
                          copyFeedback.state === "copied"
                            ? t("common.copied")
                            : t("common.copy")}
                        </Button>
                      </div>
                      {copyFeedback?.target === "secret" &&
                        copyFeedback.state === "failed" && (
                          <p
                            role="alert"
                            className="text-xs text-destructive-text"
                          >
                            {t("common.copyFailed")}
                          </p>
                        )}
                    </div>
                  )}

                  <div className="max-w-xl space-y-1.5">
                    <Label htmlFor="totp-uri">
                      {t("security.otpauthUriLabel")}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      <Input
                        id="totp-uri"
                        readOnly
                        autoComplete="off"
                        spellCheck={false}
                        value={enrollment.totpURI}
                        className="flex-1 font-mono text-xs"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          void handleCopy("uri", enrollment.totpURI)
                        }
                      >
                        {copyFeedback?.target === "uri" &&
                        copyFeedback.state === "copied"
                          ? t("common.copied")
                          : t("common.copy")}
                      </Button>
                    </div>
                    {copyFeedback?.target === "uri" &&
                      copyFeedback.state === "failed" && (
                        <p
                          role="alert"
                          className="text-xs text-destructive-text"
                        >
                          {t("common.copyFailed")}
                        </p>
                      )}
                  </div>

                  {enrollment.backupCodes.length > 0 && (
                    <div className="max-w-xl space-y-3 rounded-lg border border-border-strong bg-surface-raised/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {t("security.backupCodesLabel")}
                        </h3>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() =>
                            void handleCopy(
                              "codes",
                              enrollment.backupCodes.join("\n"),
                            )
                          }
                        >
                          {copyFeedback?.target === "codes" &&
                          copyFeedback.state === "copied"
                            ? t("common.copied")
                            : t("common.copy")}
                        </Button>
                      </div>
                      {copyFeedback?.target === "codes" &&
                        copyFeedback.state === "failed" && (
                          <p
                            role="alert"
                            className="text-xs text-destructive-text"
                          >
                            {t("common.copyFailed")}
                          </p>
                        )}
                      <ul className="grid grid-cols-2 gap-2 font-mono text-sm tabular-nums">
                        {enrollment.backupCodes.map((backupCode) => (
                          <li
                            key={backupCode}
                            className="rounded-md border border-border bg-background px-3 py-2 text-foreground"
                          >
                            <code>{backupCode}</code>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <Separator />

                  <form
                    onSubmit={(event) =>
                      void handleConfirmEnableTwoFactor(event)
                    }
                    noValidate
                    className="max-w-md space-y-4"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="totp-confirm-code">
                        {t("security.confirmCodeLabel")}
                      </Label>
                      <Input
                        id="totp-confirm-code"
                        name="code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={MAX_TOTP_INPUT_LENGTH}
                        value={confirmCode}
                        onChange={(event) => setConfirmCode(event.target.value)}
                        required
                        disabled={twoFactorPending}
                        aria-invalid={twoFactorFieldError ? true : undefined}
                        aria-describedby={
                          twoFactorFieldError
                            ? "totp-confirm-code-error"
                            : undefined
                        }
                        className="font-mono tracking-[0.08em] tabular-nums"
                      />
                      {twoFactorFieldError && (
                        <p
                          id="totp-confirm-code-error"
                          className="text-sm text-destructive-text"
                        >
                          {twoFactorFieldError}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={twoFactorPending}
                      >
                        {twoFactorPending
                          ? t("common.working")
                          : t("security.confirmEnableSubmit")}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={twoFactorPending}
                        onClick={() => {
                          setEnrollment(null);
                          setConfirmCode("");
                          setCopyFeedback(null);
                          setTwoFactorError(null);
                          setTwoFactorFieldError(undefined);
                        }}
                      >
                        {t("security.cancelSetup")}
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {t("security.twoFactorEnabledIntro")}
              </p>

              {!mfaFresh && (
                <form
                  onSubmit={(event) => void handleRenewMfa(event)}
                  noValidate
                  className="max-w-md space-y-4 rounded-lg border border-warning/35 bg-surface-raised/60 p-5"
                >
                  <div className="space-y-1">
                    <h3 className="font-display font-semibold text-foreground">
                      {t("security.renewMfaTitle")}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {t("security.renewMfaIntro")}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="security-renew-totp">
                      {t("signIn.totpCode")}
                    </Label>
                    <Input
                      id="security-renew-totp"
                      name="code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={MAX_TOTP_INPUT_LENGTH}
                      value={renewCode}
                      onChange={(event) => setRenewCode(event.target.value)}
                      required
                      disabled={twoFactorPending}
                      aria-invalid={renewFieldError ? true : undefined}
                      aria-describedby={
                        renewFieldError
                          ? "security-renew-totp-error"
                          : undefined
                      }
                      className="font-mono tracking-[0.08em] tabular-nums"
                    />
                    {renewFieldError && (
                      <p
                        id="security-renew-totp-error"
                        className="text-sm text-destructive-text"
                      >
                        {renewFieldError}
                      </p>
                    )}
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={twoFactorPending}
                  >
                    {twoFactorPending
                      ? t("common.working")
                      : t("security.renewMfaSubmit")}
                  </Button>
                </form>
              )}

              <Separator />

              <div className="space-y-4">
                <div>
                  <h3 className="font-display font-semibold text-foreground">
                    {t("security.backupRegenerateTitle")}
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    {t("security.backupRegenerateIntro")}
                  </p>
                </div>
                <form
                  onSubmit={(event) => void handleGenerateBackupCodes(event)}
                  noValidate
                  className="max-w-md space-y-4"
                >
                  <PasswordField
                    id="security-backup-password"
                    name="backupPassword"
                    label={t("common.currentPassword")}
                    value={backupPassword}
                    onChange={setBackupPassword}
                    autoComplete="current-password"
                    maxLength={MAX_PASSWORD_LENGTH}
                    disabled={twoFactorPending}
                    error={backupFieldError}
                    showLabel={t("common.showPassword")}
                    hideLabel={t("common.hidePassword")}
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={twoFactorPending}
                  >
                    {twoFactorPending
                      ? t("common.working")
                      : t("security.backupRegenerateSubmit")}
                  </Button>
                </form>

                {generatedBackupCodes && (
                  <div className="max-w-xl space-y-3 rounded-lg border border-border-strong bg-surface-raised/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-foreground">
                        {t("security.backupCodesLabel")}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() =>
                            void handleCopy(
                              "codes",
                              generatedBackupCodes.join("\n"),
                            )
                          }
                        >
                          {copyFeedback?.target === "codes" &&
                          copyFeedback.state === "copied"
                            ? t("common.copied")
                            : t("common.copy")}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setGeneratedBackupCodes(null);
                            setCopyFeedback(null);
                          }}
                        >
                          {t("security.hideBackupCodes")}
                        </Button>
                      </div>
                    </div>
                    {copyFeedback?.target === "codes" &&
                      copyFeedback.state === "failed" && (
                        <p
                          role="alert"
                          className="text-xs text-destructive-text"
                        >
                          {t("common.copyFailed")}
                        </p>
                      )}
                    <ul className="grid grid-cols-2 gap-2 font-mono text-sm tabular-nums">
                      {generatedBackupCodes.map((backupCode) => (
                        <li
                          key={backupCode}
                          className="rounded-md border border-border bg-background px-3 py-2 text-foreground"
                        >
                          <code>{backupCode}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-4">
                <div>
                  <h3 className="font-display font-semibold text-foreground">
                    {t("security.disableTwoFactorTitle")}
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    {t("security.disableTwoFactorIntro")}
                  </p>
                </div>
                <form
                  onSubmit={(event) => void handleDisableTwoFactor(event)}
                  noValidate
                  className="max-w-md space-y-4"
                >
                  <PasswordField
                    id="security-disable-2fa-password"
                    name="disablePassword"
                    label={t("common.currentPassword")}
                    value={disablePassword}
                    onChange={setDisablePassword}
                    autoComplete="current-password"
                    maxLength={MAX_PASSWORD_LENGTH}
                    disabled={twoFactorPending}
                    error={disableFieldError}
                    showLabel={t("common.showPassword")}
                    hideLabel={t("common.hidePassword")}
                  />
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={twoFactorPending}
                  >
                    {twoFactorPending
                      ? t("common.working")
                      : t("security.disableTwoFactorSubmit")}
                  </Button>
                </form>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle id="security-sessions-heading" className="text-xl">
            {t("security.sessionsTitle")}
          </CardTitle>
          <CardDescription className="max-w-2xl">
            {t("security.sessionsIntro")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {sessionError && (
            <Alert variant="destructive" role="alert">
              {t(`errors.${sessionError}`)}
            </Alert>
          )}

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={sessionPending}
              onClick={() => void handleSignOut()}
            >
              {sessionPending ? t("common.working") : t("security.signOut")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={sessionPending}
              onClick={() => void handleRevokeAllSessions()}
            >
              {sessionPending
                ? t("common.working")
                : t("security.revokeAllSessions")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
