"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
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
import {
  authInputClass,
  PasswordField,
} from "@/features/auth/ui/password-field";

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
    <div className="mt-8 space-y-8">
      <section
        aria-labelledby="security-overview-heading"
        className="rounded-lg border bg-surface-raised p-6"
      >
        <h2 id="security-overview-heading" className="text-xl font-semibold">
          {t("security.summaryTitle")}
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">
              {t("security.signedInAs")}
            </dt>
            <dd className="mt-1 font-medium break-all">{initialState.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">
              {t("security.twoFactorStatusLabel")}
            </dt>
            <dd className="mt-1 font-semibold">
              {twoFactorEnabled
                ? t("security.twoFactorEnabled")
                : t("security.twoFactorDisabled")}
            </dd>
          </div>
          {(twoFactorEnabled || initialState.isStaff) && (
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted-foreground">
                {t("security.mfaAssuranceLabel")}
              </dt>
              <dd className="mt-1 text-sm font-medium">
                {mfaFresh ? t("security.mfaFresh") : t("security.mfaStale")}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section
        aria-labelledby="security-password-heading"
        className="rounded-lg border bg-surface-raised p-6"
      >
        <h2 id="security-password-heading" className="text-xl font-semibold">
          {t("security.passwordTitle")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {t("security.passwordIntro")}
        </p>

        {passwordError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-destructive bg-surface p-4 text-sm text-destructive"
          >
            {t(`errors.${passwordError}`)}
          </div>
        )}

        <form
          onSubmit={(event) => void handleChangePassword(event)}
          noValidate
          className="mt-5 max-w-md space-y-4"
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

          <Button
            type="submit"
            className="min-h-11 cursor-pointer"
            disabled={passwordPending}
          >
            {passwordPending
              ? t("common.working")
              : t("security.passwordSubmit")}
          </Button>
        </form>
      </section>

      <section
        aria-labelledby="security-2fa-heading"
        className="rounded-lg border bg-surface-raised p-6"
      >
        <h2 id="security-2fa-heading" className="text-xl font-semibold">
          {t("security.twoFactorTitle")}
        </h2>

        {twoFactorStatus && (
          <div
            role="status"
            className="mt-4 rounded-md border border-border-strong bg-surface p-4 text-sm"
          >
            {twoFactorStatus}
          </div>
        )}

        {twoFactorError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-destructive bg-surface p-4 text-sm text-destructive"
          >
            {t(`errors.${twoFactorError}`)}
          </div>
        )}

        {!twoFactorEnabled ? (
          <div className="mt-4 space-y-6">
            {!enrollment ? (
              <>
                <p className="max-w-2xl text-sm text-muted-foreground">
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
                    className="min-h-11 cursor-pointer"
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
                <p className="max-w-2xl rounded-md border border-border-strong bg-surface p-4 text-sm">
                  {t("security.setupWarning")}
                </p>

                <div className="inline-block rounded-lg border bg-white p-3">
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
                    <label
                      htmlFor="totp-manual-secret"
                      className="block text-sm font-semibold"
                    >
                      {t("security.manualKeyLabel")}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        id="totp-manual-secret"
                        readOnly
                        autoComplete="off"
                        spellCheck={false}
                        value={manualSecret}
                        className={`${authInputClass} flex-1 font-mono text-sm`}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 cursor-pointer"
                        onClick={() => void handleCopy("secret", manualSecret)}
                      >
                        {copyFeedback?.target === "secret" &&
                        copyFeedback.state === "copied"
                          ? t("common.copied")
                          : t("common.copy")}
                      </Button>
                    </div>
                    {copyFeedback?.target === "secret" &&
                      copyFeedback.state === "failed" && (
                        <p role="alert" className="text-xs text-destructive">
                          {t("common.copyFailed")}
                        </p>
                      )}
                  </div>
                )}

                <div className="max-w-xl space-y-1.5">
                  <label
                    htmlFor="totp-uri"
                    className="block text-sm font-semibold"
                  >
                    {t("security.otpauthUriLabel")}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      id="totp-uri"
                      readOnly
                      autoComplete="off"
                      spellCheck={false}
                      value={enrollment.totpURI}
                      className={`${authInputClass} flex-1 font-mono text-xs`}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 cursor-pointer"
                      onClick={() => void handleCopy("uri", enrollment.totpURI)}
                    >
                      {copyFeedback?.target === "uri" &&
                      copyFeedback.state === "copied"
                        ? t("common.copied")
                        : t("common.copy")}
                    </Button>
                  </div>
                  {copyFeedback?.target === "uri" &&
                    copyFeedback.state === "failed" && (
                      <p role="alert" className="text-xs text-destructive">
                        {t("common.copyFailed")}
                      </p>
                    )}
                </div>

                {enrollment.backupCodes.length > 0 && (
                  <div className="max-w-xl space-y-3 rounded-md border bg-surface p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">
                        {t("security.backupCodesLabel")}
                      </h3>
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 cursor-pointer"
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
                        <p role="alert" className="text-xs text-destructive">
                          {t("common.copyFailed")}
                        </p>
                      )}
                    <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
                      {enrollment.backupCodes.map((backupCode) => (
                        <li
                          key={backupCode}
                          className="rounded border bg-background px-3 py-1.5"
                        >
                          <code>{backupCode}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <form
                  onSubmit={(event) => void handleConfirmEnableTwoFactor(event)}
                  noValidate
                  className="max-w-md space-y-4 border-t pt-5"
                >
                  <div className="space-y-1.5">
                    <label
                      htmlFor="totp-confirm-code"
                      className="block text-sm font-semibold"
                    >
                      {t("security.confirmCodeLabel")}
                    </label>
                    <input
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
                      className={authInputClass}
                    />
                    {twoFactorFieldError && (
                      <p
                        id="totp-confirm-code-error"
                        className="text-sm text-destructive"
                      >
                        {twoFactorFieldError}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="submit"
                      className="min-h-11 cursor-pointer"
                      disabled={twoFactorPending}
                    >
                      {twoFactorPending
                        ? t("common.working")
                        : t("security.confirmEnableSubmit")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 cursor-pointer"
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
          <div className="mt-4 space-y-6">
            <p className="max-w-2xl text-sm text-muted-foreground">
              {t("security.twoFactorEnabledIntro")}
            </p>

            {!mfaFresh && (
              <form
                onSubmit={(event) => void handleRenewMfa(event)}
                noValidate
                className="max-w-md space-y-4 rounded-md border bg-surface p-5"
              >
                <div className="space-y-1">
                  <h3 className="font-semibold">
                    {t("security.renewMfaTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {t("security.renewMfaIntro")}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="security-renew-totp"
                    className="block text-sm font-semibold"
                  >
                    {t("signIn.totpCode")}
                  </label>
                  <input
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
                      renewFieldError ? "security-renew-totp-error" : undefined
                    }
                    className={authInputClass}
                  />
                  {renewFieldError && (
                    <p
                      id="security-renew-totp-error"
                      className="text-sm text-destructive"
                    >
                      {renewFieldError}
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="min-h-11 cursor-pointer"
                  disabled={twoFactorPending}
                >
                  {twoFactorPending
                    ? t("common.working")
                    : t("security.renewMfaSubmit")}
                </Button>
              </form>
            )}

            <div className="space-y-4 border-t pt-5">
              <div>
                <h3 className="font-semibold">
                  {t("security.backupRegenerateTitle")}
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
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
                  variant="outline"
                  className="min-h-11 cursor-pointer"
                  disabled={twoFactorPending}
                >
                  {twoFactorPending
                    ? t("common.working")
                    : t("security.backupRegenerateSubmit")}
                </Button>
              </form>

              {generatedBackupCodes && (
                <div className="max-w-xl space-y-3 rounded-md border bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold">
                      {t("security.backupCodesLabel")}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 cursor-pointer"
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
                        variant="outline"
                        className="min-h-11 cursor-pointer"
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
                      <p role="alert" className="text-xs text-destructive">
                        {t("common.copyFailed")}
                      </p>
                    )}
                  <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
                    {generatedBackupCodes.map((backupCode) => (
                      <li
                        key={backupCode}
                        className="rounded border bg-background px-3 py-1.5"
                      >
                        <code>{backupCode}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-4 border-t pt-5">
              <div>
                <h3 className="font-semibold">
                  {t("security.disableTwoFactorTitle")}
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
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
                  className="min-h-11 cursor-pointer"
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
      </section>

      <section
        aria-labelledby="security-sessions-heading"
        className="rounded-lg border bg-surface-raised p-6"
      >
        <h2 id="security-sessions-heading" className="text-xl font-semibold">
          {t("security.sessionsTitle")}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {t("security.sessionsIntro")}
        </p>

        {sessionError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-destructive bg-surface p-4 text-sm text-destructive"
          >
            {t(`errors.${sessionError}`)}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 cursor-pointer"
            disabled={sessionPending}
            onClick={() => void handleSignOut()}
          >
            {sessionPending ? t("common.working") : t("security.signOut")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="min-h-11 cursor-pointer"
            disabled={sessionPending}
            onClick={() => void handleRevokeAllSessions()}
          >
            {sessionPending
              ? t("common.working")
              : t("security.revokeAllSessions")}
          </Button>
        </div>
      </section>
    </div>
  );
}
