import { AppShell } from "@/components/app-shell/app-shell";
import { inputBaseClassName } from "@/components/ui/input";

export async function CatalogShell({
  children,
  context,
  path = "/exercises",
}: {
  children: React.ReactNode;
  context?: string;
  path?: string;
}) {
  return (
    <AppShell path={path} maxWidth="6xl" {...(context ? { context } : {})}>
      {children}
    </AppShell>
  );
}

export const controlClass = inputBaseClassName;
