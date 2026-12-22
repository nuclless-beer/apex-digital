"use client";
import { useEffect, useState } from "react";
import { GlassButton } from "@/components/liquid-glass";
import {
  GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem,
  GlassDropdownMenuSeparator, GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { locales, path, type Dictionary, type Locale } from "@/lib/i18n";
import { saveLocale, send } from "./send";

export function Logo({ name = "Apex Digital", href = "/" }: { name?: string; href?: string }) {
  return (
    <a className="logo" href={href}>
      <svg width="38" height="31" viewBox="0 0 100 82" aria-hidden="true">
        <path fill="#245aff" d="M0 82 50 0 100 82H68L58 59 70 58 49 29 30 82ZM34 82 41 66 52 61 58 82Z" />
      </svg>
      {name}
    </a>
  );
}

export function Header({ t, locale, name, page }: { t: Dictionary; locale: Locale; name: string; page: string }) {
  const [moved, move] = useState(false);
  const home = path(locale);
  const links = [
    [home + "#about", t.about], [home + "#services", t.services],
    [path(locale, "/portfolio"), t.works], [path(locale, "/estimate"), t.estimate],
  ];
  const active = page === "portfolio" ? 2 : page === "estimate" ? 3 : -1;
  useEffect(() => {
    saveLocale(locale);
    const wait = setTimeout(() => void send(new FormData(), "view"), 400);
    const scroll = () => move(scrollY > 12);
    scroll();
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      clearTimeout(wait);
      removeEventListener("scroll", scroll);
    };
  }, [locale]);
  const go = (href: string) => () => location.assign(href);
  const here = page === "home" ? "" : "/" + page;
  return (
    <header className="top" data-moved={moved}>
      <a className="skip" href="#main">{t.skip}</a>
      <Logo name={name} href={home} />
      <nav aria-label={t.menu}>
        {links.map(([href, label], i) => (
          <a key={href} href={href} aria-current={i === active ? "page" : undefined}>{label}</a>
        ))}
      </nav>
      <div className="langs" role="group" aria-label={t.language}>
        {locales.map((l) => (
          <a key={l.value} href={path(l.value, here)} hrefLang={l.value} aria-label={l.name}
            aria-current={l.value === locale ? "true" : undefined} onClick={() => saveLocale(l.value)}>
            {l.label}
          </a>
        ))}
      </div>
      <a className="account" href="/account">{t.account}</a>
      <GlassButton asChild size="lg" material="tinted" className="cta bg-[#10162e] text-white">
        <a href={page === "estimate" ? "#send" : page === "home" ? "#contact" : home + "#contact"}>{t.write}</a>
      </GlassButton>
      <div className="burger">
        <GlassDropdownMenu tempo="quick">
          <GlassDropdownMenuTrigger aria-label={t.menu} className="size-12 !px-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </GlassDropdownMenuTrigger>
          <GlassDropdownMenuContent align="end" className="w-64">
            {links.map(([href, label]) => (
              <GlassDropdownMenuItem key={href} onSelect={go(href)}>{label}</GlassDropdownMenuItem>
            ))}
            <GlassDropdownMenuItem onSelect={go("/account")}>{t.account}</GlassDropdownMenuItem>
            <GlassDropdownMenuSeparator />
            {locales.filter((l) => l.value !== locale).map((l) => (
              <GlassDropdownMenuItem key={l.value} onSelect={() => { saveLocale(l.value); location.assign(path(l.value, here)); }}>
                {l.name}
              </GlassDropdownMenuItem>
            ))}
          </GlassDropdownMenuContent>
        </GlassDropdownMenu>
      </div>
    </header>
  );
}
