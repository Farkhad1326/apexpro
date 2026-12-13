import { getTranslations } from "next-intl/server";
import { AppShell } from "@/components/app-shell/app-shell";
import { PrivateLink } from "@/components/private-link";
import { cn } from "@/lib/utils";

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

  const tabs = [
    {
      href: "/profile",
      label: t("title"),
      active: path === "/profile",
    },
    {
      href: "/profile/measurements",
      label: t("history"),
      active: path.startsWith("/profile/measurements"),
    },
    {
      href: "/profile/security",
      label: t("security"),
      active: path === "/profile/security",
    },
  ] as const;

  const subNav = (
    <nav
      aria-label={t("navigation")}
      className="mb-8 inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-border bg-surface p-1.5"
    >
      {tabs.map((tab) => (
        <PrivateLink
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-(--motion-fast)",
            tab.active
              ? "border border-border-strong bg-surface-raised font-semibold text-foreground"
              : "border border-transparent text-muted-foreground hover:bg-surface-raised/60 hover:text-foreground",
          )}
        >
          {tab.active && (
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-primary"
            />
          )}
          <span>{tab.label}</span>
        </PrivateLink>
      ))}
    </nav>
  );

  return (
    <AppShell context={context} path={path} maxWidth="5xl" subNav={subNav}>
      {children}
    </AppShell>
  );
}
