"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authFetch } from "@/lib/auth-transition";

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
      className="mt-6 space-y-4 rounded-xl border border-warning/40 bg-surface p-6"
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
      <div className="flex items-start gap-3">
        <ShieldCheck
          className="mt-0.5 size-5 shrink-0 text-warning"
          aria-hidden="true"
        />
        <p className="text-sm leading-relaxed text-foreground">
          {t("mfaRequired")}
        </p>
      </div>

      <label className="block max-w-xs space-y-2 text-sm font-medium text-foreground">
        <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
          {t("mfaCode")}
        </span>
        <Input
          name="code"
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          required
          disabled={pending}
          className="font-mono tracking-[0.2em] tabular-nums"
        />
      </label>

      <Button type="submit" variant="primary" disabled={pending}>
        {t("mfaRenew")}
      </Button>

      {status && (
        <Alert
          variant={status === "success" ? "success" : "destructive"}
          role={status === "success" ? "status" : "alert"}
        >
          {status === "success"
            ? t("mfaSuccess")
            : status === "limited"
              ? t("errors.RATE_LIMITED")
              : t("mfaFailed")}
        </Alert>
      )}
    </form>
  );
}
