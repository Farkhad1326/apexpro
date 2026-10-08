"use client";

import { useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { authFetch } from "@/lib/auth-transition";
import { buttonVariants } from "@/components/ui/button";
import type en from "@/i18n/messages/en.json";

const control =
  "min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2";

/** Small local operator console. Secrets stay in memory and are cleared on logout. */
export function QaAccess({
  locale,
  labels,
}: {
  locale: string;
  labels: typeof en.ManualQa;
}) {
  const t = (key: keyof typeof labels) => labels[key];
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [enrollment, setEnrollment] = useState<{
    uri: string;
    codes: string[];
  }>();
  async function submit(event: FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (path === "sign-up/email" || path === "send-verification-email")
      values.callbackURL = `/${locale}/qa`;
    setPending(true);
    setStatus("");
    if (path === "two-factor/enable" || path === "sign-out")
      setEnrollment(undefined);
    try {
      const response = await authFetch(`/api/auth/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
        cache: "no-store",
      });
      const body = await response.json();
      if (!response.ok) {
        setStatus(t(response.status === 429 ? "rateLimited" : "failed"));
        return;
      }
      if (path === "two-factor/enable" && typeof body.totpURI === "string")
        setEnrollment({
          uri: body.totpURI,
          codes: Array.isArray(body.backupCodes) ? body.backupCodes : [],
        });
      if (path === "two-factor/verify-totp") setEnrollment(undefined);
      setStatus(
        t(
          body.twoFactorRedirect
            ? "challenge"
            : path === "sign-up/email" || path === "send-verification-email"
              ? "sent"
              : "success",
        ),
      );
      form.reset();
    } catch {
      setStatus(t("failed"));
    } finally {
      setPending(false);
    }
  }
  const field = (name: string, type: string, autoComplete: string) => (
    <label className="block space-y-2">
      <span>{t(name as "email" | "password" | "name" | "code")}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        minLength={name === "password" ? 12 : undefined}
        pattern={name === "code" ? "[0-9]{6}" : undefined}
        inputMode={name === "code" ? "numeric" : undefined}
        className={control}
      />
    </label>
  );
  const forms = [
    {
      path: "sign-up/email",
      title: "register",
      fields: (
        <>
          {field("name", "text", "name")}
          {field("email", "email", "email")}
          {field("password", "password", "new-password")}
        </>
      ),
    },
    {
      path: "send-verification-email",
      title: "resend",
      fields: field("email", "email", "email"),
    },
    {
      path: "sign-in/email",
      title: "login",
      fields: (
        <>
          {field("email", "email", "email")}
          {field("password", "password", "current-password")}
        </>
      ),
    },
    {
      path: "two-factor/enable",
      title: "enroll",
      fields: field("password", "password", "current-password"),
    },
    {
      path: "two-factor/verify-totp",
      title: "verifyTotp",
      fields: field("code", "text", "one-time-code"),
    },
    { path: "sign-out", title: "logout", fields: null },
  ] as const;
  return (
    <div className="max-w-2xl space-y-6">
      <p role="status" aria-live="polite">
        {status}
      </p>
      <p>{t("mailHelp")}</p>
      {forms.map(({ path, title, fields }) => (
        <form
          key={path}
          onSubmit={(event) => void submit(event, path)}
          className="rounded-lg border p-5"
        >
          <fieldset disabled={pending} className="space-y-4">
            <legend className="mb-3 text-xl font-semibold">{t(title)}</legend>
            {fields}
            <button className={buttonVariants()}>{t(title)}</button>
          </fieldset>
        </form>
      ))}
      {enrollment && (
        <section className="space-y-4 rounded-lg border p-5">
          <h2 className="text-xl font-semibold">{t("enrollment")}</h2>
          <p>{t("enrollmentHelp")}</p>
          <QRCodeSVG
            value={enrollment.uri}
            size={256}
            marginSize={4}
            level="M"
            title={t("qr")}
            role="img"
            className="h-auto max-w-full"
          />
          <label className="block space-y-2">
            <span>{t("manualKey")}</span>
            <input
              readOnly
              autoComplete="off"
              spellCheck={false}
              value={new URL(enrollment.uri).searchParams.get("secret") ?? ""}
              className={control}
            />
          </label>
          <label className="block space-y-2">
            <span>{t("uri")}</span>
            <input
              readOnly
              autoComplete="off"
              spellCheck={false}
              value={enrollment.uri}
              className={control}
            />
          </label>
          <p>{t("recovery")}</p>
          <ul>
            {enrollment.codes.map((code) => (
              <li key={code}>
                <code>{code}</code>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setEnrollment(undefined)}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("hide")}
          </button>
        </section>
      )}
    </div>
  );
}
