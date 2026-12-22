import { siteUrl } from "../lib/server";
export const dynamic = "force-dynamic";
export default async function robots() {
  const origin = await siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/account", "/orders"],
    },
    sitemap: origin + "/sitemap.xml",
  };
}
