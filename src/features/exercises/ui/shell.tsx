import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PrivateLink } from "@/components/private-link";
import { PrivateBoundary } from "@/components/private-boundary";

export async function CatalogShell({
  children,
  context,
  path = "/exercises",
}: {
  children: React.ReactNode;
  context?: string;
  path?: string;
}) {
  const t = await getTranslations("Catalog");
  const NavigationLink = context ? PrivateLink : Link;
  const content = (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12"
    >
      <header className="mb-12 flex flex-wrap items-center justify-between gap-5 border-b pb-6">
        <NavigationLink href="/" className="text-lg font-bold tracking-tight">
          {t("brand")}
        </NavigationLink>
        <nav
          aria-label={t("navigation")}
          className="flex flex-wrap items-center gap-5 text-sm font-semibold"
        >
          <NavigationLink href="/exercises">{t("title")}</NavigationLink>
          <NavigationLink href="/programs">{t("programs")}</NavigationLink>
          <NavigationLink href={path} locale="az" lang="az" hrefLang="az">
            {t("az")}
          </NavigationLink>
          <NavigationLink href={path} locale="en" lang="en" hrefLang="en">
            {t("en")}
          </NavigationLink>
        </nav>
      </header>
      {children}
    </main>
  );
  return context ? (
    <PrivateBoundary key={context} context={context}>
      {content}
    </PrivateBoundary>
  ) : (
    content
  );
}
export const controlClass =
  "min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2 text-foreground";
