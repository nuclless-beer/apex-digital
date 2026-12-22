import { database, current, digest, siteUrl } from "../../lib/server";
import { dictionaries } from "../../lib/texts";
import { editable, isLocale } from "../../lib/i18n";
import { notify, replyLink, telegram } from "../../lib/notify";
import { companies, Refusal } from "../../lib/companies-api";
import { cookies } from "next/headers";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";

const derive = promisify(scrypt);
async function verify(pass: string, hash: string) {
  const [salt, key] = hash.split(":");
  return timingSafeEqual(Buffer.from(key, "hex"), (await derive(pass, salt, 64)) as Buffer);
}
async function hash(pass: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + ((await derive(pass, salt, 64)) as Buffer).toString("hex");
}
const short = z.string().trim().min(1).max(150),
  line = z.string().trim().max(150).default(""),
  body = z.string().trim().min(1).max(5000),
  text = z.string().trim().max(5000).default(""),
  email = z.email().max(254),
  link = z.url({ protocol: /^https?$/ }).max(500).or(z.literal("")),
  price = z.coerce.number().int().min(0).max(10_000_000),
  range = z.string().trim().regex(/^(\d{1,3}([–-]\d{1,3})?)?$/),
  login = z.string().regex(/^[a-zA-Z0-9_.-]{3,40}$/),
  password = z.string().min(12).max(128);
const nick = /^@?[a-zA-Z]\w{3,31}$/;
const isPhone = (v: string) => /^[+\d][\d\s()-]{8,24}$/.test(v) && v.replace(/\D/g, "").length >= 9;
const schemas = {
  projects: z.object({
    title: short, titleRu: line, titleEn: line, type: z.enum(["site", "telegram", "discord", "other"]),
    uk: body, ru: text, en: text, price, days: range, url: link,
    image: z.uuid().or(z.string().regex(/^\/work\/[\w-]+\.webp$/)).or(z.literal("")),
    featured: z.literal("on").optional(),
  }),
  options: z.object({ group: z.enum(["base", "extra"]), uk: short, ru: line, en: line, price, days: range }),
  reviews: z.object({ title: short, body }),
  templates: z.object({ title: short, body: z.string().trim().min(1).max(1500) }),
  settings: z.object({
    name: short,
    email: email.or(z.literal("")),
    telegram: z.string().trim().regex(nick).transform((v) => v.replace("@", "")).or(z.literal("")),
    phone: z.string().trim().refine(isPhone).or(z.literal("")),
    prices: z.literal("on").optional().transform(Boolean),
  }),
};
const lead = z.object({
  name: short, via: z.enum(["telegram", "phone", "email"]), contact: short,
  body: text, summary: z.string().trim().max(600).default(""),
  source: z.enum(["home", "estimate", "template"]).default("home"),
});
const stages = dictionaries.ru.app.stages;
const leadStages = 4;

async function allowed(db: ReturnType<typeof database>, key: string, max: number) {
  const [r] =
    await db`insert into limits values(${key},1,now()+interval '10 minutes') on conflict(key) do update set n=case when limits.until_at<now() then 1 else limits.n+1 end,until_at=case when limits.until_at<now() then excluded.until_at else limits.until_at end returning n`;
  return r.n <= max;
}

