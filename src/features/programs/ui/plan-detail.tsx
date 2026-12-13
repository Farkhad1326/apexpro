import { AlertTriangle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { StoredPlan } from "@/features/programs/domain/contracts";
import type { Locale } from "@/i18n/locales";

export async function PlanDetail({
  plan,
  locale,
  editorial = false,
}: {
  plan: StoredPlan;
  locale: Locale;
  editorial?: boolean;
}) {
  const t = await getTranslations("Programs");
  const description = editorial
    ? plan.translations[locale].description
    : plan.description;

  return (
    <div className="mt-8 space-y-6">
      {description && (
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}

      <ol className="space-y-5">
        {plan.days.map((d, dayIndex) => (
          <li key={d.id}>
            <Card>
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-8 items-center justify-center rounded-md border border-border-strong bg-surface-raised font-mono text-xs font-semibold text-primary tabular-nums">
                    {String(dayIndex + 1).padStart(2, "0")}
                  </span>
                  <CardTitle>
                    {editorial && locale === "az" ? d.nameAz : d.name}
                  </CardTitle>
                </div>
                <Badge variant="mono-meta" className="tabular-nums">
                  {t("dayNumber", { number: dayIndex + 1 })}
                </Badge>
              </CardHeader>

              <CardContent className="p-0">
                <ol className="divide-y divide-border">
                  {d.exercises.map((e, exIndex) => {
                    const entries = (
                      Object.keys(
                        e.prescription,
                      ) as (keyof typeof e.prescription)[]
                    ).filter((k) => e.prescription[k] !== null);

                    return (
                      <li key={e.id} className="space-y-3 p-5 sm:px-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-base font-semibold text-foreground">
                            <span className="mr-2 font-mono text-xs text-muted-foreground tabular-nums">
                              {String(exIndex + 1).padStart(2, "0")}
                            </span>
                            {plan.snapshots[e.id]?.names[locale]}
                          </h3>
                          {plan.snapshots[e.id]?.tracking && (
                            <Badge variant="mono-meta">
                              {t(
                                `trackingModes.${plan.snapshots[e.id]!.tracking}`,
                              )}
                            </Badge>
                          )}
                        </div>

                        {!plan.availability[e.id] && (
                          <div className="flex items-start gap-2 rounded-md border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-warning">
                            <AlertTriangle
                              className="mt-0.5 size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <p>{t("unavailableExercise")}</p>
                          </div>
                        )}

                        {entries.length > 0 && (
                          <dl className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                            {entries.map((k) => (
                              <div
                                key={k}
                                className="rounded-md border border-border bg-surface-raised px-3 py-2"
                              >
                                <dt className="font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground">
                                  {t(k)}
                                </dt>
                                <dd className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                                  {e.prescription[k]}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
