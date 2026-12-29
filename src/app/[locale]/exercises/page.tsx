import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Dumbbell, RotateCcw, X } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import {
  pageSize,
  searchSchema,
  trackingModes,
  type CatalogSearch,
} from "@/features/exercises/domain/catalog";
import {
  publicExercises,
  publicTaxonomy,
} from "@/features/exercises/server/service";
import { SearchForm } from "@/features/exercises/ui/search-form";
import { CatalogShell } from "@/features/exercises/ui/shell";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Catalog" });
  return {
    title: t("title"),
    description: t("intro"),
    alternates: {
      canonical: `/${locale}/exercises`,
      languages: { az: "/az/exercises", en: "/en/exercises" },
    },
  };
}

function buildExercisesHref(overrides: Partial<CatalogSearch>): string {
  const params = new URLSearchParams();
  if (overrides.q) params.set("q", overrides.q);
  if (overrides.muscle) params.set("muscle", overrides.muscle);
  if (overrides.equipment) params.set("equipment", overrides.equipment);
  if (overrides.tracking) params.set("tracking", overrides.tracking);
  if (overrides.page && overrides.page > 1) {
    params.set("page", String(overrides.page));
  }
  const qs = params.toString();
  return qs ? `/exercises?${qs}` : "/exercises";
}

