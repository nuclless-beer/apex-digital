import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { current, database } from "@/lib/server";
import { isLocale } from "@/lib/i18n";
import { loadSite } from "@/lib/site";
import Workspace from "./Workspace";
export const metadata = { title: "Кабінет — Apex Digital", robots: { index: false, follow: false } };
export default async function Page() {
  const me = await current(database());
  if (me?.role === "editor") redirect("/admin");
  const saved = (await cookies()).get("apex_locale")?.value;
  const locale = isLocale(saved) ? saved : "uk";
  const { t, telegram, email } = await loadSite(locale);
  const help = telegram ? "https://t.me/" + telegram : email ? "mailto:" + email : "";
  return <Workspace t={t} locale={locale} help={help} login={me?.login} owner={me?.role === "owner"} />;
}
