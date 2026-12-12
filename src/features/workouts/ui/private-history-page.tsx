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
import { currentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";
import { PrivateLink } from "@/components/private-link";
import { readWorkoutHistory } from "@/features/workouts/server/service";
import { WorkoutShell } from "@/features/workouts/ui/shell";
import { WorkoutHistory } from "@/features/workouts/ui/workout-history";

export async function PrivateHistoryPage({ locale }: { locale: string }) {
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Workouts");
  const messages = await getMessages();
  const actor = await currentActor(await headers());
  const context = renderContext(actor);
  const path = "/my-workouts";

  if (!actor) {
    return (
      <WorkoutShell context={context} path={path}>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("history.title")}</h1>
        <p role="alert" className="mt-6">
          {t("detail.unauthenticated")}
        </p>
        <PrivateLink
          href="/my-programs"
          className="mt-4 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("detail.backToPrograms")}
        </PrivateLink>
      </WorkoutShell>
    );
  }

  const result = await readWorkoutHistory(database(), actor, { context });
  if (!result.ok) {
    const alertText =
      result.error.code === "UNAUTHENTICATED"
        ? t("detail.unauthenticated")
        : t("errors.dependency");
    return (
      <WorkoutShell context={context} path={path}>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("history.title")}</h1>
        <p role="alert" className="mt-6">
          {alertText}
        </p>
        <PrivateLink
          href="/my-programs"
          className="mt-4 inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("detail.backToPrograms")}
        </PrivateLink>
      </WorkoutShell>
    );
  }

  return (
    <WorkoutShell context={context} path={path}>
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
