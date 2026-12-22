"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { send } from "@/components/site/send";
import { channels, chatLinks, CLIENT, companyStages, fieldNames, fill, importFields, parseTable, REFUSED, toTable, type Company, type Template } from "@/lib/companies";

type Data = { companies: Company[]; templates: Template[]; team: { id: number; login: string }[]; me: number };
type Open = { kind: "edit"; row?: Company } | { kind: "write"; row: Company } | { kind: "import" } | { kind: "note"; title: string; text: string };
const today = () => new Date().toLocaleDateString("sv");
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv");
const short = (s: string) => new Date(s.length === 10 ? s + "T12:00" : s).toLocaleDateString("ru", { day: "numeric", month: "short" });
const due = (c: Company) => !!c.next && c.next <= today();
const sorts: Record<string, (a: Company, b: Company) => number> = {
  next: (a, b) => (a.next ?? "9").localeCompare(b.next ?? "9") || b.id - a.id,
  name: (a, b) => a.name.localeCompare(b.name, "ru"),
  stage: (a, b) => a.stage - b.stage || b.id - a.id,
  last: (a, b) => (b.log[0]?.at ?? "").localeCompare(a.log[0]?.at ?? "") || b.id - a.id,
};

export default function Companies() {
  const [data, set] = useState<Data>(), [error, warn] = useState(""), [busy, wait] = useState(false), [open, show] = useState<Open | null>(null);
  const [q, setQ] = useState(""), [filter, setFilter] = useState("all"), [niche, setNiche] = useState(""), [who, setWho] = useState(""), [sort, setSort] = useState("next");
  const dialog = useRef<HTMLDialogElement>(null);
  async function load() {
    try {
      const r = await fetch("/companies", { cache: "no-store" });
      if (r.status === 401) return location.reload();
      if (!r.ok) throw Error();
      set(await r.json());
      warn("");
    } catch { warn("Не удалось загрузить компании. Проверьте интернет."); }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const d = dialog.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  async function act(op: string, id = 0, more: Record<string, string | number> = {}, body = new FormData()) {
    wait(true);
    const r = await send(body, op, { kind: "companies", id, ...more }, "Нет связи. Проверьте интернет и повторите.");
    wait(false);
    if (r.error) { warn(r.error); return null; }
    warn("");
    await load();
    return r;
  }
  const all = data?.companies ?? [], q1 = q.trim().toLowerCase();
  const niches = useMemo(() => [...new Set(all.map((c) => c.niche).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru")), [data]);
  const base = all.filter((c) => (!niche || c.niche === niche) && (!who || String(c.owner) === who) &&
    (!q1 || [c.name, c.niche, c.city, c.telegram, c.instagram, c.phone, c.email, c.note].join(" ").toLowerCase().includes(q1)));
  const inFilter = (c: Company, f: string) => (f === "all" ? true : f === "due" ? due(c) : c.stage === Number(f));
  const list = base.filter((c) => inFilter(c, filter)).sort(sorts[sort]);
  const head = (key: string, label: string) => <th aria-sort={sort === key ? "ascending" : undefined}><button onClick={() => setSort(key)}>{label}{sort === key && " ↓"}</button></th>;
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toTable(list)], { type: "text/csv" }));
    a.download = `kompanii-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  async function makeOrder(c: Company) {
    if (!confirm(`Создать заказ и кабинет для «${c.name}»? Логин и пароль появятся один раз.`)) return;
    const r = await act("order", c.id);
    if (r) show({ kind: "note", title: "Заказ создан", text: r.invite });
  }
  if (!data) return error ? <p className="problem" role="alert">{error}</p> : <p>Загружаем</p>;
  return (
    <div className="crm">
      <div className="crm-bar">
        <input type="search" aria-label="Поиск" placeholder="Название, ник, номер, заметка" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Ниша" value={niche} onChange={(e) => setNiche(e.target.value)}><option value="">Все ниши</option>{niches.map((n) => <option key={n}>{n}</option>)}</select>
        <select aria-label="Ответственный" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Вся команда</option>{data.team.map((u) => <option key={u.id} value={u.id}>{u.login}</option>)}</select>
        <button className="btn blue" onClick={() => show({ kind: "edit" })}>Добавить</button>
        <button className="btn" onClick={() => show({ kind: "import" })}>Загрузить CSV</button>
        <button className="btn" disabled={!list.length} onClick={download}>Скачать CSV</button>
      </div>
      <div className="tabs" role="group" aria-label="Этап">
        {[["all", "Все"], ["due", "Пора написать"], ...companyStages.map((s, i) => [String(i), s])].map(([k, label]) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label} {base.filter((c) => inFilter(c, k)).length}</button>
        ))}
      </div>
      {error && !open && <p className="problem" role="alert">{error}</p>}
      {!all.length ? (
        <div className="box"><h2>Компаний пока нет</h2><p className="muted">Добавьте первую вручную или загрузите таблицу CSV.</p></div>
      ) : (
        <div className="box crm-table" tabIndex={0} role="region" aria-label="Таблица компаний">
          <table>
            <thead><tr>{head("name", "Компания")}<th>Написать</th>{head("stage", "Этап")}{head("last", "Последнее сообщение")}{head("next", "Напомнить")}<th>Ответственный</th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} data-off={c.stage === REFUSED}>
                  <td>
                    <button className="crm-name" onClick={() => show({ kind: "edit", row: c })}>{c.name}</button>
                    <small>{[c.niche, c.city].filter(Boolean).join(" · ") || "Без ниши"}{c.oid && ` · заказ №${c.oid}`}</small>
                  </td>
                  <td>{c.stage === REFUSED ? <span className="muted">Не писать</span> : chatLinks(c, "", true).length
                    ? <button className="btn edge" onClick={() => show({ kind: "write", row: c })}>{chatLinks(c, "", true).map(([k]) => channels[k]).join(", ")}</button>
                    : <button className="crm-link" onClick={() => show({ kind: "edit", row: c })}>Добавить контакт</button>}</td>
                  <td><select aria-label={"Этап: " + c.name} value={c.stage} disabled={busy} onChange={(e) => act("stage", c.id, { stage: e.target.value })}>{companyStages.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></td>
                  <td>{c.log[0] ? <>{short(c.log[0].at)}, {channels[c.log[0].channel]}<small>{c.log[0].login ?? "удалён"}, всего {c.touches}</small></> : <span className="muted">Не писали</span>}</td>
                  <td><input type="date" aria-label={"Напомнить: " + c.name} className={due(c) ? "late" : undefined} value={c.next ?? ""} disabled={busy || c.stage === REFUSED} onChange={(e) => act("next", c.id, { next: e.target.value })} /></td>
                  <td>{c.login ?? "Никто"}{!c.oid && c.stage !== REFUSED && c.stage >= 2 && <button className="crm-link" disabled={busy} onClick={() => makeOrder(c)}>Создать заказ</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <p className="muted">Под эти условия ничего не подходит.</p>}
        </div>
      )}
      {all.some((c) => c.touches > 0) && <Results list={base} />}
      <dialog ref={dialog} className="crm-dialog" onClose={() => { show(null); warn(""); }} aria-label="Компания">
        {open && <button className="crm-close" aria-label="Закрыть" onClick={() => show(null)}>×</button>}
        {open?.kind === "edit" && <Edit key={open.row?.id ?? 0} row={open.row} team={data.team} busy={busy} error={error}
          save={async (body) => { if (await act("save", open.row?.id, {}, body)) show(null); }}
          remove={async () => { if (confirm("Удалить компанию и историю сообщений?") && (await act("delete", open.row!.id))) show(null); }} />}
        {open?.kind === "write" && <Write key={open.row.id} row={open.row} templates={data.templates} busy={busy} error={error} close={() => show(null)}
          sent={async (channel) => { if (await act("touch", open.row.id, { channel })) show(null); }} later={(n) => act("next", open.row.id, { next: inDays(n) })} />}
        {open?.kind === "import" && <Import busy={busy} error={error} run={(rows) => act("import", 0, { rows: JSON.stringify(rows) })} />}
        {open?.kind === "note" && <div className="crm-form"><h2>{open.title}</h2><p className="muted">Отправьте клиенту эти данные. Пароль больше не покажем.</p><textarea readOnly rows={4} value={open.text} onFocus={(e) => e.target.select()} />
          <button className="btn blue" onClick={() => navigator.clipboard.writeText(open.text)}>Скопировать</button></div>}
      </dialog>
    </div>
  );
}

function Edit({ row, team, busy, error, save, remove }: { row?: Company; team: Data["team"]; busy: boolean; error: string; save: (f: FormData) => void; remove: () => void }) {
  const hints: Partial<Record<(typeof importFields)[number], string>> = { telegram: "Ник, ссылка или номер", instagram: "Ник или ссылка", phone: "Для Viber и звонка" };
  return (
    <form className="crm-form" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); save(new FormData(e.currentTarget)); }}>
      <h2>{row ? row.name : "Новая компания"}</h2>
      <div className="editor">
        {importFields.map((k) => (
          <label key={k} className={k === "name" || k === "note" ? "wide" : undefined}>{fieldNames[k]}
            {k === "note" ? <textarea name={k} rows={3} maxLength={2000} defaultValue={row?.[k]} /> : <input name={k} maxLength={k === "site" ? 500 : 150} required={k === "name"} defaultValue={row?.[k]} />}
            {hints[k] && <small>{hints[k]}</small>}
          </label>
        ))}
        {row && <label className="wide">Ответственный<select name="owner" defaultValue={row.owner ?? ""}>{!row.owner && <option value="">Никто</option>}{team.map((u) => <option key={u.id} value={u.id}>{u.login}</option>)}</select></label>}
      </div>
      {!!row?.log.length && <ul className="crm-log">{row.log.map((t) => <li key={t.at}>{short(t.at)}, {channels[t.channel]}, {t.login ?? "удалён"}</li>)}</ul>}
      {error && <p className="problem" role="alert">{error}</p>}
      <div className="line"><button className="btn blue" disabled={busy}>Сохранить</button>{row && <button type="button" className="danger" disabled={busy} onClick={remove}>Удалить</button>}</div>
    </form>
  );
}

function Write({ row, templates, busy, error, sent, close, later }: { row: Company; templates: Template[]; busy: boolean; error: string; sent: (channel: string) => void; close: () => void; later: (days: number) => void }) {
  const [pick, setPick] = useState(templates[row.touches ? 1 : 0]?.id ?? templates[0]?.id ?? 0);
  const first = fill(templates.find((t) => t.id === pick)?.body ?? "", row);
  const [text, setText] = useState(first.text), [opened, setOpened] = useState(""), last = row.log[0];
  function choose(id: number) {
    setPick(id);
    setText(fill(templates.find((t) => t.id === id)?.body ?? "", row).text);
  }
  return (
    <div className="crm-form">
      <h2>{row.name}</h2>
      {last && <p className="muted">Последний раз писали {short(last.at)}, {channels[last.channel]}, {last.login ?? "удалён"}.</p>}
      {row.note && <p>{row.note}</p>}
      {!!templates.length && <label>Шаблон<select value={pick} onChange={(e) => choose(+e.target.value)}>{templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>}
      <label>Сообщение<textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />{!!first.missing.length && <small>В карточке не заполнено: {first.missing.join(", ")}</small>}</label>
      {opened ? (
        <div className="decide box">
          <h2>Отправили в {channels[opened]}?</h2>
          <p>Текст скопирован. Если чат открылся пустым, вставьте его.</p>
          <div className="row"><button className="btn blue" disabled={busy} onClick={() => sent(opened)}>Да, отправили</button><button className="btn" onClick={() => setOpened("")}>Нет</button></div>
        </div>
      ) : (
        <div className="row">
          {chatLinks(row, text, matchMedia("(pointer:fine)").matches).map(([k, href]) => (
            <a key={k} className="btn blue" href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"
              onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setOpened(k); }}>{channels[k]}</a>
          ))}
        </div>
      )}
      {error && <p className="problem" role="alert">{error}</p>}
      {!opened && <div className="row"><span className="muted">Напомнить через</span>{[[1, "день"], [3, "3 дня"], [7, "неделю"]].map(([n, l]) => <button key={n} className="crm-link" disabled={busy} onClick={() => { later(+n); close(); }}>{l}</button>)}</div>}
    </div>
  );
}

function Import({ busy, error, run }: { busy: boolean; error: string; run: (rows: object[]) => Promise<any> }) {
  const [rows, set] = useState<ReturnType<typeof parseTable>>([]), [result, done] = useState<{ added: number; skipped: string[] }>();
  async function read(file?: File) {
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    let text = new TextDecoder().decode(bytes);
    // Старый Excel сохраняет CSV в кодировке Windows.
    if (text.includes("\uFFFD")) text = new TextDecoder("windows-1251").decode(bytes);
    set(parseTable(text));
  }
  if (result) return (
    <div className="crm-form"><h2>Добавлено: {result.added}</h2>
      {!!result.skipped.length && <><p className="muted">Пропущено: {result.skipped.length}. Номер — это строка в файле.</p><ul className="crm-log">{result.skipped.map((s) => <li key={s}>{s}</li>)}</ul></>}
    </div>
  );
  return (
    <div className="crm-form">
      <h2>Загрузить таблицу</h2>
      <p className="muted">Нужен файл CSV из Excel или Google Таблиц. В первой строке названия столбцов: {importFields.map((k) => fieldNames[k]).join(", ")}. Обязателен только первый.</p>
      <label>Файл CSV<input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => read(e.target.files?.[0])} /></label>
      {rows === null && <p className="problem" role="alert">Не нашли столбец «Название» в первой строке</p>}
      {rows && rows.length > 500 && <p className="problem" role="alert">В файле {rows.length} строк. Разделите его на части до 500.</p>}
      {error && <p className="problem" role="alert">{error}</p>}
      {!!rows?.length && rows.length <= 500 && <>
        <p>Первые строки: {rows.slice(0, 3).map((r) => r.name || "без названия").join(", ")}</p>
        <button className="btn blue" disabled={busy} onClick={async () => { const r = await run(rows); if (r) done(r); }}>Добавить строк: {rows.length}</button>
      </>}
    </div>
  );
}

/** Что даёт ответы: по нишам и по последнему каналу. */
function Results({ list }: { list: Company[] }) {
  const wrote = list.filter((c) => c.touches > 0), [by, set] = useState<"niche" | "channel">("niche"), groups = new Map<string, Company[]>();
  for (const c of wrote) {
    const k = by === "niche" ? c.niche || "Без ниши" : channels[c.log[0].channel];
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  const answered = (l: Company[]) => l.filter((c) => c.stage >= 2 && c.stage <= CLIENT).length, clients = (l: Company[]) => l.filter((c) => c.stage === CLIENT).length;
  const share = (n: number, all: number) => `${n} (${Math.round((n / all) * 100)}%)`;
  return (
    <div className="box crm-table">
      <div className="line"><h2>Результат</h2><div className="switch"><button aria-pressed={by === "niche"} onClick={() => set("niche")}>По нишам</button><button aria-pressed={by === "channel"} onClick={() => set("channel")}>По каналам</button></div></div>
      <table>
        <thead><tr><th>{by === "niche" ? "Ниша" : "Последний канал"}</th><th>Написали</th><th>Ответили</th><th>Стали клиентами</th></tr></thead>
        <tbody>{[["Всего", wrote] as const, ...[...groups].sort((a, b) => b[1].length - a[1].length)].map(([k, l], i) => <tr key={k + i}><td>{i ? k : <b>{k}</b>}</td><td>{l.length}</td><td>{share(answered(l), l.length)}</td><td>{share(clients(l), l.length)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
