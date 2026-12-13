import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PrivateLink } from "@/components/private-link";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { isLocale } from "@/i18n/locales";

type Props = Readonly<{ params: Promise<{ locale: string }> }>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Foundation" });
  return {
    title: `${t("brand")} | ${t("title")}`,
    description: t("description"),
    alternates: {
      canonical: `/${locale}`,
      languages: { az: "/az", en: "/en", "x-default": "/az" },
    },
  };
}

export default async function FoundationPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Foundation");
  const shell = await getTranslations("Shell");
  const catalog = await getTranslations("Catalog");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-3xl px-6 py-16"
    >
      <p className="font-semibold">{t("brand")}</p>
      <h1 className="mt-4 text-3xl font-bold">{t("title")}</h1>
      <nav
        aria-label={shell("language")}
        className="mt-8 flex flex-wrap gap-4 rounded-lg border bg-surface p-4"
      >
        <Link
          href="/"
          locale="az"
          hrefLang="az"
          lang="az"
          aria-current={locale === "az" ? "page" : undefined}
          className={buttonVariants({
            variant: locale === "az" ? "default" : "outline",
          })}
        >
          {shell("az")}
        </Link>
        <Link
          href="/"
          locale="en"
          hrefLang="en"
          lang="en"
          aria-current={locale === "en" ? "page" : undefined}
          className={buttonVariants({
            variant: locale === "en" ? "default" : "outline",
          })}
        >
          {shell("en")}
        </Link>
      </nav>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <PrivateLink
          href="/sign-in"
          locale={locale}
          className={buttonVariants({ className: "min-h-11" })}
        >
          {t("signIn")}
        </PrivateLink>
        <PrivateLink
          href="/exercises"
          locale={locale}
          className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >
          {catalog("title")}
        </PrivateLink>
        <PrivateLink
          href="/programs"
          locale={locale}
          className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
        >
          {catalog("programs")}
        </PrivateLink>
      </div>
    </main>
  );
}
