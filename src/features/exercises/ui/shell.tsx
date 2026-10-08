import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function CatalogShell({
  children,
  path = "/exercises",
}: {
  children: React.ReactNode;
  path?: string;
}) {
  const t = await getTranslations("Catalog");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12"
    >
      <header className="mb-12 flex flex-wrap items-center justify-between gap-5 border-b pb-6">
        <Link href="/" className="text-lg font-bold tracking-tight">
          {t("brand")}
        </Link>
        <nav
          aria-label={t("navigation")}
          className="flex flex-wrap items-center gap-5 text-sm font-semibold"
        >
          <Link href="/exercises">{t("title")}</Link>
          <Link href={path} locale="az" lang="az" hrefLang="az">
            {t("az")}
          </Link>
          <Link href={path} locale="en" lang="en" hrefLang="en">
            {t("en")}
          </Link>
        </nav>
      </header>
      {children}
    </main>
  );
}
export const controlClass =
  "min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2 text-foreground";
