import { getTranslations } from "next-intl/server";
import { PrivateLink as Link } from "@/components/private-link";
import { PrivateBoundary } from "@/components/private-boundary";
export async function ProfileShell({
  children,
  context,
  path = "/profile",
}: {
  children: React.ReactNode;
  context: string;
  path?: string;
}) {
  const t = await getTranslations("Profile");
  return (
    <PrivateBoundary key={context} context={context}>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12"
      >
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b pb-6">
          <Link href="/" className="text-lg font-bold">
            {t("brand")}
          </Link>
          <nav
            aria-label={t("navigation")}
            className="flex flex-wrap gap-5 text-sm font-semibold"
          >
            <Link href="/profile">{t("title")}</Link>
            <Link href="/profile/measurements">{t("history")}</Link>
            <Link href="/profile/security">{t("security")}</Link>
            <Link href="/my-programs">{t("programs")}</Link>
            <Link href="/my-workouts">{t("workouts")}</Link>
            <Link href={path} locale="az" lang="az">
              {t("az")}
            </Link>
            <Link href={path} locale="en" lang="en">
              {t("en")}
            </Link>
          </nav>
        </header>
        {children}
      </main>
    </PrivateBoundary>
  );
}
