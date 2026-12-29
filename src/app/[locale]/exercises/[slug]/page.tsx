import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { publicExercise } from "@/features/exercises/server/service";
import { CatalogShell } from "@/features/exercises/ui/shell";
import { SourceLinks } from "@/features/exercises/ui/source-links";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const result = await publicExercise(database(), locale, slug);
  if (!result.ok) {
    if (result.error.code === "NOT_FOUND") notFound();
    const t = await getTranslations({ locale, namespace: "Catalog" });
    return {
      title: t("title"),
      robots: { index: false, follow: false },
    };
  }
  const item = result.data;
  return {
    title: item.name,
    description: item.description,
    alternates: {
      canonical: `/${locale}/exercises/${item.slug}`,
      languages: {
        az: `/az/exercises/${item.slug}`,
        en: `/en/exercises/${item.slug}`,
      },
    },
  };
}

export default async function ExerciseDetail({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Catalog");
  const result = await publicExercise(database(), locale, slug);
  if (!result.ok) {
    if (result.error.code === "NOT_FOUND") notFound();
    return (
      <CatalogShell path={`/exercises/${encodeURIComponent(slug)}`}>
        <Link
          href="/exercises"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{t("back")}</span>
        </Link>
        <Alert variant="destructive" role="alert" className="mt-6">
          {t(`errors.${result.error.code}`)}
        </Alert>
      </CatalogShell>
    );
  }
  const item = result.data;

  const configurations = [
    ...new Set(
      item.equipment
        .filter((e) => e.configuration > 0)
        .map((e) => e.configuration),
    ),
  ];

  const primaryMuscles = item.muscles.filter((m) => m.role === "primary");
  const secondaryMuscles = item.muscles.filter((m) => m.role === "secondary");

  return (
    <CatalogShell path={`/exercises/${item.slug}`}>
      <Link
        href="/exercises"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors duration-(--motion-fast) hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>{t("back")}</span>
      </Link>

      {/* Keep <article> strictly free of <img> and with one <ol> for execution cues */}
      <article className="mt-6 space-y-8">
        <header className="space-y-4 border-b border-border pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">{t(`movements.${item.movement}`)}</Badge>
            <Badge variant="mono-meta">
              {t(`trackingModes.${item.tracking}`)}
            </Badge>
            <Badge variant="mono-meta">
              {t(`mechanicTypes.${item.mechanics}`)}
            </Badge>
          </div>
          <h1 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] font-bold tracking-[-0.03em] text-foreground">
            {item.name}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {item.description}
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-6">
            <Card>
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>{t("instructions")}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <ol className="space-y-4">
                  {item.instructions.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-4 text-[0.9375rem] leading-relaxed text-foreground"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface-raised font-mono text-xs font-semibold text-primary tabular-nums"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="pt-0.5">{step}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <Card className="border-warning/30">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center gap-2.5">
                  <ShieldAlert
                    className="size-4 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  <CardTitle>{t("cautions")}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line text-foreground">
                  {item.cautions}
                </p>
                <Separator />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t("individual")}
                </p>
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-5">
            <Card>
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-base">{t("muscle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div>
                  <h3 className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                    {t("primary")}
                  </h3>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {primaryMuscles.map((m) => (
                      <li key={m.code}>
                        <Badge variant="brand">{m.label}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>

                {secondaryMuscles.length > 0 && (
                  <div>
                    <h3 className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                      {t("secondary")}
                    </h3>
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {secondaryMuscles.map((m) => (
                        <li key={m.code}>
                          <Badge variant="neutral">{m.label}</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                  {t("muscleNote")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-base">{t("equipment")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-5 text-sm">
                {configurations.length ? (
                  <ul className="space-y-2">
                    {configurations.map((configuration, i) => (
                      <li
                        key={configuration}
                        className="rounded-md border border-border bg-surface-raised px-3 py-2 text-foreground"
                      >
                        {i > 0 && (
                          <span className="mr-1.5 font-mono text-xs font-semibold text-primary">
                            {t("or")}
                          </span>
                        )}
                        {item.equipment
                          .filter((e) => e.configuration === configuration)
                          .map((e) => e.label)
                          .join(` ${t("and")} `)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">{t("noEquipment")}</p>
                )}

                {item.equipment.some((e) => e.configuration === 0) && (
                  <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {t("optional")}:
                    </span>{" "}
                    {item.equipment
                      .filter((e) => e.configuration === 0)
                      .map((e) => e.label)
                      .join(", ")}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-base">{t("mechanics")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <dl className="grid gap-3.5">
                  {(
                    [
                      ["tracking", t(`trackingModes.${item.tracking}`)],
                      ["resistance", t(`resistances.${item.resistance}`)],
                      ["mechanics", t(`mechanicTypes.${item.mechanics}`)],
                      ["laterality", t(`lateralities.${item.laterality}`)],
                    ] as const
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className="flex flex-col gap-0.5 border-b border-border pb-3 last:border-b-0 last:pb-0"
                    >
                      <dt className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                        {t(label)}
                      </dt>
                      <dd className="text-sm font-medium text-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <Separator />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t(`trackingNotes.${item.tracking}`)}
                </p>
              </CardContent>
            </Card>
          </aside>
        </div>

        <Card>
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-base">{t("sources")}</CardTitle>
          </CardHeader>
          <CardContent className="pt-5">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("sourceNote")}
            </p>
            <SourceLinks
              sources={item.sources}
              label={(number) => t("source", { number })}
            />
          </CardContent>
        </Card>
      </article>
    </CatalogShell>
  );
}
