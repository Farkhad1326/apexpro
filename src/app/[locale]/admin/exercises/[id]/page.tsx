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
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import {
  adminExercise,
  adminExercises,
} from "@/features/exercises/server/service";
import { emptyExercise } from "@/features/exercises/domain/catalog";
import { taxonomy } from "@/features/exercises/server/repository";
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
  const actor = await currentActor(await headers());
  const access = await adminExercises(database(), actor, 1);

  if (!access.ok) {
    return (
      <CatalogShell>
        <Alert variant="destructive">{t(`errors.${access.error.code}`)}</Alert>
      </CatalogShell>
    );
  }

  const result =
    id === "new" ? null : await adminExercise(database(), actor, id);
  if (result && !result.ok) {
    if (result.error.code === "NOT_FOUND") notFound();
    return (
      <CatalogShell>
        <Alert variant="destructive">{t(`errors.${result.error.code}`)}</Alert>
      </CatalogShell>
    );
  }

  const row = result?.ok ? result.data : null;
  const [options, messages, query] = await Promise.all([
    taxonomy(database(), locale),
    getMessages(),
    searchParams,
  ]);

  return (
    <CatalogShell
      context={renderContext(actor)}
      path={`/admin/exercises/${id}`}
    >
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
