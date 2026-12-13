import { getTranslations } from "next-intl/server";
import { PrivateLink } from "@/components/private-link";
import type { Locale } from "@/i18n/locales";

export async function AuthShell({
  locale,
  path,
  children,
}: {
  locale: Locale;
  path: "/sign-in" | "/sign-up" | "/verify-email" | "/reset-password";
  children: React.ReactNode;
}) {
  const t = await getTranslations("Auth.shell");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 py-8 sm:px-8 sm:py-12"
    >
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <PrivateLink
          href="/"
          locale={locale}
          className="inline-flex min-h-11 items-center text-lg font-bold tracking-tight"
        >
          {t("brand")}
        </PrivateLink>
        <nav
          aria-label={t("navigation")}
          className="flex flex-wrap items-center gap-2 text-sm font-semibold"
        >
          <PrivateLink
            href={path}
            locale="az"
            hrefLang="az"
            lang="az"
            aria-current={locale === "az" ? "page" : undefined}
            className={
              locale === "az"
                ? "inline-flex min-h-11 items-center rounded-md bg-primary px-3 py-2 text-primary-foreground"
                : "inline-flex min-h-11 items-center rounded-md border border-border-strong px-3 py-2 hover:bg-surface"
            }
          >
            {t("az")}
          </PrivateLink>
          <PrivateLink
            href={path}
            locale="en"
            hrefLang="en"
            lang="en"
            aria-current={locale === "en" ? "page" : undefined}
            className={
              locale === "en"
                ? "inline-flex min-h-11 items-center rounded-md bg-primary px-3 py-2 text-primary-foreground"
                : "inline-flex min-h-11 items-center rounded-md border border-border-strong px-3 py-2 hover:bg-surface"
            }
          >
            {t("en")}
          </PrivateLink>
        </nav>
      </header>
      <div className="mx-auto w-full max-w-md flex-1">
        <section className="rounded-lg border bg-surface-raised p-6 shadow-xs sm:p-8">
          {children}
        </section>
      </div>
    </main>
  );
}
