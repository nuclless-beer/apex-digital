import { cookies } from "next/headers";
import Document from "@/components/site/document";
import { isLocale } from "@/lib/i18n";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const saved = (await cookies()).get("apex_locale")?.value;
  return <Document locale={isLocale(saved) ? saved : "uk"}>{children}</Document>;
}
