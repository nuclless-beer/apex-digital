import { notFound } from "next/navigation";
import { database } from "./server";
import { catalog, options } from "./seed.mjs";
import { dictionaries, type Dictionary } from "./texts";
import { editable, isLocale, type Locale } from "./i18n";

export type Work = {
  id: number; title: string; art: string; type: string; text: string; price: number; days: string;
  url: string; image: string; featured: boolean;
};
export type Option = { id: number; group: "base" | "extra"; name: string; price: number; days: string };
export type Site = {
  t: Dictionary; name: string; email: string; telegram: string; phone: string;
  prices: boolean; works: Work[]; options: Option[]; reviews: { id: number; title: string; body: string }[];
};

/** Рисунок вместо скриншота для ботов. У остальных работ — по типу. */
const arts: Record<string, string> = {
  "Бот-магазин": "shop", "Бот запису": "book", "Бот підтримки": "faq", "Модерація": "guard", "Тікети": "tickets", "Ролі й верифікація": "roles", "Парсер цін": "prices",
};

/** Всё, что нужно публичным страницам, на одном языке. Без базы — начальное наполнение. */
export async function loadSite(locale: Locale): Promise<Site> {
  if (!isLocale(locale)) notFound();
  let rows: any[] | null = null;
  try {
    const db = database();
    rows = await db`select id,kind,data from records where kind in ('settings','projects','options','reviews') order by id`;
  } catch {
    // База не подключена: показываем начальное наполнение, а не пустую страницу.
  }
  const get = (kind: string): any[] =>
    (rows || []).filter((r) => r.kind === kind).map((r) => ({ ...r.data, id: r.id }));
  const settings = get("settings")[0] || {};
  const works = rows ? get("projects") : catalog.map((w, id) => ({ ...w, id }));
  const list = rows ? get("options") : options.map((o, id) => ({ ...o, id }));
  const own = settings.texts?.[locale] || {};
  const t: any = { ...dictionaries[locale] };
  for (const key of editable) if (own[key]) t[key] = own[key];
  return {
    t,
    name: settings.name || "Apex Digital",
    email: settings.email || "",
    telegram: settings.telegram || "",
    phone: settings.phone || "",
    prices: settings.prices !== false,
    works: works.map((w) => ({
      id: w.id, title: (locale === "ru" ? w.titleRu : locale === "en" ? w.titleEn : "") || w.title, art: arts[w.title] || w.type || "site", type: w.type || "site", text: w[locale] || w.uk || w.body || "",
      price: Number(w.price) || 0, days: w.days || "", url: w.url || "",
      image: w.image ? (w.image.startsWith("/") ? w.image : "/media/" + w.image) : "",
      featured: !!w.featured,
    })),
    options: list.map((o) => ({
      id: o.id, group: o.group, name: o[locale] || o.uk, price: Number(o.price) || 0, days: o.days || "",
    })),
    reviews: get("reviews"),
  };
}
