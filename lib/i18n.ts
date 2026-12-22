import type { Dictionary } from "./texts";
export type { Dictionary };
export type Locale = "uk" | "ru" | "en";
export const locales: { value: Locale; label: string; name: string }[] = [
  { value: "uk", label: "UA", name: "Українська" },
  { value: "ru", label: "RU", name: "Русский" },
  { value: "en", label: "EN", name: "English" },
];
export function isLocale(value: unknown): value is Locale {
  return value === "ru" || value === "uk" || value === "en";
}
/** Украинская версия живёт в корне, остальные под /ru и /en. */
export const path = (locale: Locale, to = "") =>
  (locale === "uk" ? "" : "/" + locale) + to || "/";

/** Тексты, которые владелец может переписать в /admin → «Тексты». */
export const editable = [
  "status", "heroTitle", "heroText", "aboutTitle", "aboutText",
  "siteText", "botText", "cabinetText", "designText", "contactTitle", "contactText",
] as const;

export const money = (n: number) =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + "\u00a0₴";
/** «3–5 днів», «1–2 дні», «21 день»: слово зависит от последнего числа. В английском форм две. */
export function days(range: string, t: Dictionary) {
  const n = Number(range.match(/\d+(?!.*\d)/)?.[0] || 0);
  if (!n) return range;
  const [one, few, many] = t.workDays;
  const ten = n % 10, hundred = n % 100;
  const word = few === many ? (n === 1 ? one : many) : ten === 1 && hundred !== 11 ? one : ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14) ? few : many;
  return range + "\u00a0" + word;
}
