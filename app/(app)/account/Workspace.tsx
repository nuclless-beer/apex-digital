"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Logo } from "@/components/site/header";
import { saveLocale, send } from "@/components/site/send";
import { locales, path, type Dictionary, type Locale } from "@/lib/i18n";

type Meta = { preview?: string; price?: string; approval?: { title: string; state: "wait" | "yes" | "no" } | ""; tasks?: { title: string; done: boolean }[] };
type Order = { id: number; title: string; login: string; stage: number; unread: number; created: string; meta: Meta };
type Message = { id: number; mine: boolean; client: boolean; content: string; filename?: string; created: string };
type Data = { orders: Order[]; messages: Message[]; selected: number };

export default function Workspace({ t, locale, login, owner, help }: { t: Dictionary; locale: Locale; login?: string; owner: boolean; help: string }) {
  const a = t.app;
  const [mode, setMode] = useState(login ? "list" : "login"), [busy, wait] = useState(false), [error, warn] = useState("");
  const [data, set] = useState<Data>(), [choice, choose] = useState(0), [version, refresh] = useState(0), [files, showFiles] = useState(false), [done, showDone] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  const active = data?.orders.find((o) => o.id === data.selected);
  const meta: Meta = active?.meta || {};
  // Завершённый проект с новым сообщением остаётся на виду.
  const listed = (data?.orders || []).filter((o) => (done ? o.stage === 4 : o.stage < 4 || o.unread > 0));
  const shown = active && listed.some((o) => o.id === active.id) ? active : undefined;
  const last = data?.messages.at(-1)?.id;
  const password = mode === "password", register = mode === "register";
  const date = (s: string) => new Date(s).toLocaleString(locale === "en" ? "en-GB" : locale, { dateStyle: "short", timeStyle: "short" });
  function change(next: string) {
    setMode(next);
    warn("");
    showFiles(false);
  }
  useEffect(() => {
    if (!login) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/orders?id=" + choice, { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) return location.reload();
        if (!res.ok) throw Error();
        const next: Data = await res.json();
        if (cancelled) return;
        warn((m) => (m === a.lost ? "" : m));
        set(next);
        if (!choice) {
          const first = next.orders.find((o) => o.stage < 4 || o.unread > 0) || next.orders[0];
          if (first) {
            choose(first.id);
            showDone(first.stage === 4 && !first.unread);
          }
        }
      } catch {
        if (!cancelled) warn(a.lost);
      }
    }
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 6000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [choice, version, login]);
  useEffect(() => {
    if (!active || !last || mode !== "list") return;
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
    if (active.unread && !files)
      send(new FormData(), "read", { kind: "orders", id: active.id, last }).then((r) => { if (r.ok) refresh((v) => v + 1); });
  }, [last, active?.id, mode, files]);
  async function act(op: string, more: Record<string, string | number> = {}, e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    const form = e?.currentTarget, body = new FormData(form);
    wait(true);
    warn("");
    const extra = { kind: "orders", id: active?.id || 0, locale, ...more };
    let r = await send(body, op, extra, t.errors.connection);
    if (op === "register" && r.ok) r = await send(body, "login", extra, t.errors.connection);
    wait(false);
    if (r.error) {
      warn(r.error);
      if (op === "task") refresh((v) => v + 1);
      return;
    }
    if (["register", "login", "logout", "password"].includes(op))
      return location.assign(r.role && r.role !== "client" ? "/admin" : "/account");
    if (op === "stage") showDone(String(more.stage ?? body.get("stage")) === "4");
    if (op === "order") {
      showDone(false);
      choose(r.id);
      change("list");
    }
    if (op === "message") form?.reset();
    refresh((v) => v + 1);
  }
  // Галочка ставится сразу, сервер подтвердит или вернёт как было.
  function tick(i: number, done: boolean) {
    set((d) => d && { ...d, orders: d.orders.map((o) => o.id === active!.id
      ? { ...o, meta: { ...o.meta, tasks: o.meta.tasks!.map((x, n) => (n === i ? { ...x, done } : x)) } } : o) });
    act("task", { task: i, done: done ? 1 : 0 });
  }
  const notice = error && <p className="problem" role="alert">{error}</p>;
  const back = <button type="button" className="muted" onClick={() => change("list")}>← {a.back}</button>;
  return (
    <div className="desk">
      <div className="deskbar">
        <Logo href={path(locale)} />
        <div className="langs" role="group" aria-label={t.language}>
          {locales.map((l) => (
            <a key={l.value} href="/account" aria-label={l.name} aria-current={l.value === locale ? "true" : undefined} onClick={() => saveLocale(l.value)}>{l.label}</a>
          ))}
        </div>
        {login && <>
          <span>{login}</span>
          {owner && <a href="/admin">{a.manage}</a>}
          <button onClick={() => change("password")}>{a.password}</button>
          <button disabled={busy} onClick={() => act("logout")}>{a.exit}</button>
        </>}
      </div>
      {!login || password ? (
        <form className="gate box" onSubmit={(e) => act(mode, {}, e)}>
          {password ? back : (
            <div className="switch">
              <button type="button" aria-pressed={!register} onClick={() => change("login")}>{a.loginTab}</button>
              <button type="button" aria-pressed={register} onClick={() => change("register")}>{a.registerTab}</button>
            </div>
          )}
          <h1>{password ? a.changePassword : register ? a.create : a.cabinet}</h1>
          <p>{password ? a.passwordText : register ? a.createText : a.cabinetText}</p>
          {password
            ? <label>{a.oldPassword}<input name="old" type="password" autoComplete="current-password" required /></label>
            : <label>{a.login}<input name="login" pattern="[A-Za-z0-9_.\-]{3,40}" title={a.loginHint} autoComplete="username" autoCapitalize="none" required />{register && <small>{a.loginHint}</small>}</label>}
          <label>{password ? a.newPassword : a.password}
            <input name="password" type="password" required minLength={password || register ? 12 : undefined} maxLength={128} autoComplete={password || register ? "new-password" : "current-password"} />
            {(password || register) && <small>{a.passwordHint}</small>}
          </label>
          {register && <label>{a.contact}<input name="contact" maxLength={150} required placeholder="@nickname" /></label>}
          {notice}
          <button className="btn blue" disabled={busy}>{password ? a.save : register ? a.join : a.enter}</button>
          {!password && !register && <p className="note">{help ? <a href={help}>{a.forgot}</a> : a.forgot}</p>}
        </form>
      ) : mode === "order" ? (
        <form className="gate box" onSubmit={(e) => act("order", {}, e)}>
          {back}
          <h1>{a.newOrder}</h1>
          <label>{a.orderName}<input name="title" required maxLength={150} /></label>
          <label>{a.orderText}<textarea name="content" rows={5} required maxLength={5000} /></label>
          {notice}
          <button className="btn blue" disabled={busy}>{a.submit}</button>
        </form>
      ) : (
        <div className="wrap">
          <div className="title">
            <h1>{owner ? a.clientOrders : a.myOrders}</h1>
            {!owner && <button className="btn blue" onClick={() => change("order")}>{a.newOrder}</button>}
          </div>
          {notice}
          {!data ? <p>{a.loading}</p> : !active ? (
            <div className="box"><h2>{a.none}</h2><p className="muted">{owner ? a.noneOwner : a.noneClient}</p></div>
          ) : (
            <div className="orders">
              <aside>
                <div className="switch">
                  {[false, true].map((x) => (
                    <button key={String(x)} aria-pressed={done === x} onClick={() => {
                      showDone(x);
                      const first = data.orders.find((o) => (x ? o.stage === 4 : o.stage < 4));
                      if (first) choose(first.id);
                    }}>{x ? a.done : a.active} {data.orders.filter((o) => (o.stage === 4) === x).length}</button>
                  ))}
                </div>
                {!listed.length && <p className="muted">{done ? a.noDone : a.noActive}</p>}
                {listed.map((o) => (
                  <button key={o.id} aria-pressed={active.id === o.id} onClick={() => { choose(o.id); change("list"); }}>
                    <span>№ {o.id}{owner && ", " + o.login}{o.unread > 0 && <b> {a.fresh}: {o.unread}</b>}</span>
                    <strong>{o.title}</strong>
                    {a.stages[o.stage]}
                  </button>
                ))}
              </aside>
              {shown && <div key={active.id}>
                <div className="box">
                  <div className="line">
                    <h2>{active.title}</h2>
                    <div className="row">
                      {meta.preview && <a className="btn blue" href={meta.preview} target="_blank" rel="noopener">{a.openPreview}</a>}
                      {owner && <button className="btn edge" disabled={busy} onClick={() => act("stage", { stage: active.stage === 4 ? 2 : 4 })}>{active.stage === 4 ? a.restore : a.finish}</button>}
                    </div>
                  </div>
                  <ol className="stages" aria-label={`${a.stage} ${active.stage + 1} ${a.of} 5: ${a.stages[active.stage]}`}>
                    {a.stages.map((s, i) => <li key={s} data-on={i <= active.stage} data-now={i === active.stage}><span>{s}</span></li>)}
                  </ol>
                </div>
                <div className="columns">
                  <div className="stack">
                    {meta.approval && meta.approval.state === "wait" && (
                      <div className="box decide">
                        <h2>{a.approveTitle}</h2>
                        <p>{meta.approval.title}</p>
                        {!owner && <div className="row">
                          <button className="btn blue" disabled={busy} onClick={() => act("approve")}>{a.approve}</button>
                          <button className="btn" disabled={busy} onClick={() => act("changes")}>{a.changes}</button>
                        </div>}
                      </div>
                    )}
                    <section className="box talk">
                      <div className="switch">
                        <button aria-pressed={!files} onClick={() => showFiles(false)}>{a.chat}</button>
                        <button aria-pressed={files} onClick={() => showFiles(true)}>{a.files}</button>
                      </div>
                      <div className="thread" ref={thread} aria-live="polite" tabIndex={0} aria-label={files ? a.files : a.chat}>
                        {files && !data.messages.some((m) => m.filename) && <p>{a.noFiles}</p>}
                        {data.messages.filter((m) => !files || m.filename).map((m) => (
                          <div className={m.mine ? "bubble own" : "bubble"} key={m.id}>
                            <time>{m.mine ? a.you : m.client ? active.login : "Apex Digital"}, {date(m.created)}</time>
                            {!files && m.content}
                            {m.filename && <div><a href={"/orders/" + m.id} download>{m.filename}</a></div>}
                          </div>
                        ))}
                      </div>
                      {active.stage === 4 && !files && <p className="note">{a.doneNote}</p>}
                      <form className="composer" hidden={files} onSubmit={(e) => act("message", {}, e)}>
                        <textarea name="content" aria-label={a.message} placeholder={a.messageHint} maxLength={5000} />
                        <div>
                          <label>{a.attach}<input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" /></label>
                          <button className="btn blue" disabled={busy}>{a.submit}</button>
                        </div>
                      </form>
                    </section>
                  </div>
                  <div className="stack">
                    {meta.approval && meta.approval.state !== "wait" && (
                      <div className="box">
                        <h2>{meta.approval.state === "yes" ? a.approved : a.changesAsked}</h2>
                        <p>{meta.approval.title}</p>
                        {meta.approval.state === "no" && <p className="muted">{a.changesHint}</p>}
                      </div>
                    )}
                    {meta.price && <div className="box"><h2>{a.price}</h2><p>{meta.price}</p></div>}
                    {!!meta.tasks?.length && (
                      <div className="box">
                        <h2>{a.needed}</h2>
                        <div className="checks">
                          {meta.tasks.map((x, i) => (
                            <label key={x.title}>
                              <input type="checkbox" checked={x.done} disabled={owner} onChange={(e) => tick(i, e.target.checked)} />
                              {x.title}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    {owner && (
                      <div className="box">
                        <form className="setup" style={{ marginTop: 0 }} onSubmit={(e) => act("stage", {}, e)}>
                          <label>{a.stage}
                            <select key={active.stage} name="stage" defaultValue={active.stage}>
                              {a.stages.map((s, i) => <option key={s} value={i}>{s}</option>)}
                            </select>
                          </label>
                          <button className="btn blue" disabled={busy}>{a.setStage}</button>
                        </form>
                        <form className="setup" key={JSON.stringify(meta)} onSubmit={(e) => act("setup", {}, e)}>
                          <h2>{a.setup}</h2>
                          <label>{a.previewUrl}<input type="url" name="preview" defaultValue={meta.preview} maxLength={500} /></label>
                          <label>{a.priceField}<input name="price" defaultValue={meta.price} maxLength={150} /></label>
                          <label>{a.approvalField}<input name="approval" defaultValue={(meta.approval && meta.approval.title) || ""} maxLength={150} /></label>
                          <label>{a.tasksField}<textarea name="tasks" rows={4} defaultValue={meta.tasks?.map((x) => x.title).join("\n")} maxLength={3000} /></label>
                          <button className="btn blue" disabled={busy}>{a.save}</button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              </div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
