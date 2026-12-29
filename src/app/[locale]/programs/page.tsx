import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Layers, RotateCcw } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { publicPrograms } from "@/features/programs/server/service";
import { objectives, searchSchema } from "@/features/programs/domain/contracts";
import { ProgramShell } from "@/features/programs/ui/shell";
import { SearchForm } from "@/features/exercises/ui/search-form";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; objective?: string; page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Programs" });
  return {
    title: t("library"),
    description: t("libraryHelp"),
    alternates: {
      canonical: `/${locale}/programs`,
      languages: { az: "/az/programs", en: "/en/programs" },
    },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Programs");
  const raw = await searchParams;
  const query = searchSchema.safeParse(raw);
  const result = await publicPrograms(database(), locale, raw);
  const hasFilters = Boolean(raw.q || raw.objective);

  const href = (page: number) =>
    `/programs?${new URLSearchParams({
      q: query.success ? query.data.q : "",
      objective: query.success ? query.data.objective : "",
      page: String(page),
    })}`;

  return (
    <ProgramShell>
      <div className="space-y-3">
        <p className="inline-flex items-center gap-2 font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-primary"
          />
          <span>{t("libraryEyebrow")}</span>
        </p>
        <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
          {t("library")}
        </h1>
        <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          {t("libraryHelp")}
        </p>
      </div>

      <SearchForm
        loadingLabel={t("loading")}
        className="sm:grid-cols-2 lg:grid-cols-12"
      >
        <label className="space-y-2 text-sm font-medium text-foreground lg:col-span-5">
          <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            {t("search")}
          </span>
          <Input name="q" defaultValue={raw.q} maxLength={100} />
        </label>

        <label className="space-y-2 text-sm font-medium text-foreground lg:col-span-4">
          <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            {t("objective")}
          </span>
          <Select name="objective" defaultValue={raw.objective ?? ""}>
            <option value="">{t("all")}</option>
            {objectives.map((o) => (
              <option key={o} value={o}>
                {t(`objectives.${o}`)}
              </option>
            ))}
          </Select>
        </label>

        <div className="flex flex-wrap items-end gap-2.5 lg:col-span-3">
          <Button
            type="submit"
            variant="primary"
            className="flex-1 sm:flex-none"
          >
            {t("search")}
          </Button>
          {hasFilters && (
            <Link
              href="/programs"
              className={buttonVariants({ variant: "outline" })}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>{t("resetFilters")}</span>
            </Link>
          )}
        </div>
      </SearchForm>

      {!result.ok ? (
        <Alert variant="destructive" role="alert">
          {t(`errors.${result.error.code}`)}
        </Alert>
      ) : (
        <>
          {result.data.items.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.items.map((p) => (
                <li key={p.id} className="flex">
                  <Card className="group flex w-full flex-col transition-colors duration-(--motion-fast) hover:border-border-strong">
                    <CardHeader className="gap-3 pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {p.objective ? (
                          <Badge variant="brand">
                            {t(`objectives.${p.objective}`)}
                          </Badge>
                        ) : (
                          <Badge variant="mono-meta">{t("unspecified")}</Badge>
                        )}
                        <Badge variant="mono-meta" className="tabular-nums">
                          {t("dayCount", { count: p.dayCount })}
                        </Badge>
                      </div>

                      <h2 className="font-display text-lg leading-snug font-semibold tracking-[-0.015em] text-foreground">
                        <Link
                          href={`/programs/${p.slug}`}
                          className="transition-colors duration-(--motion-fast) hover:text-primary"
                        >
                          {p.name}
                        </Link>
                      </h2>
                    </CardHeader>

                    <CardFooter className="mt-auto border-t border-border pt-3.5 pb-4">
                      <Link
                        href={`/programs/${p.slug}`}
                        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
                      >
                        <span>{t("viewProgram")}</span>
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </CardFooter>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<Layers className="size-5" />}
              description={t("libraryEmpty")}
            />
          )}

          {query.success && (query.data.page > 1 || result.data.hasNext) && (
            <>
              <Separator className="mt-10" />
              <nav
                className="mt-6 flex items-center gap-3"
                aria-label={t("pagination")}
              >
                {query.data.page > 1 && (
                  <Link
                    href={href(query.data.page - 1)}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    {t("previous")}
                  </Link>
                )}
                {result.data.hasNext && (
                  <Link
                    href={href(query.data.page + 1)}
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
