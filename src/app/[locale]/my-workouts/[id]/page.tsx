import { PrivateWorkoutPage } from "@/features/workouts/ui/private-workout-page";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  return <PrivateWorkoutPage {...await params} />;
}
