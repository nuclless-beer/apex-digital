"use client";
import { useState } from "react";
import { Checkbox } from "@/components/liquid-glass/controls/Checkbox";
import { days, money, type Dictionary, type Locale } from "@/lib/i18n";
import type { Option, Work } from "@/lib/site";
import Contact from "./contact";

export default function Estimator({ options, work, prices, t, locale }: { options: Option[]; work?: Work; prices: boolean; t: Dictionary; locale: Locale }) {
  const bases = [
    ...(work ? [{ id: -1, name: `${t.template} ${work.title}`, price: work.price, days: work.days }] : []),
    ...options.filter((o) => o.group === "base"),
  ];
  const extras = options.filter((o) => o.group === "extra");
  const [base, setBase] = useState(bases[0]?.id);
  const [on, turn] = useState<number[]>([]);
  const main = bases.find((b) => b.id === base);
  const picked = extras.filter((x) => on.includes(x.id));
  const sum = (main?.price || 0) + picked.reduce((a, x) => a + x.price, 0);
  const open = picked.some((x) => !x.price) || !main?.price;
  const cost = (n: number) => (n ? money(n) : t.separately);
  const total = sum ? `${t.from} ${money(sum)}` : t.separately;
  const summary = [
    [main?.name, ...picked.map((x) => x.name)].filter(Boolean).join(", "),
    prices && sum ? `${total}${open ? `. ${t.someSeparately}` : ""}` : "",
  ].filter(Boolean).join(" · ");
  return (
    <div className="estimate">
      <div className="choose">
        <fieldset>
          <legend>{t.what}</legend>
          <div className="bases">
            {bases.map((b) => (
              <label key={b.id}>
                <input type="radio" name="base" checked={b.id === base} onChange={() => setBase(b.id)} />
                <b>{b.name}</b>
                {prices && <span>{b.price ? `${t.from} ${money(b.price)}` : t.separately}</span>}
              </label>
            ))}
          </div>
        </fieldset>
        {!!extras.length && (
          <fieldset>
            <legend>{t.abilities}</legend>
            <div className="extras">
              {extras.map((x) => (
                <div key={x.id} data-on={on.includes(x.id)}>
                  <Checkbox label={x.name} size="lg" color="#1f4fe0" checked={on.includes(x.id)}
                    onChange={(v) => turn((all) => (v ? [...all, x.id] : all.filter((i) => i !== x.id)))} />
                  {prices && x.price > 0 && <span>+{money(x.price)}</span>}
                </div>
              ))}
            </div>
          </fieldset>
        )}
      </div>
      <aside className="bill" id="send">
        <h2>{prices ? t.yourEstimate : t.yourChoice}</h2>
        {prices && <p className="sum" aria-live="polite"><span key={total}>{total}</span></p>}
        {prices && main?.days && <p>{t.daysAbout}: {days(main.days, t)}</p>}
        <ul>
          {main && <li><span>{main.name}</span>{prices && <span>{cost(main.price)}</span>}</li>}
          {picked.map((x) => <li key={x.id}><span>{x.name}</span>{prices && <span>{cost(x.price)}</span>}</li>)}
        </ul>
        <p>{prices && open ? t.someSeparately : t.exact}</p>
      </aside>
      <div className="order">
        <h2>{t.contactTitle}</h2>
        <Contact t={t} locale={locale} source={work ? "template" : "estimate"} summary={summary} />
      </div>
    </div>
  );
}
