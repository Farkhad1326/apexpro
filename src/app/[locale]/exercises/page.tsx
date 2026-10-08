import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import {
  pageSize,
  searchSchema,
  trackingModes,
} from "@/features/exercises/domain/catalog";
import { publicExercises } from "@/features/exercises/server/service";
import { taxonomy } from "@/features/exercises/server/repository";
import { SearchForm } from "@/features/exercises/ui/search-form";
import { CatalogShell, controlClass } from "@/features/exercises/ui/shell";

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
export default async function ExerciseLibrary({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Catalog");
  const parsed = searchSchema.safeParse(await searchParams);
  if (!parsed.success)
    return (
      <CatalogShell>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p role="alert" className="my-6">
          {t("invalidSearch")}
        </p>
        <Link href="/exercises" className={buttonVariants()}>
          {t("reset")}
        </Link>
      </CatalogShell>
    );
  const search = parsed.data;
  const [result, options] = await Promise.all([
    publicExercises(database(), locale, search),
    taxonomy(database(), locale),
  ]);
  if (!result.ok) throw new Error("Catalog unavailable");
  const { items, total } = result.data;
  const emptyCatalog =
    total === 0 &&
    !search.q &&
    !search.muscle &&
    !search.equipment &&
    !search.tracking;
  const pageHref = (page: number) =>
    `/exercises?${new URLSearchParams({ q: search.q, muscle: search.muscle, equipment: search.equipment, tracking: search.tracking, page: String(page) })}`;
  return (
    <CatalogShell>
      <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        {t("eyebrow")}
      </p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
        {t("intro")}
      </p>
      <SearchForm loadingLabel={t("loading")}>
        <label className="space-y-2 font-medium">
          <span>{t("search")}</span>
          <input
            name="q"
            type="search"
            maxLength={100}
            defaultValue={search.q}
            placeholder={t("searchHint")}
            className={controlClass}
          />
        </label>
        <label className="space-y-2 font-medium">
          <span>{t("muscle")}</span>
          <select
            name="muscle"
            defaultValue={search.muscle}
            className={controlClass}
          >
            <option value="">{t("all")}</option>
            {options.muscles.map((m) => (
              <option key={m.code} value={m.code}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2 font-medium">
          <span>{t("equipment")}</span>
          <select
            name="equipment"
            defaultValue={search.equipment}
            className={controlClass}
          >
            <option value="">{t("all")}</option>
            {options.equipment.map((e) => (
              <option key={e.code} value={e.code}>
                {e.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-2 font-medium">
          <span>{t("tracking")}</span>
          <select
            name="tracking"
            defaultValue={search.tracking}
            className={controlClass}
          >
            <option value="">{t("all")}</option>
            {trackingModes.map((mode) => (
              <option key={mode} value={mode}>
                {t(`trackingModes.${mode}`)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-5 sm:col-span-2 lg:col-span-4">
          <button className={buttonVariants()}>{t("apply")}</button>
          <Link href="/exercises" className="underline underline-offset-4">
            {t("reset")}
          </Link>
          <p className="ml-auto text-sm text-muted-foreground">
            {t("resultCount", { count: total })}
          </p>
        </div>
      </SearchForm>
      {items.length ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col rounded-lg border bg-surface-raised p-6"
            >
              <p className="mb-5 text-sm font-medium text-muted-foreground">
                {t(`movements.${item.movement}`)} ·{" "}
                {t(`trackingModes.${item.tracking}`)}
              </p>
              <h2 className="text-xl font-bold">
                <Link
                  href={`/exercises/${item.slug}`}
                  className="underline-offset-4 hover:underline"
                >
                  {item.name}
                </Link>
              </h2>
              <p className="mt-3 line-clamp-3 leading-7 text-muted-foreground">
                {item.description}
              </p>
              <Link
                href={`/exercises/${item.slug}`}
                className="mt-auto pt-6 font-semibold underline underline-offset-4"
              >
                {t("view")}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="rounded-lg border px-6 py-14 text-center">
          <h2 className="text-xl font-bold">
            {t(emptyCatalog ? "emptyCatalog" : "empty")}
          </h2>
          <p className="mt-3 text-muted-foreground">
            {t(emptyCatalog ? "emptyCatalogHint" : "emptyHint")}
          </p>
        </section>
      )}
      <nav
        aria-label={t("pagination")}
        className="mt-9 flex flex-wrap items-center justify-between gap-4"
      >
        <span>
          {t("page", {
            page: search.page,
            pages: Math.max(1, Math.ceil(total / pageSize)),
          })}
        </span>
        <div className="flex gap-4">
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
