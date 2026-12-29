import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { safeCurrentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";
import { PrivateLink } from "@/components/private-link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { signInHref } from "@/features/auth/domain/contracts";
import { readWorkoutHistory } from "@/features/workouts/server/service";
import { WorkoutShell } from "@/features/workouts/ui/shell";
import { WorkoutHistory } from "@/features/workouts/ui/workout-history";

export async function PrivateHistoryPage({ locale }: { locale: string }) {
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Workouts");
  const tAuth = await getTranslations("Auth");
  const messages = await getMessages();
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const path = "/my-workouts";

  if (!actorResult.ok) {
    return (
      <WorkoutShell context={context} path={path} chrome="full">
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <h1 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
              {t("history.title")}
            </h1>
          </CardHeader>
          <CardContent className="space-y-5">
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t("errors.dependency")}</AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </WorkoutShell>
    );
  }

  if (!actor) {
    return (
      <WorkoutShell context={context} path={path} chrome="full">
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <h1 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
              {t("history.title")}
            </h1>
          </CardHeader>
          <CardContent className="space-y-5">
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t("detail.unauthenticated")}</AlertDescription>
            </Alert>
            <a
              href={signInHref(locale, `/${locale}${path}`)}
              data-full-document-link="true"
              className={buttonVariants({
                variant: "primary",
                className: "min-h-11",
              })}
            >
              {tAuth("common.goToSignIn")}
            </a>
          </CardContent>
        </Card>
      </WorkoutShell>
    );
  }

  const result = await readWorkoutHistory(database(), actor, { context });
  if (!result.ok) {
    const isUnauthenticated = result.error.code === "UNAUTHENTICATED";
    const alertText = isUnauthenticated
      ? t("detail.unauthenticated")
      : t("errors.dependency");
    return (
      <WorkoutShell context={context} path={path} chrome="full">
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <h1 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
              {t("history.title")}
            </h1>
          </CardHeader>
          <CardContent className="space-y-5">
            <Alert variant="destructive" role="alert">
              <AlertDescription>{alertText}</AlertDescription>
            </Alert>
            {isUnauthenticated ? (
              <a
                href={signInHref(locale, `/${locale}${path}`)}
                data-full-document-link="true"
                className={buttonVariants({
                  variant: "primary",
                  className: "min-h-11",
                })}
              >
                {tAuth("common.goToSignIn")}
              </a>
            ) : (
              <PrivateLink
                href="/my-programs"
                className={buttonVariants({
                  variant: "outline",
                  className: "min-h-11",
                })}
              >
                {t("detail.backToPrograms")}
              </PrivateLink>
            )}
          </CardContent>
        </Card>
      </WorkoutShell>
    );
  }

  return (
    <WorkoutShell context={context} path={path} chrome="full">
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Baku"
        messages={{ Workouts: messages.Workouts }}
      >
        <WorkoutHistory
          key={context}
          locale={locale}
          context={context}
          initialPage={result.data}
        />
      </NextIntlClientProvider>
    </WorkoutShell>
  );
}
