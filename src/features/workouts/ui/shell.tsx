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
    <AppShell
      context={context}
      path={path}
      activeNav="my-workouts"
      chrome={chrome}
      maxWidth={chrome === "minimal" ? "7xl" : "6xl"}
    >
      {chrome === "minimal" ? (
        <div className="pb-[max(2rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      ) : (
        children
      )}
    </AppShell>
  );
}
