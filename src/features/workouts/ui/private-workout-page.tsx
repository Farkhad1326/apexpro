import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { z } from "zod";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { safeCurrentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";
import { PrivateLink } from "@/components/private-link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { signInHref } from "@/features/auth/domain/contracts";
import { readWorkoutView } from "@/features/workouts/server/service";
import { WorkoutShell } from "@/features/workouts/ui/shell";
import { WorkoutWorkspace } from "@/features/workouts/ui/workout-editor";
import { WorkoutTerminalView } from "@/features/workouts/ui/workout-terminal-view";

export async function PrivateWorkoutPage({
  locale,
  id,
}: {
  locale: string;
  id: string;
}) {
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Workouts");
  const tAuth = await getTranslations("Auth");
  const messages = await getMessages();
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const path = `/my-workouts/${encodeURIComponent(id)}`;

  if (!actorResult.ok) {
    return (
      <WorkoutShell context={context} path={path} chrome="full">
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <h1 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
              {t("editor.title")}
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
              {t("editor.title")}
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

  const parsedId = z.uuid().toLowerCase().safeParse(id);
  const result = parsedId.success
    ? await readWorkoutView(database(), actor, {
        context,
        sessionId: parsedId.data,
      })
    : ({ ok: false, error: { code: "NOT_FOUND" } } as const);

  if (!result.ok) {
    const isUnauthenticated = result.error.code === "UNAUTHENTICATED";
    const alertText = isUnauthenticated
      ? t("detail.unauthenticated")
      : result.error.code === "NOT_FOUND"
        ? t("detail.unavailable")
        : t("errors.dependency");
    return (
      <WorkoutShell context={context} path={path} chrome="full">
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <h1 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
              {t("editor.title")}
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
              <div className="flex flex-wrap gap-3">
                <PrivateLink
                  href="/my-workouts"
                  className={buttonVariants({
                    variant: "primary",
                    className: "min-h-11",
                  })}
                >
                  {t("detail.backToHistory")}
                </PrivateLink>
                <PrivateLink
                  href="/my-programs"
                  className={buttonVariants({
                    variant: "outline",
                    className: "min-h-11",
                  })}
                >
                  {t("detail.backToPrograms")}
                </PrivateLink>
              </div>
            )}
          </CardContent>
        </Card>
      </WorkoutShell>
    );
  }

  const isActiveSession = result.data.state === "IN_PROGRESS";

  return (
    <WorkoutShell
      context={context}
      path={path}
      chrome={isActiveSession ? "minimal" : "full"}
    >
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Baku"
        messages={{ Workouts: messages.Workouts }}
      >
        {isActiveSession ? (
          <WorkoutWorkspace
            key={`${context}:${result.data.id}`}
            locale={locale}
            context={context}
            initialWorkout={result.data}
          />
        ) : (
          <WorkoutTerminalView
            key={`${context}:${result.data.id}`}
            locale={locale}
            context={context}
            initialWorkout={result.data}
          />
        )}
      </NextIntlClientProvider>
    </WorkoutShell>
  );
}
