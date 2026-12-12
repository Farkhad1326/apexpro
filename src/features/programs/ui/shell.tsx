import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PrivateLink } from "@/components/private-link";
import { PrivateBoundary } from "@/components/private-boundary";
export async function ProgramShell({
  children,
  context,
  path = "/programs",
}: {
  children: React.ReactNode;
  context?: string;
  path?: string;
}) {
  const t = await getTranslations("Programs");
  const NavLink = context ? PrivateLink : Link;
  const content = (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12"
    >
      <header className="mb-10 flex flex-wrap justify-between gap-5 border-b pb-6">
        <NavLink href="/" className="text-lg font-bold">
          {t("brand")}
        </NavLink>
        <nav
          aria-label={t("navigation")}
          className="flex flex-wrap gap-5 text-sm font-semibold"
        >
          <NavLink href="/programs">{t("library")}</NavLink>
          <NavLink href="/my-programs">{t("personal")}</NavLink>
          <PrivateLink href="/my-workouts">{t("workouts")}</PrivateLink>
          <NavLink href="/exercises">{t("catalog")}</NavLink>
          {path.startsWith("/admin/") && (
            <NavLink href="/admin/programs">{t("editorial")}</NavLink>
          )}
          <NavLink href={path} locale="az" lang="az">
            {t("az")}
          </NavLink>
          <NavLink href={path} locale="en" lang="en">
            {t("en")}
          </NavLink>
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
