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
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { renderContext } from "@/server/auth/render-context";
import { currentActor } from "@/server/auth/runtime";
import { getObservation } from "@/features/profile/server/service";
import { MeasurementForm } from "@/features/profile/ui/forms";
import { ProfileShell } from "@/features/profile/ui/shell";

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
      <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
        {t(id === "new" ? "add" : "edit")}
      </h1>
      {!actor ? (
        <Alert variant="destructive" role="alert" className="mt-6">
          {t("errors.UNAUTHENTICATED")}
        </Alert>
      ) : result && !result.ok ? (
        <Alert variant="destructive" role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </Alert>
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
