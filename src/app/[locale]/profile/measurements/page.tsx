import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Scale } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PrivateLink as Link } from "@/components/private-link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { renderContext } from "@/server/auth/render-context";
import { currentActor } from "@/server/auth/runtime";
import { displayMeasurement } from "@/features/profile/domain/contracts";
import { getHistory, getProfile } from "@/features/profile/server/service";
import { ProfileShell } from "@/features/profile/ui/shell";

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
      <div className="space-y-3">
        <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
          {t("history")}
        </h1>
        {result.ok && (
          <p className="max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
            {t("historyHelp")}
          </p>
        )}
      </div>

      {!result.ok ? (
        <Alert variant="destructive" role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </Alert>
      ) : (
        <>
          <div className="my-6 flex flex-wrap items-center gap-3">
            <Link
              href="/profile/measurements/new"
              className={buttonVariants({ variant: "primary" })}
            >
              {t("add")}
            </Link>
            <Link
              href="/profile"
              className={buttonVariants({ variant: "secondary" })}
            >
              {t("displayUnits")}: {t(units)}
            </Link>
          </div>

          {query.saved === "1" && (
            <Alert variant="success" role="status" className="my-5">
              {t("saved")}
            </Alert>
          )}

          {!result.data.items.length ? (
            <EmptyState
              icon={<Scale className="size-5" aria-hidden="true" />}
              description={t("empty")}
            />
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
              {result.data.items.map((row) => {
                const shown = displayMeasurement(row.value, row.type, units);
                return (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-start justify-between gap-5 p-5 transition-colors duration-(--motion-fast) hover:bg-surface-raised/40 sm:p-6"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-base font-semibold tracking-[-0.015em] text-foreground">
                          {t(`types.${row.type}`)}
                        </h2>
                        {row.type === "body_fat" && (
                          <Badge variant="mono-meta">
                            {t(`methods.${row.method}`)}
                          </Badge>
                        )}
                      </div>

                      <p className="font-mono text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums">
                        {Number(shown.value).toLocaleString(locale, {
                          maximumFractionDigits: 3,
                        })}{" "}
                        {shown.unit}
                      </p>

                      <div className="space-y-1 font-mono text-xs text-muted-foreground tabular-nums">
                        <p className="text-foreground/90">
                          {t("observedAt")}:{" "}
                          <time dateTime={row.observedAt}>
                            {row.observedAt
                              .replace("T", " ")
                              .replace(".000Z", " UTC")}
                          </time>
                        </p>
                        <p>
                          {t("enteredAt")}:{" "}
                          {row.createdAt.replace("T", " ").slice(0, 19)} UTC
                        </p>
                        {row.version > 1 && (
                          <p className="text-warning">
                            {t("correctedAt")}:{" "}
                            {row.updatedAt.replace("T", " ").slice(0, 19)} UTC
                          </p>
                        )}
                      </div>
                    </div>

                    <Link
                      className={buttonVariants({
                        variant: "secondary",
                      })}
                      href={`/profile/measurements/${row.id}`}
                    >
                      {t("edit")}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {(page > 1 || result.data.hasNext) && (
            <nav
              aria-label={t("pagination")}
              className="mt-6 flex flex-wrap items-center gap-3"
            >
              {page > 1 && (
                <Link
                  href={`/profile/measurements?page=${page - 1}`}
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {t("previous")}
                </Link>
              )}
              {result.data.hasNext && (
                <Link
                  href={`/profile/measurements?page=${page + 1}`}
                  className={buttonVariants({ variant: "secondary" })}
                >
                  {t("next")}
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </ProfileShell>
  );
}
