import { getTranslations } from "next-intl/server";
import { LiquidGlassFilter } from "@/components/app-shell/liquid-glass-filter";
import { PrivateLink } from "@/components/private-link";
import { Card } from "@/components/ui/card";
import type { Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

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
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <LiquidGlassFilter />
      <header className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <div className="liquid-glass-capsule pointer-events-auto flex w-full max-w-md items-center justify-between gap-3">
          <PrivateLink
            href="/"
            locale={locale}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-bold tracking-[-0.03em] text-foreground transition-colors duration-(--motion-fast) hover:text-primary"
          >
            <span className="font-display">{t("brand")}</span>
            <span className="rounded-full border border-primary/35 bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold tracking-[0.1em] text-primary">
              v2
            </span>
          </PrivateLink>

          <nav
            aria-label={t("navigation")}
            className="inline-flex items-center rounded-full border border-white/12 bg-black/30 p-0.5 text-xs font-mono"
          >
            <PrivateLink
              href={path}
              locale="az"
              hrefLang="az"
              lang="az"
              aria-current={locale === "az" ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 transition-colors duration-(--motion-fast)",
                locale === "az"
                  ? "bg-white/14 font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t("az")}
            </PrivateLink>
            <PrivateLink
              href={path}
              locale="en"
              hrefLang="en"
              lang="en"
              aria-current={locale === "en" ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 transition-colors duration-(--motion-fast)",
                locale === "en"
                  ? "bg-white/14 font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t("en")}
            </PrivateLink>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 pt-24 pb-12 sm:px-8 sm:pt-28"
      >
        <div className="mx-auto w-full max-w-md">
          <Card className="p-6 sm:p-8">{children}</Card>
        </div>
      </main>
    </div>
  );
}
