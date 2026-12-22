import { Home, meta } from "@/components/site/pages";
import type { Locale } from "@/lib/i18n";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ lang: Locale }> };
export const generateMetadata = async ({ params }: Props) => meta((await params).lang, "home");
export default async function Page({ params }: Props) {
  return <Home locale={(await params).lang} />;
}
