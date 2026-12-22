import { notFound } from "next/navigation";
import Document from "@/components/site/document";
import { isLocale } from "@/lib/i18n";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang) || lang === "uk") notFound();
  return <Document locale={lang}>{children}</Document>;
}
