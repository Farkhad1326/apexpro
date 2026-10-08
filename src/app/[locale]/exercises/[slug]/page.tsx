import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SourceLinks } from "@/features/exercises/ui/source-links";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { publicExercise } from "@/features/exercises/server/service";
import { CatalogShell } from "@/features/exercises/ui/shell";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const item = await publicExercise(database(), locale, slug);
  if (!item) notFound();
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
  const item = await publicExercise(database(), locale, slug);
  if (!item) notFound();
  const configurations = [
    ...new Set(
      item.equipment
        .filter((e) => e.configuration > 0)
        .map((e) => e.configuration),
    ),
  ];
  return (
    <CatalogShell path={`/exercises/${item.slug}`}>
      <Link href="/exercises" className="underline underline-offset-4">
        {t("back")}
      </Link>
      <article className="mt-8">
        <p className="text-sm font-semibold text-muted-foreground">
          {t(`movements.${item.movement}`)} ·{" "}
          {t(`trackingModes.${item.tracking}`)}
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">{item.name}</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
          {item.description}
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-9">
            <section>
              <h2 className="text-2xl font-bold">{t("instructions")}</h2>
              <ol className="mt-5 list-decimal space-y-4 pl-6 leading-7">
                {item.instructions.map((step, i) => (
                  <li key={i} className="pl-2">
                    {step}
                  </li>
                ))}
              </ol>
            </section>
            <section className="rounded-lg border bg-surface p-6">
              <h2 className="font-bold">{t("cautions")}</h2>
              <p className="mt-3 whitespace-pre-line leading-7">
                {item.cautions}
              </p>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                {t("individual")}
              </p>
            </section>
          </div>
          <aside className="space-y-7 border-t pt-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7">
            <section>
              <h2 className="font-bold">{t("muscle")}</h2>
              {(["primary", "secondary"] as const).map((role) => (
                <div key={role} className="mt-4">
                  <h3 className="text-sm text-muted-foreground">{t(role)}</h3>
                  <ul className="mt-2 space-y-1">
                    {item.muscles
                      .filter((m) => m.role === role)
                      .map((m) => (
                        <li key={m.code}>{m.label}</li>
                      ))}
                  </ul>
                </div>
              ))}
              <p className="mt-3 text-sm text-muted-foreground">
                {t("muscleNote")}
              </p>
            </section>
            <section>
              <h2 className="font-bold">{t("equipment")}</h2>
              {configurations.length ? (
                <ul className="mt-3 space-y-2">
                  {configurations.map((configuration, i) => (
                    <li key={configuration}>
                      {i > 0 && (
                        <span className="font-semibold">{t("or")} </span>
                      )}
                      {item.equipment
                        .filter((e) => e.configuration === configuration)
                        .map((e) => e.label)
                        .join(` ${t("and")} `)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3">{t("noEquipment")}</p>
              )}
              {item.equipment.some((e) => e.configuration === 0) && (
                <p className="mt-3">
                  {t("optional")}:{" "}
                  {item.equipment
                    .filter((e) => e.configuration === 0)
                    .map((e) => e.label)
                    .join(", ")}
                </p>
              )}
            </section>
            <dl className="space-y-4">
              {(
                [
                  ["tracking", t(`trackingModes.${item.tracking}`)],
                  ["resistance", t(`resistances.${item.resistance}`)],
                  ["mechanics", t(`mechanicTypes.${item.mechanics}`)],
                  ["laterality", t(`lateralities.${item.laterality}`)],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted-foreground">{t(label)}</dt>
                  <dd className="mt-1 font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm leading-6 text-muted-foreground">
              {t(`trackingNotes.${item.tracking}`)}
            </p>
          </aside>
        </div>
        <section className="mt-12 border-t pt-6">
          <h2 className="font-bold">{t("sources")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("sourceNote")}
          </p>
          <SourceLinks
            sources={item.sources}
            label={(number) => t("source", { number })}
          />
        </section>
      </article>
    </CatalogShell>
  );
}
