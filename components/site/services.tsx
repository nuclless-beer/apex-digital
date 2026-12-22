"use client";
import { useEffect, useRef, useState } from "react";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import type { Dictionary } from "@/lib/i18n";

const slots = ["11:00", "13:30", "16:00"];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Один пример на три плитки: время на сайте → ответ бота → запись в кабинете. */
export default function Services({ t }: { t: Dictionary }) {
  const [time, pick] = useState("13:30");
  const [step, go] = useState(4); // 4 — вся история показана, так видно и без скрипта
  const [part, reveal] = useState(55);
  const chat = useRef<HTMLDivElement>(null), draft = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const touched = useRef(false); // выбор посетителя важнее автопоказа
  function play(at: string) {
    timers.current.forEach(clearTimeout);
    pick(at);
    if (calm()) return go(4);
    go(0);
    timers.current = [150, 800, 1500, 2200].map((ms, i) => setTimeout(() => go(i + 1), ms));
  }
  useEffect(() => {
    if (calm()) return;
    let frame = 0;
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        seen.unobserve(e.target);
        if (e.target === chat.current) {
          if (!touched.current) play("13:30");
        } else {
          const start = performance.now();
          const run = (now: number) => {
            const p = Math.min(1, (now - start) / 1500);
            reveal(Math.round(8 + 60 * (1 - (1 - p) ** 3)));
            if (p < 1) frame = requestAnimationFrame(run);
          };
          frame = requestAnimationFrame(run);
        }
      }
    }, { threshold: 0.45 });
    seen.observe(chat.current!);
    seen.observe(draft.current!);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const say = (n: number, mine: boolean, text: string) => (
    <p className={mine ? "say mine" : "say"} data-on={step >= n}>{text}</p>
  );
  return (
    <div className="tiles">
      <article className="tile site" data-reveal>
        <h3>{t.siteTitle}</h3>
        <p>{t.siteText}</p>
        <div className="screen">
          <div className="bar">barbershop.example<em>{t.example}</em></div>
          <div className="barber">
            <strong>{t.shopTitle}</strong>
            <span>{t.shopText}</span>
            <div role="group" aria-label={t.pickTime}>
              {slots.map((s) => (
                <button key={s} type="button" aria-pressed={s === time} onClick={() => { touched.current = true; play(s); }}>{s}</button>
              ))}
            </div>
            <p role="status" data-on={step >= 4}>{step >= 4 ? t.chatDone.replace("{t}", time) : ""}</p>
          </div>
        </div>
      </article>
      <article className="tile bot" data-reveal>
        <h3>{t.botTitle}</h3>
        <p>{t.botText}</p>
        <div className="chat" ref={chat}>
          {say(1, true, t.chatAsk)}
          {say(2, false, t.chatSlots)}
          {say(3, true, time)}
          {say(4, false, t.chatDone.replace("{t}", time))}
        </div>
      </article>
      <article className="tile cabinet" data-reveal>
        <h3>{t.cabinetTitle}</h3>
        <p>{t.cabinetText}</p>
        <div className="day">
          <strong>{t.dayTitle}</strong>
          <ul>
            <li><b>10:00</b>{t.dayBeard}</li>
            {slots.map((s) => {
              const taken = s === time && step >= 4;
              return <li key={s} data-new={taken}><b>{s}</b>{taken ? t.dayCut : <i>{t.dayFree}</i>}{taken && <em>{t.dayNew}</em>}</li>;
            })}
          </ul>
        </div>
      </article>
      <article className="tile design" data-reveal>
        <h3>{t.designTitle}</h3>
        <p>{t.designText}</p>
        <div className="draft" ref={draft} style={{ "--part": part + "%" } as any}>
          <div className="wire" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
          <img src="/work/zerno.webp" alt="Зерно" loading="lazy" width={1200} height={720} />
          <span className="cut" />
        </div>
        <RangeSlider label={t.slider} showValue={false} value={part} onChange={reveal} color="#1f4fe0" />
      </article>
    </div>
  );
}
