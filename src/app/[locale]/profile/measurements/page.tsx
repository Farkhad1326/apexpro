import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import { getHistory, getProfile } from "@/features/profile/server/service";
import { displayMeasurement } from "@/features/profile/domain/contracts";
import { ProfileShell } from "@/features/profile/ui/shell";
import { buttonVariants } from "@/components/ui/button";
import { renderContext } from "@/server/auth/render-context";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function Measurements({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string; saved?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Profile");
  const actor = await currentActor(await headers());
  const query = await searchParams;
  const page =
    query.page === undefined
      ? 1
      : /^\d+$/.test(query.page)
        ? Number(query.page)
        : NaN;
  const result = await getHistory(database(), actor, page);
  const profile = result.ok
    ? await getProfile(database(), actor, locale)
    : null;
  const units = profile?.ok
    ? (profile.data.profile?.units ?? "metric")
    : "metric";
  return (
    <ProfileShell context={renderContext(actor)} path="/profile/measurements">
      <h1 className="text-3xl font-bold">{t("history")}</h1>
      {!result.ok ? (
        <p role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </p>
      ) : (
        <>
          <p className="mt-4 text-muted-foreground">{t("historyHelp")}</p>
          <div className="my-6 flex flex-wrap items-center gap-5">
            <Link href="/profile/measurements/new" className={buttonVariants()}>
              {t("add")}
            </Link>
            <Link href="/profile" className="underline">
              {t("displayUnits")}: {t(units)}
            </Link>
          </div>
          {query.saved === "1" && (
            <p role="status" className="my-4">
              {t("saved")}
            </p>
          )}
          {!result.data.items.length && (
            <p className="rounded-lg border p-6">{t("empty")}</p>
          )}
          <ul className="divide-y rounded-lg border">
            {result.data.items.map((row) => {
              const shown = displayMeasurement(row.value, row.type, units);
              return (
                <li
                  key={row.id}
                  className="flex flex-wrap items-start justify-between gap-5 p-5"
                >
                  <div>
                    <h2 className="font-semibold">{t(`types.${row.type}`)}</h2>
                    <p className="mt-1 text-xl tabular-nums">
                      {Number(shown.value).toLocaleString(locale, {
                        maximumFractionDigits: 3,
                      })}{" "}
                      {shown.unit}
                    </p>
                    <p className="mt-2 text-sm">
                      {t("observedAt")}:{" "}
                      <time dateTime={row.observedAt}>
                        {row.observedAt
                          .replace("T", " ")
                          .replace(".000Z", " UTC")}
                      </time>
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("enteredAt")}:{" "}
                      {row.createdAt.replace("T", " ").slice(0, 19)} UTC
                    </p>
                    {row.version > 1 && (
                      <p className="text-sm">
                        {t("correctedAt")}:{" "}
                        {row.updatedAt.replace("T", " ").slice(0, 19)} UTC
                      </p>
                    )}
                    {row.type === "body_fat" && (
                      <p>{t(`methods.${row.method}`)}</p>
                    )}
                  </div>
                  <Link
                    className="min-h-11 py-2 underline"
                    href={`/profile/measurements/${row.id}`}
                  >
                    {t("edit")}
                  </Link>
                </li>
              );
            })}
          </ul>
          <nav aria-label={t("pagination")} className="mt-6 flex gap-6">
            {page > 1 && (
              <Link href={`/profile/measurements?page=${page - 1}`}>
                {t("previous")}
              </Link>
            )}
            {result.data.hasNext && (
              <Link href={`/profile/measurements?page=${page + 1}`}>
                {t("next")}
              </Link>
            )}
          </nav>
        </>
      )}
    </ProfileShell>
  );
}
