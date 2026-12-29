import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { database } from "@/db/client";
import { failure } from "@/lib/result";
import { safeCurrentActor } from "@/server/auth/runtime";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import { signInHref } from "@/features/auth/domain/contracts";
import {
  adminExercise,
  adminExercises,
  publicTaxonomy,
} from "@/features/exercises/server/service";
import { emptyExercise } from "@/features/exercises/domain/catalog";
import { submitExercise } from "@/features/exercises/server/actions";
import { ExerciseEditor } from "@/features/exercises/ui/editor";
import { CatalogShell } from "@/features/exercises/ui/shell";
import { renderContext } from "@/server/auth/render-context";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminEditor({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Catalog");
  const tAuth = await getTranslations("Auth");
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);
  const path = `/admin/exercises/${encodeURIComponent(id)}`;
  const access = actorResult.ok
    ? await adminExercises(database(), actor, 1)
    : failure("DEPENDENCY_UNAVAILABLE");

  if (!access.ok) {
    return (
      <CatalogShell context={context} path={path}>
        <div className="space-y-4">
          <Alert variant="destructive" role="alert">
            {t(`errors.${access.error.code}`)}
          </Alert>
          {access.error.code === "UNAUTHENTICATED" && (
            <a
              href={signInHref(locale, `/${locale}${path}`)}
              data-full-document-link="true"
              className={buttonVariants({ variant: "primary" })}
            >
              {tAuth("common.goToSignIn")}
            </a>
          )}
          {access.error.code === "FORBIDDEN" &&
            actor?.permissions.includes("exercises.read") && (
              <Link
                href="/profile/security"
                className={buttonVariants({ variant: "secondary" })}
              >
                {tAuth("security.title")}
              </Link>
            )}
        </div>
      </CatalogShell>
    );
  }

  const result =
    id === "new" ? null : await adminExercise(database(), actor, id);
  if (result && !result.ok) {
    if (result.error.code === "NOT_FOUND") notFound();
    return (
      <CatalogShell context={context} path={path}>
        <div className="space-y-4">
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
          {result.error.code === "FORBIDDEN" &&
            actor?.permissions.includes("exercises.read") && (
              <Link
                href="/profile/security"
                className={buttonVariants({ variant: "secondary" })}
              >
                {tAuth("security.title")}
              </Link>
            )}
        </div>
      </CatalogShell>
    );
  }

  const row = result?.ok ? result.data : null;
  const [optionsResult, messages, query] = await Promise.all([
    publicTaxonomy(database(), locale),
    getMessages(),
    searchParams,
  ]);
  if (!optionsResult.ok) {
    return (
      <CatalogShell context={context} path={path}>
        <Alert variant="destructive" role="alert">
          {t(`errors.${optionsResult.error.code}`)}
        </Alert>
      </CatalogShell>
    );
  }
  const options = optionsResult.data;

  return (
    <CatalogShell context={context} path={path}>
      <Link
        href="/admin/exercises"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>{t("adminBack")}</span>
      </Link>

      <h1 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
        {row ? t("edit") : t("create")}
      </h1>

      {query.saved === "1" && (
        <Alert variant="success" className="mt-5">
          {t("saved")}
        </Alert>
      )}

      <ExerciseEditor
        input={row?.input ?? emptyExercise()}
        version={row?.version ?? 0}
        status={row?.status ?? "draft"}
        existing={!!row}
        slugLocked={!!row?.firstPublishedAt}
        options={options}
        labels={messages.Catalog}
        action={submitExercise.bind(
          null,
          locale,
          renderContext(actor),
          row?.id ?? null,
          row?.version ?? 0,
        )}
      />
    </CatalogShell>
  );
}
