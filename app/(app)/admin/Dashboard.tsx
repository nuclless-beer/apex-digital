"use client";
import { useEffect, useState } from "react";
import { Logo } from "@/components/site/header";
import { send } from "@/components/site/send";
import { editable, locales } from "@/lib/i18n";
import Companies from "./Companies";
import { replies, sources, textNames } from "./labels";

const tabs: Record<string, string> = {
  leads: "Заявки", companies: "Компании", templates: "Шаблоны сообщений", projects: "Работы и шаблоны", options: "Калькулятор", reviews: "Отзывы", texts: "Тексты",
  settings: "Контакты и цены", files: "Файлы", stats: "Статистика", users: "Пользователи", password: "Пароль",
};
const forEditor = ["projects", "options", "reviews", "files", "password"];
const columns = ["Новые", "Смета", "В работе", "Завершены"];
const types = { site: "Сайт", telegram: "Telegram", discord: "Discord", other: "Другое" };
const groups = { base: "Основа (что делаем)", extra: "Дополнение (что добавить)" };
type Field = { name: string; label: string; type?: string; required?: boolean; hint?: string; options?: Record<string, string>; wide?: boolean; max?: number };

export default function Dashboard({ me, records = [], files = [], users = [], stats = [], bot, now }: any) {
  const owner = me?.role === "owner";
  const allowed = Object.keys(tabs).filter((k) => owner || forEditor.includes(k));
  const [tab, set] = useState(allowed[0]), [busy, wait] = useState(false), [lang, setLang] = useState("uk");
  useEffect(() => {
    const k = new URLSearchParams(location.search).get("tab");
    if (k && allowed.includes(k)) set(k);
  }, [owner]);
  async function act(op: string, id = 0, data = new FormData(), kind = tab) {
    if (op === "delete" && !confirm("Удалить безвозвратно?")) return;
    if (op === "reset" && !confirm("Старый пароль перестанет работать. Выдать новый?")) return;
    wait(true);
    if (op === "upload") {
      const file = data.get("file");
      try {
        if (!(file instanceof File) || file.size > 5242880) throw Error();
        if (file.type !== "application/pdf") {
          if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw Error();
          const image = await createImageBitmap(file);
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
          image.close();
          const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.88));
          if (blob && blob.type === "image/webp" && blob.size <= 5242880)
            data.set("file", blob, file.name.replace(/\.[^.]+$/, "") + ".webp");
        }
      } catch {
        wait(false);
        return alert("Выберите JPG, PNG, WebP или PDF до 5 МБ.");
      }
    }
    const r = await send(data, op, { kind, id, locale: "ru" }, "Нет связи. Проверьте интернет и повторите.");
    wait(false);
    if (r.error) return alert(r.error);
    if (r.show) alert(r.show);
    if (op !== "test") location.reload();
  }
  const images = Object.fromEntries([
    ["", "Без картинки"],
    ...[...new Set(records.filter((r: any) => r.kind === "projects" && r.data.image?.startsWith("/")).map((r: any) => r.data.image))].map((x: any) => [x, x.replace("/work/", "Из проекта: ")]),
    ...files.filter((x: any) => x.mime.startsWith("image/")).map((x: any) => [x.id, x.name]),
  ]);
  const fields: Record<string, Field[]> = {
    login: [{ name: "login", label: "Логин" }, { name: "password", label: "Пароль", type: "password" }],
    projects: [
      { name: "title", label: "Название" }, { name: "type", label: "Тип", options: types },
      { name: "titleRu", label: "Название на русском", required: false, hint: "Пусто — как основное" }, { name: "titleEn", label: "Название на английском", required: false, hint: "Пусто — как основное" },
      { name: "uk", label: "Описание на украинском", type: "area" }, { name: "ru", label: "Описание на русском", type: "area", required: false }, { name: "en", label: "Описание на английском", type: "area", required: false },
      { name: "price", label: "Цена от, ₴", type: "number", hint: "0 — не показывать" }, { name: "days", label: "Срок в днях", required: false, hint: "Например 3–5" },
      { name: "url", label: "Ссылка на демо", type: "url", required: false }, { name: "image", label: "Обложка из «Файлов»", options: images },
      { name: "featured", label: "Показывать крупно сверху", type: "checkbox" },
    ],
    options: [
      { name: "group", label: "Где показывать", options: groups }, { name: "uk", label: "Название на украинском" },
      { name: "ru", label: "На русском", required: false }, { name: "en", label: "На английском", required: false },
      { name: "price", label: "Цена, ₴", type: "number", hint: "0 — «оценим отдельно»" }, { name: "days", label: "Срок в днях", required: false, hint: "Например 5–10" },
    ],
    templates: [{ name: "title", label: "Название", wide: true }, { name: "body", label: "Текст", type: "area", hint: "{компания}, {ниша} и {город} подставятся из карточки" }],
    reviews: [{ name: "title", label: "Автор отзыва" }, { name: "body", label: "Текст", type: "area" }],
    settings: [
      { name: "name", label: "Название компании" }, { name: "telegram", label: "Telegram для клиентов", required: false, hint: "Ник без ссылки, например apexdigital" },
      { name: "phone", label: "Телефон", required: false }, { name: "email", label: "Email", type: "email", required: false },
      { name: "prices", label: "Показывать цены на сайте", type: "checkbox" },
    ],
    users: [{ name: "login", label: "Логин", hint: "3–40 символов: латиница, цифры, точка, дефис, _" }, { name: "password", label: "Пароль", type: "password", hint: "От 12 символов" }],
    password: [{ name: "old", label: "Текущий пароль", type: "password" }, { name: "password", label: "Новый пароль", type: "password", hint: "От 12 символов" }],
    files: [{ name: "file", label: "JPG, PNG, WebP или PDF до 5 МБ", type: "file", wide: true }],
  };
  const form = (op: string, list: Field[], caption: string, row: any = {}, kind = tab) => (
    <form key={kind + op + (row.id || 0)} className="editor" onSubmit={(e) => { e.preventDefault(); act(op, row.id, new FormData(e.currentTarget), kind); }}>
      {list.map((f) => {
        const value = row.data?.[f.name] ?? row[f.name];
        const required = f.required !== false;
        if (f.type === "checkbox")
          return <label key={f.name} className="tick"><input type="checkbox" name={f.name} defaultChecked={f.name === "prices" ? value !== false : !!value} />{f.label}</label>;
        return (
          <label key={f.name} className={f.type === "area" || f.wide ? "wide" : undefined}>{f.label}
            {f.options
              ? <select name={f.name} defaultValue={value}>{Object.entries(f.options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              : f.type === "area"
                ? <textarea name={f.name} rows={3} defaultValue={value ?? (f.name === "uk" ? row.data?.body : "")} required={required} maxLength={5000} />
                : <input name={f.name} type={f.type || "text"} min={f.type === "number" ? 0 : undefined} defaultValue={f.type === "file" ? undefined : value ?? (f.type === "number" ? 0 : "")} required={required} maxLength={f.type === "url" ? 500 : 150} />}
            {f.hint && <small>{f.hint}</small>}
          </label>
        );
      })}
      <div className="wide"><button className="btn blue" disabled={busy}>{caption}</button></div>
    </form>
  );
  if (!me)
    return (
      <div className="desk">
        <div className="deskbar"><Logo /><a href="/account">Кабинет клиента</a></div>
        <div className="gate box"><h1>Вход для команды</h1>{form("login", fields.login, "Войти", {}, "users")}</div>
      </div>
    );
  const items = records.filter((r: any) => r.kind === tab);
  const leads = records.filter((r: any) => r.kind === "leads");
  const settings = records.find((r: any) => r.kind === "settings");
  const month = leads.filter((r: any) => now - Date.parse(r.created) < 30 * 864e5);
  const counts = Object.entries(sources).map(([k, label]) => [label, month.filter((r: any) => (r.data.source || "home") === k).length] as [string, number]);
  const top = Math.max(1, ...counts.map(([, n]) => n));
  function waited(created: string) {
    const h = Math.floor((now - Date.parse(created)) / 36e5);
    return h < 1 ? "меньше часа" : h < 48 ? h + " ч" : Math.floor(h / 24) + " дн.";
  }
  const lead = ({ id, data: d, created }: any) => {
    const via = d.via || "email", contact = d.contact || d.email, stage = d.stage || 0;
    const url = replies(via, contact);
    return (
      <article className="lead-card" key={id}>
        <strong>{d.name}</strong>
        {d.summary && <p>{d.summary}</p>}
        {d.body && <p>{d.body}</p>}
        {(d.company || d.budget) && <p>{[d.company, d.budget].filter(Boolean).join(", ")}</p>}
        <p>{url ? <a href={url} target="_blank" rel="noopener">{contact}</a> : contact}</p>
        <p className={!stage && now - Date.parse(created) > 3 * 36e5 ? "late" : "muted"}>
          {stage ? new Date(created).toLocaleDateString("ru") : "Ждёт " + waited(created)}
        </p>
        <select aria-label="Этап заявки" value={stage} disabled={busy} onChange={(e) => { const f = new FormData(); f.set("stage", e.target.value); act("stage", id, f, "leads"); }}>
          {columns.map((c, i) => <option key={c} value={i}>{c}</option>)}
        </select>
        <div>
          <button className="danger" disabled={busy} onClick={() => act("delete", id, undefined, "leads")}>Удалить</button>
        </div>
      </article>
    );
  };
  return (
    <div className="desk">
      <div className="deskbar">
        <Logo />
        {owner && <a href="/account">Проекты и чат</a>}
        <span>{me.login}</span>
        <button disabled={busy} onClick={() => act("logout")}>Выйти</button>
      </div>
      <div className="wrap">
        <div className="tabs" role="group" aria-label="Разделы">
          {allowed.map((k) => (
            <button key={k} aria-pressed={k === tab} onClick={() => { set(k); history.replaceState(null, "", "?tab=" + k); }}>
              {tabs[k]}{k === "leads" && leads.some((r: any) => !r.data.stage) && ` ${leads.filter((r: any) => !r.data.stage).length}`}
            </button>
          ))}
        </div>
        <div className="title"><h1>{tabs[tab]}</h1></div>
        {tab === "leads" && (
          <div className="board">
            {columns.map((c, i) => {
              const list = leads.filter((r: any) => (r.data.stage || 0) === i);
              return <section key={c}><h2>{c}<span>{list.length}</span></h2>{list.map(lead)}</section>;
            })}
          </div>
        )}
        {tab === "companies" && <Companies />}
        {tab === "stats" && (
          <div className="two">
            <div className="box">
              <h2>Откуда заявки за 30 дней</h2>
              <div className="bars">{counts.map(([label, n]) => [<span key={label}>{label}</span>, <i key={label + "i"} style={{ width: (n / top) * 100 + "%" }} />, <b key={label + "n"}>{n}</b>])}</div>
            </div>
            <div className="box">
              <h2>По дням</h2>
              <table style={{ width: "100%", marginTop: 14 }}>
                <thead><tr><th align="left">День</th><th align="right">Просмотры</th><th align="right">Заявки</th></tr></thead>
                <tbody>{stats.map((s: any) => <tr key={s.day}><td>{s.day}</td><td align="right">{s.views}</td><td align="right">{s.leads}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        )}
        {tab === "settings" && settings && (
          <div className="list">
            <div className="box">{form("save", fields.settings, "Сохранить", settings)}</div>
            <div className="box">
              <h2>Уведомления в Telegram</h2>
              <p className="muted">{bot
                ? "Подключены. Новые заявки, сообщения и решения клиентов приходят в ваш чат."
                : "Не подключены. Добавьте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID, как описано в README."}</p>
              {bot && <button className="btn blue" style={{ marginTop: 16 }} disabled={busy} onClick={() => act("test")}>Отправить проверку</button>}
            </div>
          </div>
        )}
        {tab === "texts" && settings && (
          <div className="box">
            <p className="muted">Пустое поле — стандартный текст сайта.</p>
            <div className="switch" style={{ maxWidth: 320, marginTop: 16 }}>
              {locales.map((l) => <button key={l.value} aria-pressed={lang === l.value} onClick={() => setLang(l.value)}>{l.label}</button>)}
            </div>
            <form key={lang} className="editor" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); f.set("lang", lang); act("texts", settings.id, f, "settings"); }}>
              {editable.map((k) => (
                <label key={k} className={k.endsWith("Text") ? "wide" : undefined}>{textNames[k]}
                  {k.endsWith("Text")
                    ? <textarea name={k} rows={2} defaultValue={settings.data.texts?.[lang]?.[k]} maxLength={5000} />
                    : <input name={k} defaultValue={settings.data.texts?.[lang]?.[k]} maxLength={150} />}
                </label>
              ))}
              <div className="wide"><button className="btn blue" disabled={busy}>Сохранить</button></div>
            </form>
          </div>
        )}
        {["projects", "options", "reviews", "templates"].includes(tab) && (
          <div className="list">
            <details className="box"><summary>Добавить</summary>{form("save", fields[tab], tab === "templates" ? "Добавить" : "Опубликовать")}</details>
            {items.map((r: any) => (
              <details className="box" key={r.id}>
                <summary>{r.data.title || r.data.uk}{r.data.price > 0 && `, от ${r.data.price} ₴`}</summary>
                {form("save", fields[tab], "Сохранить", r)}
                <button className="danger" disabled={busy} onClick={() => act("delete", r.id)}>Удалить</button>
              </details>
            ))}
          </div>
        )}
        {tab === "files" && (
          <div className="list">
            <div className="box">{form("upload", fields.files, "Загрузить", {}, "projects")}</div>
            {files.map((x: any) => (
              <div className="box line" key={x.id}>
                <a href={"/media/" + x.id} target="_blank">{x.name}</a>
                {x.mime.startsWith("image/") && <img src={"/media/" + x.id} alt="" />}
                {owner && <button className="danger" onClick={() => { const f = new FormData(); f.set("file", x.id); act("delete", 0, f); }}>Удалить</button>}
              </div>
            ))}
          </div>
        )}
        {tab === "users" && (
          <div className="list">
            {users.map((u: any) => (
              <details className="box" key={u.id}>
                <summary>{u.login}, {u.role === "owner" ? "владелец" : u.role === "client" ? "клиент" : "редактор"}{u.contact && `, ${u.contact}`}</summary>
                {form("rename", [fields.users[0]], "Изменить логин", u)}
                <div className="line" style={{ marginTop: 16 }}>
                  <span className="muted">Открытых сессий: {u.active}</span>
                  <button className="btn" disabled={busy} onClick={() => act("revoke", u.id)}>Завершить сессии</button>
                  {u.role !== "owner" && <button className="btn" disabled={busy} onClick={() => act("reset", u.id)}>Выдать новый пароль</button>}
                  {u.role === "editor" && <button className="danger" disabled={busy} onClick={() => act("delete", u.id)}>Удалить</button>}
                </div>
              </details>
            ))}
            <details className="box"><summary>Добавить редактора</summary>{form("create", fields.users, "Создать")}</details>
          </div>
        )}
        {tab === "password" && <div className="box">{form("password", fields.password, "Сменить пароль и выйти")}</div>}
      </div>
    </div>
  );
}
