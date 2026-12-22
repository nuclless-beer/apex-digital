"use client";
import { useEffect, useRef, useState } from "react";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { path, type Dictionary, type Locale } from "@/lib/i18n";

export default function Hero({ t, locale }: { t: Dictionary; locale: Locale }) {
  const box = useRef<HTMLElement>(null);
  const [live, setLive] = useState(false);
  const [answer, reply] = useState<"" | "yes" | "no">("");
  // «A» слегка идёт за указателем. Стекло карточки перерисовывается, только пока это видно.
  useEffect(() => {
    const el = box.current!;
    if (!matchMedia("(pointer: fine) and (min-width: 900px)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const seen = new IntersectionObserver(([e]) => setLive(e.isIntersecting));
    seen.observe(el);
    const follow = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--x", ((e.clientX / innerWidth - 0.5) * -34).toFixed(1) + "px");
        el.style.setProperty("--y", ((e.clientY / innerHeight - 0.5) * -22).toFixed(1) + "px");
      });
    };
    el.addEventListener("pointermove", follow);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      el.removeEventListener("pointermove", follow);
    };
  }, []);
  return (
    <section className="hero" ref={box}>
      <div className="figure" aria-hidden="true">
        <img className="sculpture" src="/a.webp" srcSet="/a-640.webp 640w, /a.webp 1100w"
          sizes="(max-width: 899px) 350px, 74vw" width={1100} height={1100} fetchPriority="high" alt="" />
      </div>
      <div className="wrap">
        <div className="lead">
          <h1>{t.heroTitle.split(" ").map((w, i) => <span key={i} style={{ "--i": i } as any}><b>{w}</b> </span>)}</h1>
          <p>{t.heroText}</p>
          <div className="row">
            <GlassButton asChild size="xl" material="tinted" className="bg-[#1f4fe0] text-white">
              <a href="#contact">{t.discuss}</a>
            </GlassButton>
            <GlassButton asChild size="xl" material="tinted" className="bg-white text-[#10162e]">
              <a href={path(locale, "/portfolio")}>{t.works}</a>
            </GlassButton>
          </div>
          <p className="status"><i />{t.status}</p>
        </div>
        <GlassCard live={live} blur={7} tint={0.7} className="botcard rounded-3xl p-5" role="group" aria-label={`${t.botName}, ${t.example}`}>
          <p className="who">
            <span>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 4 3 11l6 2.500M21 4l-3 16-9-6.500M21 4 9 13.500V20l3.500-3.600" />
              </svg>
            </span>
            {t.botName}<em>{t.example}</em>
          </p>
          <p className="news" aria-live="polite">{answer === "yes" ? t.confirmed : answer === "no" ? t.moved : t.botNew.replace("{t}", "13:30")}</p>
          <div className="pair">
            <button type="button" aria-pressed={answer === "yes"} onClick={() => reply(answer === "yes" ? "" : "yes")}>{t.confirm}</button>
            <button type="button" aria-pressed={answer === "no"} onClick={() => reply(answer === "no" ? "" : "no")}>{t.move}</button>
          </div>
        </GlassCard>
      </div>
    </section>
  );
}
