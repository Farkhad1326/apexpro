import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FolderKanban, Plus } from "lucide-react";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Separator } from "@/components/ui/separator";
import { database } from "@/db/client";
import { failure } from "@/lib/result";
import { safeCurrentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import { signInHref } from "@/features/auth/domain/contracts";
import { program, programs } from "@/features/programs/server/service";
import { ProgramEditor, ProgramActions } from "@/features/programs/ui/editor";
import { EditorialMfa } from "@/features/programs/ui/editorial-mfa";
import { ProgramShell } from "@/features/programs/ui/shell";
import { PlanDetail } from "@/features/programs/ui/plan-detail";
import { PersonalWorkoutWorkspace } from "@/features/programs/ui/personal-workout-workspace";
import { savedWorkoutProgram } from "@/features/workouts/domain/entry";
import { ProgramWorkoutEntry } from "@/features/workouts/ui/program-workout-entry";
import { workoutResume } from "@/features/workouts/server/service";
import { cn } from "@/lib/utils";

function programStatusVariant(status: string) {
  if (status === "active") return "brand" as const;
  if (status === "published") return "success" as const;
  if (status === "archived") return "mono-meta" as const;
  return "neutral" as const;
}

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
  const tAuth = await getTranslations("Auth");
  const messages = await getMessages();
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const result = actorResult.ok
    ? await programs(database(), actor, editorial, page)
    : failure("DEPENDENCY_UNAVAILABLE");
  const path = editorial ? "/admin/programs" : "/my-programs";

  return (
    <ProgramShell context={context} path={path}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-primary"
            />
            <span>{t(editorial ? "editorialEyebrow" : "personalEyebrow")}</span>
          </p>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
            {t(editorial ? "editorial" : "personal")}
          </h1>
        </div>

        {result.ok && (
          <Link
            className={buttonVariants({ variant: "primary" })}
            href={`${path}/new`}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t("create")}</span>
          </Link>
        )}
      </div>

      {!result.ok ? (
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
          {editorial &&
            result.error.code === "FORBIDDEN" &&
            actor?.permissions.includes("programs.write") && (
              <>
                <NextIntlClientProvider
                  messages={{ Programs: messages.Programs }}
                >
                  <EditorialMfa context={context} reload />
                </NextIntlClientProvider>
                <Link
                  href="/profile/security"
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {tAuth("security.title")}
                </Link>
              </>
            )}
        </div>
      ) : (
        <>
          {result.data.items.length > 0 ? (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.items.map((p) => {
                const isActive = p.status === "active";
                return (
                  <li key={p.id} className="flex">
                    <Card
                      className={cn(
                        "flex w-full flex-col transition-colors duration-(--motion-fast)",
                        isActive
                          ? "border-primary/50"
                          : "hover:border-border-strong",
                      )}
                    >
                      <CardHeader className="gap-3 pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant={programStatusVariant(p.status)}>
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-primary"
                              />
                            )}
                            <span>{t(`states.${p.status}`)}</span>
                          </Badge>
                          <span className="font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                            {t("version", { version: p.version })}
                          </span>
                        </div>

                        <h2 className="font-display text-lg leading-snug font-semibold tracking-[-0.015em] text-foreground">
                          <Link
                            className="transition-colors duration-(--motion-fast) hover:text-primary"
                            href={`${path}/${p.id}`}
                          >
                            {p.title}
                          </Link>
                        </h2>
                      </CardHeader>

                      <CardFooter className="mt-auto border-t border-border pt-3.5 pb-4">
                        <Link
                          href={`${path}/${p.id}`}
                          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
                        >
                          <span>{t("openProgram")}</span>
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </CardFooter>
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              className="mt-6"
              icon={<FolderKanban className="size-5" />}
              description={t("personalEmpty")}
              action={
                <Link
                  href={`${path}/new`}
                  className={buttonVariants({ variant: "primary" })}
                >
                  {t("create")}
                </Link>
              }
            />
          )}

          {(page > 1 || result.data.hasNext) && (
            <>
              <Separator className="mt-10" />
              <nav
                aria-label={t("pagination")}
                className="mt-6 flex items-center gap-3"
              >
                {page > 1 && (
                  <Link
                    href={`${path}?page=${page - 1}`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    {t("previous")}
                  </Link>
                )}
                {result.data.hasNext && (
                  <Link
                    href={`${path}?page=${page + 1}`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    {t("next")}
                  </Link>
                )}
              </nav>
            </>
          )}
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
  const tAuth = await getTranslations("Auth");
  const messages = await getMessages();
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const result = actorResult.ok
    ? id === "new"
      ? await programs(database(), actor, editorial)
      : await program(database(), actor, id, editorial)
    : failure("DEPENDENCY_UNAVAILABLE");
  const record = result.ok && "plan" in result.data ? result.data : null;
  const basePath = editorial ? "/admin/programs" : "/my-programs";
  const path = `${basePath}/${encodeURIComponent(id)}`;
  const resume =
    actorResult.ok && record && !editorial
      ? await workoutResume(database(), actor, { context })
      : null;

  return (
    <ProgramShell context={context} path={path}>
      <Link
        href={basePath}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>{t(editorial ? "editorial" : "personal")}</span>
      </Link>

      <div className="mt-4 space-y-3 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          {record ? (
            <Badge
              variant={programStatusVariant(record.status)}
              className="tabular-nums"
            >
              {record.status === "active" && (
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-primary"
                />
              )}
              <span>
                {t(`states.${record.status}`)} ·{" "}
                {t("version", { version: record.version })}
              </span>
            </Badge>
          ) : (
            <Badge variant="mono-meta">
              {t(editorial ? "editorialEyebrow" : "personalEyebrow")}
            </Badge>
          )}
        </div>

        <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
          {record?.plan.title ??
            t(id === "new" ? "create" : editorial ? "editorial" : "personal")}
        </h1>

        {record?.sourceRevisionId && (
          <p className="font-mono text-xs text-muted-foreground">
            {t("copiedProvenance", { revision: record.sourceRevisionId })}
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
              href={signInHref(locale, `/${locale}${path}`)}
              data-full-document-link="true"
              className={buttonVariants({ variant: "primary" })}
            >
              {tAuth("common.goToSignIn")}
            </a>
          )}
          {editorial &&
            result.error.code === "FORBIDDEN" &&
            actor?.permissions.includes("programs.write") && (
              <>
                <NextIntlClientProvider
                  messages={{ Programs: messages.Programs }}
                >
                  <EditorialMfa context={context} reload />
                </NextIntlClientProvider>
                <Link
                  href="/profile/security"
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {tAuth("security.title")}
                </Link>
              </>
            )}
        </div>
      ) : (
        <>
          {saved && (
            <Alert variant="success" role="status" className="mt-6">
              {completed === "activate" && record?.status === "active"
                ? t("personalSuccess.activate")
                : completed === "archive" && record?.status === "archived"
                  ? t("personalSuccess.archive")
                  : completed === "duplicate" && record
                    ? t("savedProgramReady")
                    : t("saved")}
            </Alert>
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
                  <div className="mt-6 rounded-xl border border-border bg-surface px-6">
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
                  </div>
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
