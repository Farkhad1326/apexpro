"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { authFetch } from "@/lib/auth-transition";
import { Button } from "@/components/ui/button";

/** Renew assurance in the existing session without navigating or replaying edits.
 * Account/session changes still trigger PrivateBoundary's document reset. */
export function EditorialMfa({
  context,
  reload = false,
}: {
  context: string;
  reload?: boolean;
}) {
  const t = useTranslations("Programs");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"success" | "failed" | "limited">();
  return (
    <form
      aria-label={t("mfaRenew")}
      className="mt-6 space-y-4 rounded-md border p-5"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const code = String(new FormData(form).get("code"));
        setPending(true);
        setStatus(undefined);
        try {
          const response = await authFetch("/api/auth/two-factor/verify-totp", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code }),
          });
          if (response.ok) {
            // Do not report renewal for a different/revoked session. The private
            // boundary also validates and disposes stale content independently.
            const current = await fetch("/api/private-context", {
              method: "POST",
              body: context,
              cache: "no-store",
              credentials: "same-origin",
            });
            if (current.status !== 204) {
              setStatus("failed");
              return;
            }
            form.reset();
            setStatus("success");
            if (reload) window.location.reload();
          } else setStatus(response.status === 429 ? "limited" : "failed");
        } catch {
          setStatus("failed");
        } finally {
          setPending(false);
        }
      }}
    >
      <p>{t("mfaRequired")}</p>
      <label className="block">
        {t("mfaCode")}
        <input
          name="code"
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          required
          disabled={pending}
          className="min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2 text-foreground"
        />
      </label>
      <Button disabled={pending}>{t("mfaRenew")}</Button>
      {status && (
        <p role={status === "success" ? "status" : "alert"}>
          {status === "success"
            ? t("mfaSuccess")
            : status === "limited"
              ? t("errors.RATE_LIMITED")
              : t("mfaFailed")}
        </p>
      )}
    </form>
  );
}
