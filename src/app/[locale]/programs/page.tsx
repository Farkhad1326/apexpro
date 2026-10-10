import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { database } from "@/db/client";
import { publicPrograms } from "@/features/programs/server/service";
import { objectives, searchSchema } from "@/features/programs/domain/contracts";
import { ProgramShell } from "@/features/programs/ui/shell";
import { SearchForm } from "@/features/exercises/ui/search-form";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; objective?: string; page?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Programs");
  const raw = await searchParams;
  const query = searchSchema.safeParse(raw);
  const result = await publicPrograms(database(), locale, raw);
  const href = (page: number) =>
    `/programs?${new URLSearchParams({ q: query.success ? query.data.q : "", objective: query.success ? query.data.objective : "", page: String(page) })}`;
  return (
    <ProgramShell>
      <h1 className="text-3xl font-bold">{t("library")}</h1>
      <p className="mt-4 max-w-3xl text-muted-foreground">{t("libraryHelp")}</p>
      <SearchForm loadingLabel={t("loading")}>
        <label>
          {t("search")}
          <input
            className="mt-2 min-h-11 w-full rounded-md border bg-background px-3"
            name="q"
            defaultValue={raw.q}
            maxLength={100}
          />
        </label>
        <label>
          {t("objective")}
          <select
            name="objective"
            className="mt-2 min-h-11 w-full rounded-md border bg-background px-3"
            defaultValue={raw.objective ?? ""}
          >
            <option value="">{t("all")}</option>
            {objectives.map((o) => (
              <option key={o} value={o}>
                {t(`objectives.${o}`)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="min-h-11 rounded-md border px-4 font-semibold"
          type="submit"
        >
          {t("search")}
        </button>
      </SearchForm>
      {!result.ok ? (
        <p role="alert">{t(`errors.${result.error.code}`)}</p>
      ) : (
        <>
          {!result.data.items.length && <p>{t("libraryEmpty")}</p>}
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.items.map((p) => (
              <li key={p.id} className="space-y-3 rounded-md border p-5">
                <h2 className="text-xl font-semibold">
                  <Link className="underline" href={`/programs/${p.slug}`}>
                    {p.name}
                  </Link>
                </h2>
                <p>{p.objective && t(`objectives.${p.objective}`)}</p>
                <p>{t("dayCount", { count: p.dayCount })}</p>
              </li>
            ))}
          </ul>
          <nav className="mt-8 flex gap-6" aria-label={t("pagination")}>
            {query.success && query.data.page > 1 && (
              <Link href={href(query.data.page - 1)}>{t("previous")}</Link>
            )}
            {query.success && result.data.hasNext && (
              <Link href={href(query.data.page + 1)}>{t("next")}</Link>
            )}
          </nav>
        </>
      )}
    </ProgramShell>
  );
}
