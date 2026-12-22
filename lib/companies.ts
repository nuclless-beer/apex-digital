/** Правила раздела «Компании». Одинаковы для сервера и панели. */
export const companyStages = ["Новая", "Написали", "Ответила", "Встреча", "Клиент", "Отказ, не писать"];
export const REFUSED = 5, CLIENT = 4;
export const channels: Record<string, string> = { telegram: "Telegram", viber: "Viber", instagram: "Instagram", phone: "Звонок", email: "Почта" };
export type Touch = { at: string; login: string | null; channel: string };
export type Company = {
  id: number; name: string; niche: string; city: string; telegram: string; instagram: string; phone: string; email: string; site: string; note: string;
  stage: number; owner: number | null; login: string | null; next: string | null; oid: number | null; created: string; touches: number; log: Touch[];
};
export type Template = { id: number; title: string; body: string };

/** Приводит то, что вставил человек (ссылку, @ник, номер), к одному виду. null — распознать не вышло. */
export function phoneOf(raw: string) {
  const v = raw.trim();
  if (!v) return "";
  const d = v.replace(/\D/g, "").replace(/^00/, "");
  const full = /^0\d{9}$/.test(d) ? "38" + d : d;
  return /^[+\d\s().-]+$/.test(v) && /^[1-9]\d{9,14}$/.test(full) ? "+" + full : null;
}
export function telegramOf(raw: string) {
  const v = raw.trim().replace(/^(https?:\/\/)?(www\.)?(t|telegram)\.me\//i, "").replace(/[/?].*$/, "").replace(/^@/, "");
  return !v ? "" : /^[a-zA-Z]\w{3,31}$/.test(v) ? v : phoneOf(v);
}
export function instagramOf(raw: string) {
  const v = raw.trim().replace(/^(https?:\/\/)?(www\.)?(instagram\.com|ig\.me\/m)\//i, "").replace(/[/?].*$/, "").replace(/^@/, "");
  return !v ? "" : /^[\w.]{1,30}$/.test(v) ? v.toLowerCase() : null;
}
export const siteOf = (raw: string) => {
  const v = raw.trim();
  if (!v) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && u.href.length <= 500 ? u.href : null;
  } catch { return null; }
};
type Contacts = Pick<Company, "telegram" | "instagram" | "phone" | "email">;
/** Ссылки, которые открывают нужный чат. Instagram готовый текст в ссылке не принимает: его копируем. */
export function chatLinks(c: Contacts, message: string, desktop: boolean): [string, string][] {
  const t = encodeURIComponent(message), list: [string, string][] = [];
  if (c.telegram) list.push(["telegram", `https://t.me/${c.telegram}?text=${t}`]);
  if (c.phone) list.push(["viber", `viber://chat?number=${encodeURIComponent(c.phone)}&draft=${t}`]);
  if (c.instagram) list.push(["instagram", desktop ? `https://www.instagram.com/${c.instagram}/` : `https://ig.me/m/${c.instagram}`]);
  if (c.phone) list.push(["phone", "tel:" + c.phone]);
  if (c.email) list.push(["email", `mailto:${c.email}?body=${t}`]);
  return list;
}
export function fill(body: string, c: Pick<Company, "name" | "niche" | "city">) {
  const values: Record<string, string> = { компания: c.name, ниша: c.niche, город: c.city }, missing: string[] = [];
  const text = body.replace(/\{(компания|ниша|город)\}/gi, (_, k: string) => {
    const v = values[k.toLowerCase()];
    if (!v) missing.push(k.toLowerCase());
    return v;
  });
  return { text, missing: [...new Set(missing)] };
}

// ---------- CSV ----------
export const importFields = ["name", "niche", "city", "telegram", "instagram", "phone", "email", "site", "note"] as const;
export const fieldNames: Record<(typeof importFields)[number], string> = {
  name: "Название", niche: "Ниша", city: "Город", telegram: "Telegram", instagram: "Instagram", phone: "Телефон", email: "Email", site: "Сайт", note: "Заметка",
};
const aliases: [RegExp, (typeof importFields)[number]][] = [
  [/^(назв|компан|name|company)/i, "name"], [/^(ниш|ніш|катег|сфер|niche|categ)/i, "niche"], [/^(гор|міст|city)/i, "city"], [/^(telegram|телегр|tg)/i, "telegram"],
  [/^(insta|инста|інста|директ|direct)/i, "instagram"], [/^(тел|viber|вайб|phone|номер)/i, "phone"], [/^(e-?mail|почт|пошт)/i, "email"], [/^(сайт|site|web|url)/i, "site"], [/^(замет|нотат|note|комм)/i, "note"],
];
export function parseTable(source: string) {
  const text = source.replace(/^\uFEFF/, ""), head = text.split(/\r?\n/, 1)[0];
  const mark = ["\t", ";", ","].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows: string[][] = [[]];
  let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (ch === '"' && !cell) quoted = true;
    else if (ch === mark || ch === "\n") {
      rows.at(-1)!.push(cell.trim());
      cell = "";
      if (ch === "\n") rows.push([]);
    } else if (ch !== "\r") cell += ch;
  }
  rows.at(-1)!.push(cell.trim());
  const keys = rows[0].map((h) => aliases.find(([re]) => re.test(h))?.[1]);
  if (!keys.includes("name")) return null;
  return rows.slice(1).filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(keys.flatMap((k, i) => (k && r[i] ? [[k, r[i]]] : []))) as Partial<Record<(typeof importFields)[number], string>>);
}
/** Точка с запятой и BOM: так файл сразу верно открывает Excel. */
export const toTable = (list: Company[]) => "\uFEFF" + [
  [...importFields.map((k) => fieldNames[k]), "Этап", "Напомнить"],
  ...list.map((c) => [...importFields.map((k) => c[k]), companyStages[c.stage], c.next ?? ""]),
].map((r) => r.map((v) => `"${(/^[=@\t\r-]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
