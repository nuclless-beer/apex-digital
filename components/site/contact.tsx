"use client";
import { useRef, useState } from "react";
import { GlassActionButton, GlassTabs } from "@/components/liquid-glass";
import { path, type Dictionary, type Locale } from "@/lib/i18n";
import { send } from "./send";

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 4 3 11l6 2.500M21 4l-3 16-9-6.500M21 4 9 13.500V20l3.500-3.600" />
  </svg>
);
export default function Contact({ t, locale, source = "home", summary = "" }: { t: Dictionary; locale: Locale; source?: string; summary?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [via, setVia] = useState("telegram");
  const [problem, warn] = useState("");
  const [done, finish] = useState(false);
  const [round, again] = useState(0);
  const field = { telegram: t.tgField, phone: t.phoneField, email: t.emailField }[via];
  async function submit() {
    warn("");
    if (!form.current!.reportValidity()) throw Error();
    const r = await send(new FormData(form.current!), "contact", { via, source, summary, locale }, t.errors.connection);
    if (r.error) {
      warn(r.error);
      throw Error(r.error);
    }
    finish(true);
    form.current!.reset();
  }
  return (
    <form ref={form} className="contact" onSubmit={(e) => e.preventDefault()}
      onChange={() => { if (done) { finish(false); again(round + 1); } }}>
      <div className="via">
        <span>{t.via}</span>
        <GlassTabs aria-label={t.via} size="lg" value={via} onValueChange={(v) => { setVia(v); warn(""); }}
          options={[{ value: "telegram", label: "Telegram" }, { value: "phone", label: t.phone }, { value: "email", label: t.email }]} />
      </div>
      <label>{t.name}<input name="name" autoComplete="name" required maxLength={150} /></label>
      <label>{field}
        <input key={via} name="contact" required maxLength={150}
          type={via === "email" ? "email" : via === "phone" ? "tel" : "text"}
          autoComplete={via === "email" ? "email" : via === "phone" ? "tel" : "off"}
          placeholder={via === "email" ? "name@example.com" : via === "phone" ? "+380" : "@nickname"} />
      </label>
      <label className="wide">{source === "home" ? t.task : t.comment}
        <textarea name="body" rows={source === "home" ? 4 : 3} required={source === "home"} maxLength={5000}
          placeholder={source === "home" ? t.taskHint : t.commentHint} />
      </label>
      <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <div className="wide end">
        <GlassActionButton type="submit" size="lg" material="tinted" className="bg-[#1f4fe0] text-white" icon={<Check />}
          onAction={submit} resetKey={round} pendingLabel={t.sending} successLabel={t.sent} errorLabel={t.retry}>
          {t.send}
        </GlassActionButton>
        <p className="note">{t.consent} <a href={path(locale, "/privacy")}>{t.privacy}</a>.</p>
      </div>
      <p className="wide result" role="status" data-bad={!!problem}>{problem || (done ? t.thanks : "")}</p>
    </form>
  );
}
