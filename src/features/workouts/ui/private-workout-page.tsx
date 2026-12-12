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
import { currentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";
import { PrivateLink } from "@/components/private-link";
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
  const messages = await getMessages();
  const actor = await currentActor(await headers());
  const context = renderContext(actor);
  const path = `/my-workouts/${encodeURIComponent(id)}`;

  if (!actor) {
    return (
      <WorkoutShell context={context} path={path}>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("editor.title")}</h1>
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

  const parsedId = z.uuid().toLowerCase().safeParse(id);
  const result = parsedId.success
    ? await readWorkoutView(database(), actor, {
        context,
        sessionId: parsedId.data,
      })
    : ({ ok: false, error: { code: "NOT_FOUND" } } as const);

  if (!result.ok) {
    const alertText =
      result.error.code === "UNAUTHENTICATED"
        ? t("detail.unauthenticated")
        : result.error.code === "NOT_FOUND"
          ? t("detail.unavailable")
          : t("errors.dependency");
    return (
      <WorkoutShell context={context} path={path}>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("editor.title")}</h1>
        <p role="alert" className="mt-6">
          {alertText}
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          <PrivateLink
            href="/my-workouts"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {t("detail.backToHistory")}
          </PrivateLink>
          <PrivateLink
            href="/my-programs"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {t("detail.backToPrograms")}
          </PrivateLink>
        </div>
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
        {result.data.state === "IN_PROGRESS" ? (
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
