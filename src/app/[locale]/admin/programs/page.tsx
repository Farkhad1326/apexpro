import { PrivateProgramsPage } from "@/features/programs/ui/private-pages";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  return (
    <PrivateProgramsPage
      locale={(await params).locale}
      editorial
      page={Number((await searchParams).page ?? 1)}
    />
  );
}
