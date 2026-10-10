import { getTranslations } from "next-intl/server";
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
  return (
    <div className="mt-8 space-y-6">
      <p>
        {editorial ? plan.translations[locale].description : plan.description}
      </p>
      <ol className="space-y-6">
        {plan.days.map((d) => (
          <li key={d.id} className="rounded-md border p-5">
            <h2 className="text-xl font-semibold">
              {editorial && locale === "az" ? d.nameAz : d.name}
            </h2>
            <ol className="mt-4 space-y-5">
              {d.exercises.map((e) => (
                <li key={e.id}>
                  <h3 className="font-semibold">
                    {plan.snapshots[e.id]?.names[locale]}
                  </h3>
                  {!plan.availability[e.id] && (
                    <p>{t("unavailableExercise")}</p>
                  )}
                  <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                    {(
                      Object.keys(
                        e.prescription,
                      ) as (keyof typeof e.prescription)[]
                    )
                      .filter((k) => e.prescription[k] !== null)
                      .map((k) => (
                        <div key={k}>
                          <dt className="text-sm text-muted-foreground">
                            {t(k)}
                          </dt>
                          <dd>{e.prescription[k]}</dd>
                        </div>
                      ))}
                  </dl>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </div>
  );
}
