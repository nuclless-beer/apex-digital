import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { database } from "./server";
import { channels, CLIENT, companyStages, importFields, instagramOf, phoneOf, REFUSED, siteOf, telegramOf } from "./companies";

type Db = ReturnType<typeof database>;
/** Понятная человеку причина отказа. */
export class Refusal extends Error {}
const line = (label: string) => z.string().trim().max(150, `${label}: не длиннее 150 символов`).default("");
const via = (label: string, read: (v: string) => string | null, hint: string) =>
  z.string().max(500).default("").transform((v, ctx) => {
    const got = read(v);
    if (got === null) ctx.addIssue({ code: "custom", message: `${label}: ${hint}` });
    return got ?? "";
  });
const card = z.object({
  name: z.string().trim().min(1, "Укажите название").max(150, "Название: не длиннее 150 символов"),
  niche: line("Ниша"), city: line("Город"),
  telegram: via("Telegram", telegramOf, "нужен ник, ссылка или номер"),
  instagram: via("Instagram", instagramOf, "нужен ник или ссылка на профиль"),
  phone: via("Телефон", phoneOf, "нужен номер, например 067 123 45 67"),
  email: z.string().trim().max(254).default("").refine((v) => !v || z.email().safeParse(v).success, "Email: проверьте адрес").transform((v) => v.toLowerCase()),
  site: via("Сайт", siteOf, "проверьте адрес"),
  note: z.string().trim().max(2000, "Заметка: не длиннее 2000 символов").default(""),
});
function check(raw: unknown) {
  const r = card.safeParse(raw);
  if (!r.success) throw new Refusal(r.error.issues[0].message);
  return r.data;
}
type Card = z.infer<typeof card>;
/** Одну компанию нельзя завести дважды: иначе ей напишут два человека. */
async function twin(db: Db, c: Card, id = 0) {
  const [same] = await db`select name from companies where id<>${id} and (
    (${c.telegram}<>'' and lower(telegram)=lower(${c.telegram})) or (${c.instagram}<>'' and instagram=${c.instagram})
    or (${c.phone}<>'' and phone=${c.phone}) or (${c.email}<>'' and email=${c.email})) limit 1`;
  return same?.name as string | undefined;
}
const add = (db: Db, c: Card, uid: number) =>
  db`insert into companies(name,niche,city,telegram,instagram,phone,email,site,note,owner) values(${c.name},${c.niche},${c.city},${c.telegram},${c.instagram},${c.phone},${c.email},${c.site},${c.note},${uid}) returning id`;

