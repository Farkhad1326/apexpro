import { AppShell } from "@/components/app-shell/app-shell";

export async function ProgramShell({
  children,
  context,
  path = "/programs",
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
