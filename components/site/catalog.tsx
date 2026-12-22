"use client";
import { useState } from "react";
import { flushSync } from "react-dom";
import { GlassTabs } from "@/components/liquid-glass";
import { days, money, path, type Dictionary, type Locale } from "@/lib/i18n";
import type { Work } from "@/lib/site";

/** Рисунки ботов без слов: одинаково понятны на всех языках. */
function Art({ kind }: { kind: string }) {
  const bar = (w: number, k?: number) => <i key={k} style={{ width: w + "%" }} />;
  return (
    <div className={"art " + kind} aria-hidden="true">
      {kind === "shop" && <><p>{bar(62)}<b>450 ₴</b></p><p>{bar(48)}<b>320 ₴</b></p><p className="total"><b>770 ₴</b></p></>}
      {["book", "telegram"].includes(kind) && <><p>{bar(70)}</p><div><b>11:00</b><b className="on">13:30</b><b>16:00</b></div><p className="mine"><b>13:30</b></p></>}
      {["faq", "site"].includes(kind) && <><p className="mine">{bar(54)}<b>?</b></p><p>{bar(82)}{bar(60, 1)}</p><p className="mine">{bar(38)}<b>?</b></p></>}
      {["guard", "discord"].includes(kind) && <><p><b>/mute</b>{bar(40)}</p><p><b>/ban</b>{bar(52)}</p><p><b>/clear</b>{bar(34)}</p></>}
      {kind === "tickets" && <><p className="on"><b>#044</b>{bar(44)}</p><p><b>#043</b>{bar(56)}</p><p><b>#042</b>{bar(38)}</p></>}
      {kind === "roles" && <div><b className="on">@member</b><b>@artist</b><b>@mod</b><b>@vip</b><b>@friend</b></div>}
      {["prices", "other"].includes(kind) && <><p>{bar(36)}<s>1 249</s><b>1 199 ₴</b></p><p>{bar(44)}<b>860 ₴</b></p><p>{bar(30)}<s>540</s><b>495 ₴</b></p></>}
    </div>
  );
}

export default function Catalog({ works, prices, t, locale }: { works: Work[]; prices: boolean; t: Dictionary; locale: Locale }) {
  const [type, set] = useState("all");
  const labels: Record<string, string> = { site: t.site, telegram: t.telegram, discord: t.discord, other: t.other };
  const types = Object.keys(labels).filter((k) => works.some((w) => w.type === k));
  const shown = works.filter((w) => type === "all" || w.type === type);
  const wide = shown.filter((w) => w.featured && w.image), rest = shown.filter((w) => !(w.featured && w.image));
  function change(next: string) {
    const doc = document as any;
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return set(next);
    doc.startViewTransition(() => flushSync(() => set(next)));
  }
  const card = (w: Work) => (
    <article key={w.id} style={{ viewTransitionName: "work-" + w.id } as any}>
      {(() => {
        const picture = w.image
          ? <img src={w.image} alt={w.title} loading="lazy" width={1200} height={720} />
          : <Art kind={w.art} />;
        return w.url
          ? <a className="shot" href={w.url} target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true">{picture}</a>
          : <div className="shot">{picture}</div>;
      })()}
      <h2>{w.title}</h2>
      <p>{w.text}</p>
      {prices && w.price > 0 && <p className="price">{t.from} {money(w.price)}{w.days && <span>{days(w.days, t)}</span>}</p>}
      <p className="links">
        {w.url && <a href={w.url} target="_blank" rel="noopener">{t.openDemo}<span className="hidden-text"> {w.title}</span></a>}
        <a href={path(locale, "/estimate") + "?work=" + w.id}>{t.order}<span className="hidden-text">: {w.title}</span></a>
      </p>
    </article>
  );
  return (
    <>
      {types.length > 1 && (
        <div className="filter">
          <GlassTabs aria-label={t.filter} value={type} onValueChange={change}
            options={[{ value: "all", label: t.all }, ...types.map((k) => ({ value: k, label: labels[k] }))]} />
        </div>
      )}
      {!shown.length && <p>{t.empty}</p>}
      {!!wide.length && <div className="works wide">{wide.map(card)}</div>}
      <div className="works">
        {rest.map(card)}
        <section className="none" style={{ "--span": 3 - (rest.length % 3) } as any}>
          <div><h2>{t.noneTitle}</h2><p>{t.noneText}</p></div>
          <a className="btn white" href={path(locale, "/estimate")}>{t.count}</a>
        </section>
      </div>
    </>
  );
}
