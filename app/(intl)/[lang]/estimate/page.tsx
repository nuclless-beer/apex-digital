import { Estimate, meta } from "@/components/site/pages";
import type { Locale } from "@/lib/i18n";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ lang: Locale }>; searchParams: Promise<{ work?: string }> };
export const generateMetadata = async ({ params }: Props) => meta((await params).lang, "estimate");
export default async function Page({ params, searchParams }: Props) {
  return <Estimate locale={(await params).lang} work={(await searchParams).work} />;
}