export async function companies(db: Db, me: { id: number }, op: string, id: number, v: any, origin: string, hash: (p: string) => Promise<string>) {
  if (op === "import") {
    let rows: unknown;
    try { rows = JSON.parse(String(v.rows)); } catch { throw new Refusal("Не удалось прочитать таблицу"); }
    if (!Array.isArray(rows) || !rows.length || rows.length > 500) throw new Refusal("За один раз можно добавить от 1 до 500 компаний");
    // Все контакты читаем одним запросом: по запросу на строку для облачной базы слишком медленно.
    const keys = (c: Card) => [c.telegram && "t:" + c.telegram.toLowerCase(), c.instagram && "i:" + c.instagram, c.phone && "p:" + c.phone, c.email && "e:" + c.email].filter(Boolean) as string[];
    const known = new Map<string, string>();
    for (const c of (await db`select name,telegram,instagram,phone,email from companies`) as any) for (const k of keys(c)) known.set(k, c.name);
    const good: (Card & { owner: number })[] = [], skipped: string[] = [];
    for (const [i, raw] of rows.entries()) {
      const row = Object.fromEntries(importFields.map((k) => [k, String((raw as any)?.[k] ?? "")]));
      try {
        const c = check(row), same = keys(c).map((k) => known.get(k)).find(Boolean);
        if (same) throw new Refusal("уже есть, " + same);
        for (const k of keys(c)) known.set(k, c.name);
        good.push({ ...c, owner: me.id });
      } catch (e) {
        if (!(e instanceof Refusal)) throw e;
        skipped.push(`${i + 2}. ${row.name || "Без названия"}: ${e.message}`);
      }
    }
    if (good.length) await db`insert into companies ${db(good)}`;
    const added = good.length;
    return { added, skipped };
  }
  if (op === "save") {
    const c = check(v), same = await twin(db, c, id);
    if (same) throw new Refusal(`Такой контакт уже есть у компании «${same}»`);
    if (!id) return { id: (await add(db, c, me.id))[0].id };
    const owner = Number(v.owner) || 0;
    const [r] = await db`update companies set name=${c.name},niche=${c.niche},city=${c.city},telegram=${c.telegram},instagram=${c.instagram},phone=${c.phone},email=${c.email},site=${c.site},note=${c.note},
      owner=coalesce((select id from users where id=${owner} and role='owner'),owner) where id=${id} returning id`;
    if (!r) throw new Refusal("Компания уже удалена");
    return { id };
  }
  const [c] = await db`select * from companies where id=${id}`;
  if (!c) throw new Refusal("Компания уже удалена");
  if (op === "stage") {
    const stage = z.coerce.number().int().min(0).max(companyStages.length - 1).parse(v.stage);
    // Клиенту и отказавшейся компании напоминание больше не нужно.
    await db`update companies set stage=${stage},next_at=case when ${stage >= CLIENT} then null else next_at end where id=${id}`;
  } else if (op === "next") {
    const day = z.iso.date().or(z.literal("")).parse(v.next);
    if (day && c.stage === REFUSED) throw new Refusal("Компания отказалась, напоминание не нужно");
    await db`update companies set next_at=${day || null} where id=${id}`;
  } else if (op === "touch") {
    if (c.stage === REFUSED) throw new Refusal("Компания отказалась. Писать ей больше не стоит");
    if (!Object.hasOwn(channels, v.channel)) throw new Refusal("Неизвестный канал");
    await db`with t as (insert into touches(cid,uid,channel) values(${id},${me.id},${v.channel}))
      update companies set stage=greatest(stage,1),owner=coalesce(owner,${me.id}),
        next_at=case when stage<=1 then (now() at time zone 'Europe/Kiev')::date+3 else next_at end where id=${id}`;
  } else if (op === "delete") {
    await db`delete from companies where id=${id}`;
  } else if (op === "order") {
    if (c.oid) throw new Refusal("Заказ для этой компании уже создан");
    const base = (c.telegram.startsWith("+") ? "" : c.telegram) || c.instagram || "client";
    const pass = randomBytes(12).toString("base64url"), secret = await hash(pass);
    const contact = (c.telegram && !c.telegram.startsWith("+") ? "@" + c.telegram : "") || c.phone || c.email || c.instagram || null;
    const done = await db.begin(async (q) => {
      let name = base.slice(0, 30).padEnd(3, "_");
      let [u] = await q`insert into users(login,password,role,contact) values(${name},${secret},'client',${contact}) on conflict(login) do nothing returning id`;
      if (!u) {
        name += "-" + id;
        [u] = await q`insert into users(login,password,role,contact) values(${name},${secret},'client',${contact}) on conflict(login) do nothing returning id`;
      }
      if (!u) throw new Refusal("Не удалось подобрать свободный логин");
      const [o] = await q`insert into orders(client,title) values(${u.id},${c.name}) returning id`;
      // Заметка о компании внутренняя, клиенту её не показываем.
      await q`insert into messages(oid,author,content) values(${o.id},${me.id},'Вітаємо! Тут зберігаються етапи, файли й переписка щодо вашого проєкту.')`;
      await q`update companies set stage=${CLIENT},next_at=null,oid=${o.id} where id=${id}`;
      return { name, oid: o.id as number };
    });
    return { oid: done.oid, invite: `Кабінет вашого проєкту: ${origin}/account\nЛогін: ${done.name}\nПароль: ${pass}` };
  } else throw new Refusal("Неизвестное действие");
  return {};
}
