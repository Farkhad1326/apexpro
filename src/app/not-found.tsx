import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { getPathname } from "@/i18n/navigation";
import { defaultLocale } from "@/i18n/locales";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-3xl px-6 py-16"
    >
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <Link
        href={getPathname({ href: "/", locale: defaultLocale })}
        className="mt-6 inline-block underline"
      >
        {t("home")}
      </Link>
    </main>
  );
}
