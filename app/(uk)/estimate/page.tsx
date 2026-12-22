import { Estimate, meta } from "@/components/site/pages";
export const dynamic = "force-dynamic";
export const generateMetadata = () => meta("uk", "estimate");
export default async function Page({ searchParams }: { searchParams: Promise<{ work?: string }> }) {
  return <Estimate locale="uk" work={(await searchParams).work} />;
}
