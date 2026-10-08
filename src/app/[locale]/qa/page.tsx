import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { isLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { manualQaEnabled } from "@/server/config/env";
import { QaAccess } from "@/components/qa-access";
import { CatalogShell } from "@/features/exercises/ui/shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function QaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  if (!manualQaEnabled()) notFound();
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("ManualQa");
  const messages = await getMessages();
  return (
    <CatalogShell path="/qa">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="my-5 max-w-2xl">{t("intro")}</p>
      <QaAccess locale={locale} labels={messages.ManualQa} />
      <Link href="/admin/exercises" className="mt-8 inline-block underline">
        {t("admin")}
      </Link>
    </CatalogShell>
  );
}