export default async function ExerciseLibrary({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Catalog");
  const parsed = searchSchema.safeParse(await searchParams);

  if (!parsed.success) {
    return (
      <CatalogShell>
        <div className="space-y-6">
          <div className="space-y-2">
            <p className="font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
              {t("eyebrow")}
            </p>
            <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
              {t("title")}
            </h1>
          </div>
          <Alert variant="destructive">{t("invalidSearch")}</Alert>
          <div>
            <Link href="/exercises" className={buttonVariants()}>
              {t("reset")}
            </Link>
          </div>
        </div>
      </CatalogShell>
    );
  }

  const search = parsed.data;
  const [result, taxonomyResult] = await Promise.all([
    publicExercises(database(), locale, search),
    publicTaxonomy(database(), locale),
  ]);
  if (!result.ok || !taxonomyResult.ok) {
    const errorCode = !result.ok
      ? result.error.code
      : !taxonomyResult.ok
        ? taxonomyResult.error.code
        : "DEPENDENCY_UNAVAILABLE";
    return (
      <CatalogShell>
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary"
              />
              <span>{t("eyebrow")}</span>
            </p>
            <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
              {t("title")}
            </h1>
            <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
              {t("intro")}
            </p>
          </div>
          <Alert variant="destructive" role="alert">
            {t(`errors.${errorCode}`)}
          </Alert>
        </div>
      </CatalogShell>
    );
  }
  const options = taxonomyResult.data;
  const { items, total } = result.data;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const emptyCatalog =
    total === 0 &&
    !search.q &&
    !search.muscle &&
    !search.equipment &&
    !search.tracking;

  const activeFilters: { key: string; label: string; href: string }[] = [];
  if (search.q) {
    activeFilters.push({
      key: "q",
      label: `${t("search")}: ${search.q}`,
      href: buildExercisesHref({ ...search, q: "", page: 1 }),
    });
  }
  if (search.muscle) {
    const muscleLabel =
      options.muscles.find((m) => m.code === search.muscle)?.label ??
      search.muscle;
    activeFilters.push({
      key: "muscle",
      label: `${t("muscle")}: ${muscleLabel}`,
      href: buildExercisesHref({ ...search, muscle: "", page: 1 }),
    });
  }
  if (search.equipment) {
    const equipmentLabel =
      options.equipment.find((e) => e.code === search.equipment)?.label ??
      search.equipment;
    activeFilters.push({
      key: "equipment",
      label: `${t("equipment")}: ${equipmentLabel}`,
      href: buildExercisesHref({ ...search, equipment: "", page: 1 }),
    });
  }
  if (search.tracking) {
    activeFilters.push({
      key: "tracking",
      label: `${t("tracking")}: ${t(`trackingModes.${search.tracking}`)}`,
      href: buildExercisesHref({ ...search, tracking: "", page: 1 }),
    });
  }

  const pageHref = (page: number) =>
    `/exercises?${new URLSearchParams({
      q: search.q,
      muscle: search.muscle,
      equipment: search.equipment,
      tracking: search.tracking,
      page: String(page),
    })}`;

  return (
    <CatalogShell>
      <div className="space-y-3">
        <p className="inline-flex items-center gap-2 font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-primary"
          />
          <span>{t("eyebrow")}</span>
        </p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
            {t("title")}
          </h1>
          <Badge variant="mono-meta" className="tabular-nums">
            {t("resultCount", { count: total })}
          </Badge>
        </div>
        <p className="max-w-2xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          {t("intro")}
        </p>
      </div>

      {/* Note: Exactly one <button> on /exercises preserves strict Playwright E2E button selector */}
      <SearchForm loadingLabel={t("loading")}>
        <label className="space-y-2 text-sm font-medium text-foreground">
          <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            {t("search")}
          </span>
          <Input
            name="q"
            type="search"
            maxLength={100}
            defaultValue={search.q}
            placeholder={t("searchHint")}
          />
        </label>

        <label className="space-y-2 text-sm font-medium text-foreground">
          <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            {t("muscle")}
          </span>
          <Select name="muscle" defaultValue={search.muscle}>
            <option value="">{t("all")}</option>
            {options.muscles.map((m) => (
              <option key={m.code} value={m.code}>
                {m.label}
              </option>
            ))}
          </Select>
        </label>

        <label className="space-y-2 text-sm font-medium text-foreground">
          <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            {t("equipment")}
          </span>
          <Select name="equipment" defaultValue={search.equipment}>
            <option value="">{t("all")}</option>
            {options.equipment.map((e) => (
              <option key={e.code} value={e.code}>
                {e.label}
              </option>
            ))}
          </Select>
        </label>

        <label className="space-y-2 text-sm font-medium text-foreground">
          <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            {t("tracking")}
          </span>
          <Select name="tracking" defaultValue={search.tracking}>
            <option value="">{t("all")}</option>
            {trackingModes.map((mode) => (
              <option key={mode} value={mode}>
                {t(`trackingModes.${mode}`)}
              </option>
            ))}
          </Select>
        </label>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4 sm:col-span-2 lg:col-span-4">
          <Button type="submit" variant="primary">
            {t("apply")}
          </Button>
          <Link
            href="/exercises"
            className={buttonVariants({ variant: "outline" })}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>{t("reset")}</span>
          </Link>

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map((filter) => (
                <Link
                  key={filter.key}
                  href={filter.href}
                  aria-label={t("removeFilter", { filter: filter.label })}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 font-mono text-xs text-primary transition-colors duration-(--motion-fast) hover:bg-primary/20"
                >
                  <span>{filter.label}</span>
                  <X className="size-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}

          <p className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
            {t("resultCount", { count: total })}
          </p>
        </div>
      </SearchForm>

      {items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="flex">
              <Card className="group flex w-full flex-col transition-colors duration-(--motion-fast) hover:border-border-strong">
                <CardHeader className="gap-3 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[0.6875rem] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                      {t(`movements.${item.movement}`)}
                    </span>
                    <Badge variant="mono-meta">
                      {t(`mechanicTypes.${item.mechanics}`)}
                    </Badge>
                  </div>

                  <h2 className="font-display text-lg leading-snug font-semibold tracking-[-0.015em] text-foreground">
                    <Link
                      href={`/exercises/${item.slug}`}
                      className="transition-colors duration-(--motion-fast) hover:text-primary"
                    >
                      {item.name}
                    </Link>
                  </h2>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-4 pb-4">
                  <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                    <Badge variant="neutral">
                      {t(`trackingModes.${item.tracking}`)}
                    </Badge>
                    <Badge variant="mono-meta">
                      {t(`resistances.${item.resistance}`)}
                    </Badge>
                  </div>
                </CardContent>

                <CardFooter className="border-t border-border pt-3.5 pb-4">
                  <Link
                    href={`/exercises/${item.slug}`}
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
                  >
                    <span>{t("view")}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<Dumbbell className="size-5" />}
          title={t(emptyCatalog ? "emptyCatalog" : "empty")}
          description={t(emptyCatalog ? "emptyCatalogHint" : "emptyHint")}
          action={
            !emptyCatalog ? (
              <Link
                href="/exercises"
                className={buttonVariants({ variant: "secondary" })}
              >
                {t("reset")}
              </Link>
            ) : undefined
          }
        />
      )}

      <Separator className="mt-10" />

      <nav
        aria-label={t("pagination")}
        className="mt-6 flex flex-wrap items-center justify-between gap-4"
      >
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {t("page", {
            page: search.page,
            pages: totalPages,
          })}
        </span>
        <div className="flex items-center gap-3">
          {search.page > 1 && (
            <Link
              href={pageHref(search.page - 1)}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("previous")}
            </Link>
          )}
          {search.page * pageSize < total && (
            <Link
              href={pageHref(search.page + 1)}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("next")}
            </Link>
          )}
        </div>
      </nav>
    </CatalogShell>
  );
}
