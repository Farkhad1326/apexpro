import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { renderContext } from "@/server/auth/render-context";
import { currentActor } from "@/server/auth/runtime";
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
  const actor = await currentActor(await headers());
  const context = renderContext(actor);
  const result = await getAccountSecurityState(database(), actor);

  return (
    <ProfileShell context={context} path="/profile/security">
      <h1 className="text-3xl font-bold">{t("security.title")}</h1>
      {!result.ok ? (
        <div className="mt-6 space-y-4">
          <p role="alert">
            {result.error.code === "UNAUTHENTICATED"
              ? t("security.unauthenticated")
              : t("security.unavailable")}
          </p>
          {result.error.code === "UNAUTHENTICATED" && (
            <a
              href={`/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/profile/security`)}`}
              className={buttonVariants({ className: "min-h-11" })}
            >
              {t("common.goToSignIn")}
            </a>
          )}
        </div>
      ) : (
        <>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            {t("security.intro")}
          </p>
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
        </>
      )}
    </ProfileShell>
  );
}
