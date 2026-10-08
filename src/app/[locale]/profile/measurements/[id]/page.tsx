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
import { getObservation } from "@/features/profile/server/service";
import { MeasurementForm } from "@/features/profile/ui/forms";
import { ProfileShell } from "@/features/profile/ui/shell";
import { renderContext } from "@/server/auth/render-context";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function MeasurementPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Profile");
  const messages = await getMessages();
  const actor = await currentActor(await headers());
  const result =
    id === "new" ? null : await getObservation(database(), actor, id);
  return (
    <ProfileShell
      context={renderContext(actor)}
      path={`/profile/measurements/${id}`}
    >
      <h1 className="text-3xl font-bold">{t(id === "new" ? "add" : "edit")}</h1>
      {!actor ? (
        <p role="alert" className="mt-6">
          {t("errors.UNAUTHENTICATED")}
        </p>
      ) : result && !result.ok ? (
        <p role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </p>
      ) : (
        <NextIntlClientProvider messages={{ Profile: messages.Profile }}>
          <MeasurementForm
            context={renderContext(actor)}
            locale={locale}
            {...(result?.ok ? { record: result.data } : {})}
          />
        </NextIntlClientProvider>
      )}
    </ProfileShell>
  );
}
