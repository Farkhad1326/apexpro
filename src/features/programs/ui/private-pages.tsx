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
import { currentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import { program, programs } from "@/features/programs/server/service";
import { ProgramEditor, ProgramActions } from "@/features/programs/ui/editor";
import { EditorialMfa } from "@/features/programs/ui/editorial-mfa";
import { ProgramShell } from "@/features/programs/ui/shell";
import { PlanDetail } from "@/features/programs/ui/plan-detail";
import { PersonalWorkoutWorkspace } from "@/features/programs/ui/personal-workout-workspace";
import { savedWorkoutProgram } from "@/features/workouts/domain/entry";
import { ProgramWorkoutEntry } from "@/features/workouts/ui/program-workout-entry";
import { workoutResume } from "@/features/workouts/server/service";

export async function PrivateProgramsPage({
  locale,
  editorial = false,
  page = 1,
}: {
  locale: string;
  editorial?: boolean;
  page?: number;
}) {
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Programs");
  const messages = await getMessages();
  const actor = await currentActor(await headers());
  const context = renderContext(actor);
  const result = await programs(database(), actor, editorial, page);
  const path = editorial ? "/admin/programs" : "/my-programs";
  return (
    <ProgramShell context={context} path={path}>
      <h1 className="text-3xl font-bold">
        {t(editorial ? "editorial" : "personal")}
      </h1>
      {!result.ok ? (
        <>
          <p role="alert" className="mt-6">
            {t(`errors.${result.error.code}`)}
          </p>
          {editorial &&
            result.error.code === "FORBIDDEN" &&
            actor?.permissions.includes("programs.write") && (
              <NextIntlClientProvider
                messages={{ Programs: messages.Programs }}
              >
                <EditorialMfa context={context} reload />
              </NextIntlClientProvider>
            )}
        </>
      ) : (
        <>
          <Link className="mt-6 inline-block underline" href={`${path}/new`}>
            {t("create")}
          </Link>
          {!result.data.items.length && (
            <p className="mt-6">{t("personalEmpty")}</p>
          )}
          <ul className="mt-6 divide-y">
            {result.data.items.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap justify-between gap-4 py-5"
              >
                <Link
                  className="font-semibold underline"
                  href={`${path}/${p.id}`}
                >
                  {p.title}
                </Link>
                <span>{t(`states.${p.status}`)}</span>
              </li>
            ))}
          </ul>
          <nav aria-label={t("pagination")} className="mt-8 flex gap-6">
            {page > 1 && (
              <Link href={`${path}?page=${page - 1}`}>{t("previous")}</Link>
            )}
            {result.data.hasNext && (
              <Link href={`${path}?page=${page + 1}`}>{t("next")}</Link>
            )}
          </nav>
        </>
      )}
    </ProgramShell>
  );
}
export async function PrivateProgramPage({
  locale,
  id,
  editorial = false,
  saved = false,
  completed,
}: {
  locale: string;
  id: string;
  editorial?: boolean;
  saved?: boolean;
  completed?: string | undefined;
}) {
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Programs");
  const messages = await getMessages();
  const actor = await currentActor(await headers());
  const context = renderContext(actor);
  const result =
    id === "new"
      ? await programs(database(), actor, editorial)
      : await program(database(), actor, id, editorial);
  const record = result.ok && "plan" in result.data ? result.data : null;
  const path = `${editorial ? "/admin/programs" : "/my-programs"}/${id}`;
  const resume =
    record && !editorial
      ? await workoutResume(database(), actor, { context })
      : null;
  return (
    <ProgramShell context={context} path={path}>
      <h1 className="text-3xl font-bold">
        {record?.plan.title ??
          t(id === "new" ? "create" : editorial ? "editorial" : "personal")}
      </h1>
      {!result.ok ? (
        <>
          <p role="alert" className="mt-6">
            {t(`errors.${result.error.code}`)}
          </p>
          {editorial &&
            result.error.code === "FORBIDDEN" &&
            actor?.permissions.includes("programs.write") && (
              <NextIntlClientProvider
                messages={{ Programs: messages.Programs }}
              >
                <EditorialMfa context={context} reload />
              </NextIntlClientProvider>
            )}
        </>
      ) : (
        <>
          {saved && (
            <p role="status" className="mt-4">
              {completed === "activate" && record?.status === "active"
                ? t("personalSuccess.activate")
                : completed === "archive" && record?.status === "archived"
                  ? t("personalSuccess.archive")
                  : completed === "duplicate" && record
                    ? t("savedProgramReady")
                    : t("saved")}
            </p>
          )}
          {record && (
            <p className="mt-4">
              {t(`states.${record.status}`)} ·{" "}
              {t("version", { version: record.version })}
            </p>
          )}
          {record?.sourceRevisionId && (
            <p className="mt-4 text-muted-foreground">
              {t("copiedProvenance", { revision: record.sourceRevisionId })}
            </p>
          )}
          <NextIntlClientProvider
            messages={{
              Programs: messages.Programs,
              Workouts: messages.Workouts,
            }}
          >
            {record && !editorial && resume && record.status !== "archived" ? (
              <PersonalWorkoutWorkspace
                key={`editor:${record.id}:${record.version - (record.status === "active" ? 1 : 0)}`}
                editor={{
                  locale,
                  context,
                  initial: record.plan,
                  target: { id: record.id, version: record.version },
                  editorial: false,
                  slug: record.slug ?? "",
                }}
                entry={{
                  locale,
                  context,
                  program: savedWorkoutProgram(
                    record.id,
                    record.version,
                    record.status,
                    record.plan,
                  ),
                  initialResume: resume,
                }}
              />
            ) : record?.status === "archived" ? (
              <>
                {!editorial && resume && (
                  <ProgramWorkoutEntry
                    locale={locale}
                    context={context}
                    program={savedWorkoutProgram(
                      record.id,
                      record.version,
                      record.status,
                      record.plan,
                    )}
                    initialResume={resume}
                    dirty={false}
                  />
                )}
                <PlanDetail plan={record.plan} locale={locale} />
              </>
            ) : (
              <ProgramEditor
                // Activation adds one lifecycle revision without changing the plan.
                // Keep local edits across that transition; saves and different copies reset them.
                key={`editor:${record?.id ?? "new"}:${record ? record.version - (!editorial && record.status === "active" ? 1 : 0) : 0}`}
                locale={locale}
                context={context}
                {...(record ? { initial: record.plan } : {})}
                target={
                  record ? { id: record.id, version: record.version } : null
                }
                editorial={editorial}
                slug={record?.slug ?? ""}
              />
            )}
            {record && (
              <ProgramActions
                key={`actions:${record.id}:${record.version}`}
                locale={locale}
                context={context}
                target={{ id: record.id, version: record.version }}
                editorial={editorial}
                archived={record.status === "archived"}
              />
            )}
          </NextIntlClientProvider>
        </>
      )}
    </ProgramShell>
  );
}
