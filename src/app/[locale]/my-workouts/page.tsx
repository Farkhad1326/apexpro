import { PrivateHistoryPage } from "@/features/workouts/ui/private-history-page";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return <PrivateHistoryPage {...await params} />;
}
