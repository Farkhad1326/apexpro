import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import { buttonVariants } from "@/components/ui/button";
import { adminExercises } from "@/features/exercises/server/service";
import { pageSize, searchSchema } from "@/features/exercises/domain/catalog";
import { CatalogShell } from "@/features/exercises/ui/shell";
import { renderContext } from "@/server/auth/render-context";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function AdminExercises({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Catalog");
  const query = searchSchema.safeParse(await searchParams);
  const page = query.success ? query.data.page : 1;
  const actor = await currentActor(await headers());
  const result = await adminExercises(database(), actor, page);
  return (
    <CatalogShell context={renderContext(actor)} path="/admin/exercises">
      <h1 className="text-3xl font-bold">{t("adminTitle")}</h1>
      {!result.ok ? (
        <p role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </p>
      ) : (
        <>
          <div className="my-7 flex flex-wrap items-center justify-between gap-4">
            <p className="text-muted-foreground">{t("adminIntro")}</p>
            <Link href="/admin/exercises/new" className={buttonVariants()}>
              {t("create")}
            </Link>
          </div>
          <ul className="divide-y rounded-lg border">
            {result.data.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <Link
                  href={`/admin/exercises/${item.id}`}
                  className="break-all font-semibold underline underline-offset-4"
                >
                  {item.code}
                </Link>
                <span>{t(`statuses.${item.status}`)}</span>
              </li>
            ))}
          </ul>
          {!result.data.items.length && <p className="mt-5">{t("empty")}</p>}
          <nav aria-label={t("pagination")} className="mt-7 flex gap-5">
            {page > 1 && (
              <Link href={`/admin/exercises?page=${page - 1}`}>
                {t("previous")}
              </Link>
            )}
            {page * pageSize < result.data.total && (
              <Link href={`/admin/exercises?page=${page + 1}`}>
                {t("next")}
              </Link>
            )}
          </nav>
        </>
      )}
    </CatalogShell>
  );
}
