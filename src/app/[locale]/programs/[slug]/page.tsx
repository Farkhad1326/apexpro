import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PrivateBoundary } from "@/components/private-boundary";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { signInHref } from "@/features/auth/domain/contracts";
import { publicProgram } from "@/features/programs/server/service";
import { ProgramShell } from "@/features/programs/ui/shell";
import { PlanDetail } from "@/features/programs/ui/plan-detail";
import { ProgramActions } from "@/features/programs/ui/editor";
import { safeCurrentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const result = await publicProgram(database(), slug);
  if (!result.ok) {
    if (result.error.code === "NOT_FOUND") notFound();
    const t = await getTranslations({ locale, namespace: "Programs" });
    return {
      title: t("library"),
      robots: { index: false, follow: false },
    };
  }
  const record = result.data;
  const text = record.plan.translations[locale];
  return {
    title: text.name,
    description: text.description,
    alternates: {
      canonical: `/${locale}/programs/${slug}`,
      languages: {
        az: `/az/programs/${slug}`,
        en: `/en/programs/${slug}`,
      },
    },
  };
}

export default async function Page({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Programs");
  const result = await publicProgram(database(), slug);
  if (!result.ok) {
    if (result.error.code === "NOT_FOUND") notFound();
    return (
      <ProgramShell path={`/programs/${encodeURIComponent(slug)}`}>
        <Link
          href="/programs"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t("library")}</span>
        </Link>
        <Alert variant="destructive" role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </Alert>
      </ProgramShell>
    );
  }
  const record = result.data;
  const messages = await getMessages();
  const text = record.plan.translations[locale];
  const actorResult = await safeCurrentActor(await headers());
  const actor = actorResult.ok ? actorResult.actor : null;
  const context = renderContext(actor);

  return (
    <ProgramShell path={`/programs/${slug}`}>
      <Link
        href="/programs"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>{t("library")}</span>
      </Link>

      <header className="mt-4 space-y-4 border-b border-border pb-8">
        <div className="flex flex-wrap items-center gap-2">
          {record.plan.objective && (
            <Badge variant="brand">
              {t(`objectives.${record.plan.objective}`)}
            </Badge>
          )}
          <Badge variant="mono-meta" className="tabular-nums">
            {t("dayCount", { count: record.plan.days.length })}
          </Badge>
          <Badge variant="mono-meta" className="tabular-nums">
            {t("version", { version: record.version })}
          </Badge>
        </div>

        <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
          {text.name}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {t("libraryHelp")}
        </p>
      </header>

      <Card className="mt-8">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-base">{t("editorialOverview")}</CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <dl className="grid gap-5 md:grid-cols-2">
            {(["audience", "limitations", "reviewNotes"] as const).map((k) => (
              <div
                key={k}
                className="space-y-1.5 rounded-lg border border-border bg-surface-raised p-4"
              >
                <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                  {t(k)}
                </dt>
                <dd className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                  {text[k]}
                </dd>
              </div>
            ))}
            <div className="space-y-1.5 rounded-lg border border-border bg-surface-raised p-4">
              <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("provenance")}
              </dt>
              <dd className="text-sm leading-relaxed text-foreground">
                {record.plan.provenance}
              </dd>
            </div>
            <div className="space-y-1.5 rounded-lg border border-border bg-surface-raised p-4 md:col-span-2">
              <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("publishedReview")}
              </dt>
              <dd className="font-mono text-sm text-foreground tabular-nums">
                {record.publishedAt} ·{" "}
                {t("version", { version: record.version })}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <PlanDetail plan={record.plan} locale={locale} editorial />

      {!actorResult.ok ? (
        <Alert variant="destructive" role="alert" className="mt-8">
          {t("errors.DEPENDENCY_UNAVAILABLE")}
        </Alert>
      ) : actor ? (
        <PrivateBoundary context={context}>
          <NextIntlClientProvider messages={{ Programs: messages.Programs }}>
            <ProgramActions
              locale={locale}
              context={context}
              target={{ id: record.id, version: record.version }}
              adopt
            />
          </NextIntlClientProvider>
        </PrivateBoundary>
      ) : (
        <Card className="mt-8 border-border-strong">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-6">
            <p className="text-sm leading-relaxed text-foreground">
              {t("signInAdopt")}
            </p>
            <a
              href={signInHref(
                locale,
                `/${locale}/programs/${encodeURIComponent(slug)}`,
              )}
              data-full-document-link="true"
              className={buttonVariants({ variant: "primary" })}
            >
              <span>{t("signInAction")}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </CardContent>
        </Card>
      )}
    </ProgramShell>
  );
}
