import {
  AppShell,
  type AppShellChrome,
} from "@/components/app-shell/app-shell";

export async function WorkoutShell({
  children,
  context,
  path,
  chrome = "full",
}: {
  children: React.ReactNode;
  context: string;
  path: string;
  chrome?: AppShellChrome;
}) {
  return (
    <AppShell context={context} path={path} chrome={chrome} maxWidth="6xl">
      {children}
    </AppShell>
  );
}
