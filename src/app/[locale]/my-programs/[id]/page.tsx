import { PrivateProgramPage } from "@/features/programs/ui/private-pages";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ saved?: string; completed?: string }>;
}) {
  return (
    <PrivateProgramPage
      {...await params}
      saved={(await searchParams).saved === "1"}
      completed={(await searchParams).completed}
    />
  );
}
