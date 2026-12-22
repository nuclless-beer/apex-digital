export const sources: Record<string, string> = { home: "Главная", estimate: "Калькулятор", template: "Шаблоны" };
export const textNames: Record<string, string> = {
  status: "Статус на первом экране", heroTitle: "Главный заголовок", heroText: "Текст под заголовком",
  aboutTitle: "О компании, заголовок", aboutText: "О компании, текст", siteText: "Плитка «Сайты»", botText: "Плитка «Боты»",
  cabinetText: "Плитка «Кабинеты»", designText: "Плитка «Дизайн»", contactTitle: "Контакты, заголовок", contactText: "Контакты, текст",
};
/** Ссылка для ответа клиенту: Telegram, звонок или письмо. */
export function replies(via: string, contact: string) {
  if (via === "email") return "mailto:" + contact;
  const phone = contact.replace(/[^\d+]/g, "");
  if (via === "phone") return "tel:" + phone;
  const nick = contact.match(/^@?([a-zA-Z]\w{3,31})$/)?.[1];
  return nick ? "https://t.me/" + nick : phone.startsWith("+") ? "https://t.me/" + phone : "";
}
