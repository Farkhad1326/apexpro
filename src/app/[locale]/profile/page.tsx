import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import { getProfile } from "@/features/profile/server/service";
import { ProfileForm } from "@/features/profile/ui/forms";
import { ProfileShell } from "@/features/profile/ui/shell";
import { renderContext } from "@/server/auth/render-context";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Profile");
  const messages = await getMessages();
  const actor = await currentActor(await headers());
  const context = renderContext(actor);
  const result = await getProfile(database(), actor, locale);
  const query = await searchParams;
  return (
    <ProfileShell context={context}>
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      {!result.ok ? (
        <p role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </p>
      ) : (
        <>
          <p className="mt-4 max-w-3xl text-muted-foreground">{t("intro")}</p>
          <p className="mt-4">
            {result.data.profile ? t("savedState") : t("incomplete")}
          </p>
          {query.saved === "1" && (
            <p role="status" className="mt-4">
              {t("saved")}
            </p>
          )}
          <Link
            href="/profile/measurements"
            className="mt-5 inline-block underline"
          >
            {t("skip")}
          </Link>
          <NextIntlClientProvider messages={{ Profile: messages.Profile }}>
            <ProfileForm
              context={context}
              key={result.data.profile?.version ?? 0}
              locale={locale}
              profile={result.data.profile}
              equipment={result.data.equipment}
            />
          </NextIntlClientProvider>
        </>
      )}
    </ProfileShell>
  );
}
