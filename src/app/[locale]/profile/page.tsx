import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { PrivateLink as Link } from "@/components/private-link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { failure } from "@/lib/result";
import { renderContext } from "@/server/auth/render-context";
import { safeCurrentActor } from "@/server/auth/runtime";
import { signInHref } from "@/features/auth/domain/contracts";
import { getProfile } from "@/features/profile/server/service";
import { ProfileForm } from "@/features/profile/ui/forms";
import { ProfileShell } from "@/features/profile/ui/shell";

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
  const tAuth = await getTranslations("Auth");
  const messages = await getMessages();
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const result = actorResult.ok
    ? await getProfile(database(), actor, locale)
    : failure("DEPENDENCY_UNAVAILABLE");
  const query = await searchParams;

  return (
    <ProfileShell context={context}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
            {t("title")}
          </h1>
          {result.ok && (
            <Badge variant={result.data.profile ? "success" : "neutral"}>
              {result.data.profile ? t("savedState") : t("incomplete")}
            </Badge>
          )}
        </div>
        {result.ok && (
          <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
            {t("intro")}
          </p>
        )}
      </div>

      {!result.ok ? (
        <div className="mt-6 space-y-4">
          <Alert variant="destructive" role="alert">
            {t(`errors.${result.error.code}`)}
          </Alert>
          {result.error.code === "UNAUTHENTICATED" && (
            <a
              href={signInHref(locale, `/${locale}/profile`)}
              data-full-document-link="true"
              className={buttonVariants({ variant: "primary" })}
            >
              {tAuth("common.goToSignIn")}
            </a>
          )}
        </div>
      ) : (
        <>
          {query.saved === "1" && (
            <Alert variant="success" role="status" className="mt-5">
              {t("saved")}
            </Alert>
          )}

          <div className="mt-5">
            <Link
              href="/profile/measurements"
              className={buttonVariants({ variant: "secondary" })}
            >
              {t("skip")}
            </Link>
          </div>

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
