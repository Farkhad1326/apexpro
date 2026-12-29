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
  const tAuth = await getTranslations("Auth");
  const messages = await getMessages();
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const path = `/profile/measurements/${encodeURIComponent(id)}`;
  const result = !actorResult.ok
    ? failure("DEPENDENCY_UNAVAILABLE")
    : !actor
      ? failure("UNAUTHENTICATED")
      : id === "new"
        ? null
        : await getObservation(database(), actor, id);

  return (
    <ProfileShell context={context} path={path}>
      <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
        {t(id === "new" ? "add" : "edit")}
      </h1>
      {result && !result.ok ? (
        <div className="mt-6 space-y-4">
          <Alert variant="destructive" role="alert">
            {t(`errors.${result.error.code}`)}
          </Alert>
          {result.error.code === "UNAUTHENTICATED" && (
            <a
              href={signInHref(locale, `/${locale}${path}`)}
              data-full-document-link="true"
              className={buttonVariants({ variant: "primary" })}
            >
              {tAuth("common.goToSignIn")}
            </a>
          )}
        </div>
      ) : (
        <NextIntlClientProvider messages={{ Profile: messages.Profile }}>
          <MeasurementForm
            context={context}
            locale={locale}
            {...(result?.ok ? { record: result.data } : {})}
          />
        </NextIntlClientProvider>
      )}
    </ProfileShell>
  );
}