export async function POST(req: Request) {
  let e = dictionaries.uk.errors;
  const fail = (error = e.form, status = 400) => Response.json({ error }, { status });
  const ok = (more = {}) => Response.json({ ok: true, ...more });
  try {
    const worker = process.env.APEX_RUNTIME === "cloudflare";
    const origin = worker ? await siteUrl() : process.env.SITE_URL || new URL(req.url).origin;
    if (req.headers.get("origin") !== origin || req.headers.get("x-apex") !== "1") return fail(e.access, 403);
    if (Number(req.headers.get("content-length") || Infinity) > 5_500_000) return fail(e.file);
    const db = database();
    const f = await req.formData(),
      v: any = Object.fromEntries(f),
      op = String(v.op), kind = String(v.kind), id = Number(v.id) || 0;
    if (isLocale(v.locale)) e = dictionaries[v.locale].errors;
    const ip = digest(
      worker ? req.headers.get("cf-connecting-ip") || "unknown"
        : process.env.TRUST_PROXY === "1" ? req.headers.get("x-real-ip") || "local" : "local",
    );
    if (["login", "contact", "view", "register"].includes(op) && !(await allowed(db, op + ip, op === "view" ? 120 : 12)))
      return fail(e.many, 429);

    if (op === "view") {
      await db`insert into traffic default values on conflict(day) do update set views=traffic.views+1`;
      return ok();
    }
    if (op === "contact") {
      if (v.website) return ok(); // поле-ловушка: человек его не видит
      const d = lead.parse(v);
      const good = d.via === "email" ? email.safeParse(d.contact).success
        : d.via === "phone" ? isPhone(d.contact) : nick.test(d.contact) || isPhone(d.contact);
      if (!good) return fail(e.contact);
      await db`insert into records(kind,data) values('leads',${db.json({ ...d, stage: 0, locale: isLocale(v.locale) ? v.locale : "uk" })})`;
      const url = replyLink(d.via, d.contact);
      notify(
        [`Новая заявка: ${d.name}`, d.summary, d.body, `Ответить (${d.via}): ${d.contact}`].filter(Boolean).join("\n\n"),
        url ? { text: "Написать клиенту", url } : { text: "Открыть заявки", url: origin + "/admin?tab=leads" },
      );
      return ok();
    }

    const jar = await cookies();
    if (op === "register") {
      const name = login.parse(v.login), h = await hash(password.parse(v.password));
      const [created] =
        await db`insert into users(login,password,role,contact) values(${name},${h},'client',${short.parse(v.contact)}) on conflict(login) do nothing returning id`;
      return created ? ok() : fail(e.taken);
    }
    if (op === "login") {
      const [u] = await db`select * from users where login=${login.parse(v.login)}`;
      const valid = await verify(z.string().max(128).parse(v.password), u?.password || "dummy:" + "00".repeat(64));
      if (!u || !valid) return fail(e.login, 401);
      const token = randomBytes(32).toString("hex");
      await db`delete from sessions where expires<=now()`;
      // Приложение хранит вход в защищённом хранилище телефона, поэтому держит его дольше браузера.
      const hours = v.app === "1" ? 720 : 8;
      await db`insert into sessions select ${digest(token)},id,now()+${hours}*interval '1 hour' from users where id=${u.id} and password=${u.password}`;
      jar.set("sid", token, { httpOnly: true, sameSite: "strict", secure: origin.startsWith("https:"), path: "/", maxAge: hours * 3600 });
      return ok({ role: u.role });
    }
    const me = await current(db);
    if (!me) return fail(e.session, 401);
    if (op === "logout" || op === "password") {
      if (op === "password") {
        const [u] = await db`select password from users where id=${me.id}`;
        if (!(await verify(String(v.old), u.password))) return fail(e.old);
        const h = await hash(password.parse(v.password));
        await db.begin(async (q) => {
          await q`update users set password=${h} where id=${me.id}`;
          await q`delete from sessions where uid=${me.id}`;
        });
      } else await db`delete from sessions where token=${digest(jar.get("sid")!.value)}`;
      jar.delete("sid");
      return ok();
    }

    const owner = me.role === "owner";
    if (kind === "orders" && ["owner", "client"].includes(me.role)) {
      if (op === "read") {
        const last = z.coerce.number().int().positive().parse(v.last);
        await db`insert into receipts(uid,oid,last_id) select ${me.id},o.id,m.id from orders o join messages m on m.oid=o.id where o.id=${id} and m.id=${last} and (o.client=${me.id} or ${owner}) on conflict(uid,oid) do update set last_id=greatest(receipts.last_id,excluded.last_id)`;
        return ok();
      }
      if (!(await allowed(db, "orders:" + me.id, 60))) return fail(e.many, 429);
      // Приложение язык не передаёт: сообщения клиенту тогда идут на основном языке сайта.
      const t = dictionaries[isLocale(v.locale) ? v.locale : "uk"].app;
      const open = { text: "Открыть кабинет", url: origin + "/account" };
      if (op === "order" && me.role === "client") {
        const title = short.parse(v.title), content = body.parse(v.content);
        const [o] =
          await db`with saved as (insert into orders(client,title) values(${me.id},${title}) returning id) insert into messages(oid,author,content) select id,${me.id},${content} from saved returning oid`;
        notify(`Новый проект от ${me.login}: ${title}\n\n${content}`, open);
        return Response.json({ id: o.oid });
      }
      if (op === "stage" && owner) {
        const stage = z.coerce.number().int().min(0).max(4).parse(v.stage);
        // Клиент видит смену этапа прямо в переписке.
        const note = stage === 4 ? t.finishedNote : t.stageNote + t.stages[stage];
        const [o] =
          await db`with done as (update orders set stage=${stage} where id=${id} and stage<>${stage} returning id) insert into messages(oid,author,content) select id,${me.id},${note} from done returning id`;
        return o ? ok() : fail(e.save);
      }
      if (op === "setup" && owner) {
        const d = z.object({ preview: link, price: line, approval: line, tasks: z.string().max(3000) }).parse(v);
        const [o] = await db`select meta from orders where id=${id}`;
        if (!o) return fail(e.missing, 404);
        const names = [...new Set(d.tasks.split("\n").map((x) => x.trim().slice(0, 200)).filter(Boolean))].slice(0, 30);
        const meta = {
          preview: d.preview, price: d.price,
          // Новый текст согласования сбрасывает прошлый ответ клиента.
          approval: d.approval && (o.meta.approval?.title === d.approval ? o.meta.approval : { title: d.approval, state: "wait" }),
          tasks: names.map((title) => ({ title, done: !!o.meta.tasks?.find((x: any) => x.title === title)?.done })),
        };
        await db`update orders set meta=${db.json(meta)} where id=${id}`;
        return ok();
      }
      if (["approve", "changes"].includes(op) && me.role === "client") {
        const state = op === "approve" ? "yes" : "no";
        const [o] =
          await db`update orders set meta=jsonb_set(meta,'{approval,state}',${db.json(state)}) where id=${id} and client=${me.id} and meta->'approval'->>'state'='wait' returning title,meta`;
        if (!o) return fail(e.missing, 404);
        notify(`${o.title}: клиент ${state === "yes" ? "согласовал" : "просит правки"}\n\n${o.meta.approval.title}`, open);
        return ok();
      }
      if (op === "task" && me.role === "client") {
        const n = z.coerce.number().int().min(0).max(29).parse(v.task);
        const [o] =
          await db`update orders set meta=jsonb_set(meta,array['tasks',${String(n)},'done'],${db.json(v.done === "1")}) where id=${id} and client=${me.id} and meta->'tasks'->${n}::int is not null returning id`;
        return o ? ok() : fail(e.missing, 404);
      }
      if (op !== "message") return fail(e.access, 403);
      const file = f.get("file");
      let bytes: Buffer | null = null, name: string | null = null;
      if (file instanceof File && file.size) {
        const fine = z.string().max(150).regex(/^[^\/\\\x00-\x1f]+\.(png|jpe?g|webp|pdf|txt)$/i).safeParse(file.name);
        if (file.size > 5 * 1024 * 1024 || !fine.success) return fail(e.file);
        name = fine.data;
        bytes = Buffer.from(await file.arrayBuffer());
      }
      const content = z.string().trim().max(5000).parse(v.content);
      if (!content && !bytes) return fail(e.empty);
      const [sent] =
        await db`insert into messages(oid,author,content,filename,attachment) select id,${me.id},${content},${name},${bytes} from orders where id=${id} and (client=${me.id} or ${owner}) returning id`;
      if (!sent) return fail(e.missing, 404);
      if (!owner) {
        // Клиент написал в завершённый заказ: возвращаем его в работу, чтобы вопрос не потерялся.
        const [again] = await db`update orders set stage=2 where id=${id} and stage=4 returning id`;
        notify(`Сообщение от ${me.login}, проект № ${id}${again ? " (снова в работе)" : ""}\n\n${content || name}`, open);
      }
      return ok();
    }

    // Дальше только команда.
    e = dictionaries.ru.errors;
    if (me.role === "client") return fail(e.access, 403);
    if (!owner && !["projects", "reviews", "options"].includes(kind)) return fail(e.access, 403);
    if (kind === "companies") {
      try {
        return ok(await companies(db, me as any, op, id, v, origin, hash));
      } catch (x) {
        if (x instanceof Refusal) return fail(x.message);
        throw x;
      }
    }
    if (op === "upload" && kind === "projects") {
      const file = f.get("file");
      if (!(file instanceof File) || file.size > 5242880) return fail(e.file);
      const b: Buffer = Buffer.from(await file.arrayBuffer());
      let mime = "image/webp";
      if (file.type === "application/pdf" && b.subarray(0, 5).toString() === "%PDF-") mime = file.type;
      else if (b.length > 32 && b.toString("hex", 0, 8) === "89504e470d0a1a0a" && b.toString("ascii", 12, 16) === "IHDR") mime = "image/png";
      else if (b.length > 16 && b.toString("hex", 0, 3) === "ffd8ff" && b.toString("hex", b.length - 2) === "ffd9") mime = "image/jpeg";
      else if (
        b.length < 20 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP" ||
        !["VP8 ", "VP8L", "VP8X"].includes(b.toString("ascii", 12, 16)) || b.readUInt32LE(4) + 8 !== b.length
      ) return fail("Нужен JPG, PNG, WebP или PDF");
      const [row] = await db`insert into files(name,mime,body) values(${file.name.slice(0, 150)},${mime},${b}) returning id`;
      return Response.json(row);
    }
    if (kind === "users") {
      if (op === "create")
        await db`insert into users(login,password,role) values(${login.parse(v.login)},${await hash(password.parse(v.password))},'editor')`;
      else if (op === "reset") {
        const fresh = randomBytes(12).toString("base64url");
        const h = await hash(fresh);
        const [u] = await db`update users set password=${h} where id=${id} and role<>'owner' returning login`;
        if (!u) return fail(e.access, 403);
        await db`delete from sessions where uid=${id}`;
        return ok({ show: `Временный пароль для ${u.login}: ${fresh}\n\nПередайте его лично. Он показан один раз.` });
      } else if (op === "revoke") await db`delete from sessions where uid=${id}`;
      else if (op === "delete") await db`delete from users where id=${id} and role='editor'`;
      else if (op === "rename") await db`update users set login=${login.parse(v.login)} where id=${id}`;
      else return fail();
    } else if (kind === "files" && op === "delete") {
      const key = z.uuid().parse(v.file);
      if (!(await db`delete from files where id=${key} and not exists(select from records where data->>'image'=${key}) returning id`).length)
        return fail("Файл используется в работе");
    } else if (kind === "settings" && op === "test") {
      const problem = await telegram("Проверка связи: уведомления Apex Digital работают.");
      return problem ? fail(problem) : ok({ show: "Сообщение отправлено, проверьте Telegram." });
    } else if (kind === "settings" && op === "texts") {
      if (!isLocale(v.lang)) return fail();
      const own = Object.fromEntries(editable.map((k) => [k, text.parse(v[k])]).filter(([, x]) => x));
      await db`update records set data=jsonb_set(data,'{texts}',coalesce(data->'texts','{}')||${db.json({ [v.lang]: own })}) where kind='settings'`;
    } else if (kind === "leads" && op === "stage") {
      const stage = z.coerce.number().int().min(0).max(leadStages - 1).parse(v.stage);
      await db`update records set data=data||${db.json({ stage })} where id=${id} and kind='leads'`;
    } else if (kind === "leads" && op === "delete") {
      await db`delete from records where id=${id} and kind='leads'`;
    } else if (!Object.hasOwn(schemas, kind)) return fail();
    else if (op === "delete" && kind !== "settings") await db`delete from records where id=${id} and kind=${kind}`;
    else if (op === "save") {
      const data: any = schemas[kind as keyof typeof schemas].parse(v);
      if (data.image && !data.image.startsWith("/") &&
        !(await db`select from files where id=${data.image} and mime in ('image/webp','image/png','image/jpeg')`).length)
        return fail("Загрузите обложку");
      if (kind === "settings") await db`update records set data=data||${db.json(data)} where kind='settings'`;
      else if (id) await db`update records set data=${db.json(data)} where id=${id} and kind=${kind}`;
      else await db`insert into records(kind,data) values(${kind},${db.json(data)})`;
    } else return fail();
    return ok();
  } catch (error) {
    if (!(error instanceof z.ZodError)) console.error(error);
    return fail(error instanceof z.ZodError ? e.form : e.save);
  }
}
