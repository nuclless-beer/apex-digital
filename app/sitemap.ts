import { siteUrl } from "../lib/server";
import { locales, path } from "../lib/i18n";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const origin = await siteUrl();
  return ["", "/portfolio", "/estimate"].flatMap((page) => {
    const languages = Object.fromEntries(locales.map((l) => [l.value, origin + path(l.value, page)]));
    return locales.map((l) => ({ url: languages[l.value], alternates: { languages } }));
  });
}
