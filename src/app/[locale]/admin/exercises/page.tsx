import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { isLocale } from "@/i18n/locales";
import { PrivateLink as Link } from "@/components/private-link";
import { adminExercises } from "@/features/exercises/server/service";
import { pageSize, searchSchema } from "@/features/exercises/domain/catalog";
import { CatalogShell } from "@/features/exercises/ui/shell";
import { renderContext } from "@/server/auth/render-context";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

function statusBadgeVariant(status: string) {
  if (status === "published") return "success" as const;
  if (status === "archived") return "mono-meta" as const;
  return "neutral" as const;
}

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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <p className="font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
            {t("adminTitle")}
          </h1>
          {result.ok && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("adminIntro")}
            </p>
          )}
        </div>
        {result.ok && (
          <Link
            href="/admin/exercises/new"
            className={buttonVariants({ variant: "primary" })}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t("create")}</span>
          </Link>
        )}
      </div>

      {!result.ok ? (
        <Alert variant="destructive" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </Alert>
      ) : (
        <>
          {result.data.items.length > 0 ? (
            <Card className="mt-6 overflow-hidden">
              <ul className="divide-y divide-border">
                {result.data.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors duration-(--motion-fast) hover:bg-surface-raised/60"
                  >
                    <Link
                      href={`/admin/exercises/${item.id}`}
                      className="inline-flex min-h-11 items-center font-mono text-sm font-semibold break-all text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
                    >
                      {item.code}
                    </Link>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {t("version")} {item.version}
                      </span>
                      <Badge variant={statusBadgeVariant(item.status)}>
                        {t(`statuses.${item.status}`)}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <EmptyState className="mt-6" description={t("empty")} />
          )}

          <nav
            aria-label={t("pagination")}
            className="mt-8 flex items-center gap-3"
          >
            {page > 1 && (
              <Link
                href={`/admin/exercises?page=${page - 1}`}
                className={buttonVariants({ variant: "outline" })}
              >
                {t("previous")}
              </Link>
            )}
            {page * pageSize < result.data.total && (
              <Link
                href={`/admin/exercises?page=${page + 1}`}
                className={buttonVariants({ variant: "outline" })}
              >
                {t("next")}
              </Link>
            )}
          </nav>
        </>
      )}
    </CatalogShell>
  );
}
