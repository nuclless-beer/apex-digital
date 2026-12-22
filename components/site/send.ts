import type { Locale } from "@/lib/i18n";
/** Все действия сайта идут через /api. При обрыве связи вернёт понятный текст. */
export async function send(data: FormData, op: string, more: Record<string, string | number> = {}, offline = "") {
  data.set("op", op);
  for (const [k, v] of Object.entries(more)) data.set(k, String(v));
  try {
    const res = await fetch("/api", { method: "POST", headers: { "x-apex": "1" }, body: data });
    return await res.json();
  } catch {
    return { error: offline };
  }
}
export function saveLocale(value: Locale) {
  document.cookie = `apex_locale=${value}; path=/; max-age=31536000; samesite=lax`;
}
