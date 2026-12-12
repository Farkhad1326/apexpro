import { getTranslations } from "next-intl/server";
import { PrivateLink } from "@/components/private-link";
import { PrivateBoundary } from "@/components/private-boundary";

export async function WorkoutShell({
  children,
  context,
  path,
}: {
  children: React.ReactNode;
  context: string;
  path: string;
}) {
  const t = await getTranslations("Workouts.shell");
  return (
    <PrivateBoundary key={context} context={context}>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10"
      >
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
          <PrivateLink href="/" className="text-lg font-bold">
            {t("brand")}
          </PrivateLink>
          <nav
            aria-label={t("navigation")}
            className="flex flex-wrap gap-4 text-sm font-semibold sm:gap-5"
          >
            <PrivateLink href="/my-workouts">{t("history")}</PrivateLink>
            <PrivateLink href="/my-programs">{t("personal")}</PrivateLink>
            <PrivateLink href="/programs">{t("library")}</PrivateLink>
            <PrivateLink href="/exercises">{t("catalog")}</PrivateLink>
            <PrivateLink href={path} locale="az" lang="az">
              {t("az")}
            </PrivateLink>
            <PrivateLink href={path} locale="en" lang="en">
              {t("en")}
            </PrivateLink>
          </nav>
        </header>
        {children}
      </main>
    </PrivateBoundary>
  );
}
