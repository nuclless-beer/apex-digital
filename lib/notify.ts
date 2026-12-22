import { after } from "next/server";
/**
 * Уведомления команде в Telegram. Нужны две переменные:
 * TELEGRAM_BOT_TOKEN (от @BotFather) и TELEGRAM_CHAT_ID (чат или группа команды).
 * Без них сайт работает как обычно, просто ничего не отправляет.
 */
export const telegramReady = () =>
  !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID;

export async function telegram(text: string, button?: { text: string; url: string }) {
  if (!telegramReady()) return "Не заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID";
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: text.slice(0, 4000),
          link_preview_options: { is_disabled: true },
          ...(button && { reply_markup: { inline_keyboard: [[button]] } }),
        }),
      },
    );
    if (res.ok) return "";
    const reason = (await res.json().catch(() => null))?.description;
    return "Telegram ответил: " + (reason || res.status);
  } catch {
    return "Telegram не отвечает";
  }
}
/** Отправка после ответа клиенту: посетитель не ждёт Telegram. */
export function notify(text: string, button?: { text: string; url: string }) {
  if (!telegramReady()) return;
  after(async () => {
    const problem = await telegram(text, button);
    if (problem) console.error(problem);
  });
}
/** Ссылка, по которой можно сразу ответить клиенту. */
export function replyLink(via: string, contact: string) {
  if (via === "email") return "";
  const nick = contact.match(/^@?([a-zA-Z]\w{3,31})$/)?.[1];
  if (nick) return "https://t.me/" + nick;
  const phone = contact.replace(/[^\d+]/g, "");
  return via === "telegram" && /^\+\d{9,15}$/.test(phone) ? "https://t.me/" + phone : "";
}
