import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { database } from "@/db/client";
import { isLocale } from "@/i18n/locales";
import { publicProgram } from "@/features/programs/server/service";
import { ProgramShell } from "@/features/programs/ui/shell";
import { PlanDetail } from "@/features/programs/ui/plan-detail";
import { ProgramActions } from "@/features/programs/ui/editor";
import { PrivateBoundary } from "@/components/private-boundary";
import { currentActor } from "@/server/auth/runtime";
import { renderContext } from "@/server/auth/render-context";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const record = await publicProgram(database(), slug);
  if (!record) notFound();
  const t = await getTranslations("Programs");
  const messages = await getMessages();
  const text = record.plan.translations[locale];
  const actor = await currentActor(await headers());
  const context = renderContext(actor);
  return (
    <ProgramShell path={`/programs/${slug}`}>
      <h1 className="text-3xl font-bold">{text.name}</h1>
      <p className="mt-4 text-muted-foreground">{t("libraryHelp")}</p>
      <dl className="mt-6 space-y-4">
        {(["audience", "limitations", "reviewNotes"] as const).map((k) => (
          <div key={k}>
            <dt className="font-semibold">{t(k)}</dt>
            <dd className="whitespace-pre-wrap">{text[k]}</dd>
          </div>
        ))}
        <div>
          <dt className="font-semibold">{t("provenance")}</dt>
          <dd>{record.plan.provenance}</dd>
        </div>
        <div>
          <dt className="font-semibold">{t("publishedReview")}</dt>
          <dd>
            {record.publishedAt} · {t("version", { version: record.version })}
          </dd>
        </div>
      </dl>
      <PlanDetail plan={record.plan} locale={locale} editorial />
      {actor ? (
        <PrivateBoundary context={context}>
          <NextIntlClientProvider messages={{ Programs: messages.Programs }}>
            <ProgramActions
              locale={locale}
              context={context}
              target={{ id: record.id, version: record.version }}
              adopt
            />
          </NextIntlClientProvider>
        </PrivateBoundary>
      ) : (
        <p className="mt-6">{t("signInAdopt")}</p>
      )}
    </ProgramShell>
  );
}
