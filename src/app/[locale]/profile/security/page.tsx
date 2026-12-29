import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { failure } from "@/lib/result";
import { renderContext } from "@/server/auth/render-context";
import { safeCurrentActor } from "@/server/auth/runtime";
import { signInHref } from "@/features/auth/domain/contracts";
import { getAccountSecurityState } from "@/features/auth/server/security-state";
import { SecurityPanel } from "@/features/auth/ui/security-panel";
import { ProfileShell } from "@/features/profile/ui/shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ProfileSecurityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("Auth");
  const messages = await getMessages();
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const result = actorResult.ok
    ? await getAccountSecurityState(database(), actor)
    : failure("DEPENDENCY_UNAVAILABLE");

  return (
    <ProfileShell context={context} path="/profile/security">
      <div className="space-y-3">
        <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
          {t("security.title")}
        </h1>
        {result.ok && (
          <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
            {t("security.intro")}
          </p>
        )}
      </div>

      {!result.ok ? (
        <div className="mt-6 space-y-4">
          <Alert variant="destructive" role="alert">
            {result.error.code === "UNAUTHENTICATED"
              ? t("security.unauthenticated")
              : t("security.unavailable")}
          </Alert>
          {result.error.code === "UNAUTHENTICATED" && (
            <a
              href={signInHref(locale, `/${locale}/profile/security`)}
              data-full-document-link="true"
              className={buttonVariants({ variant: "primary" })}
            >
              {t("common.goToSignIn")}
            </a>
          )}
        </div>
      ) : (
        <NextIntlClientProvider
          locale={locale}
          timeZone="Asia/Baku"
          messages={{ Auth: messages.Auth }}
        >
          <SecurityPanel
            key={context}
            locale={locale}
            context={context}
            initialState={result.data}
          />
        </NextIntlClientProvider>
      )}
    </ProfileShell>
  );
}
