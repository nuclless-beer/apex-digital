import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadSite, type Site } from "@/lib/site";
import { siteUrl } from "@/lib/server";
import { dictionaries } from "@/lib/texts";
import { isLocale, locales, money, path, type Locale } from "@/lib/i18n";
import { Header, Logo } from "./header";
import Hero from "./hero";
import Services from "./services";
import Faq from "./faq";
import Contact from "./contact";
import Catalog from "./catalog";
import Estimator from "./estimator";

export async function meta(locale: Locale, page: string): Promise<Metadata> {
  if (!isLocale(locale)) notFound();
  const t = dictionaries[locale];
  const origin = await siteUrl();
  const to = page === "home" ? "" : "/" + page;
  const title = { home: t.metaTitle, portfolio: t.worksMeta, estimate: t.estimateMeta, privacy: t.privacyMeta }[page]!;
  const description = page === "portfolio" ? t.worksMetaText : page === "estimate" ? t.estimateText : t.metaText;
  return {
    metadataBase: new URL(origin),
    title, description,
    alternates: {
      canonical: path(locale, to),
      languages: { ...Object.fromEntries(locales.map((l) => [l.value, path(l.value, to)])), "x-default": path("uk", to) },
    },
    openGraph: { title, description, url: path(locale, to), siteName: "Apex Digital", type: "website", locale, images: [{ url: "/og.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}

function Direct({ site }: { site: Site }) {
  const { telegram, phone, email, t } = site;
  if (!telegram && !phone && !email) return null;
  return (
    <p className="direct">
      <span>{t.orMessage}</span>
      {telegram && <a href={"https://t.me/" + telegram}>Telegram @{telegram}</a>}
      {phone && <a href={"tel:" + phone.replace(/[^\d+]/g, "")}>{phone}</a>}
      {email && <a href={"mailto:" + email}>{email}</a>}
    </p>
  );
}

function Shell({ site, locale, page, children }: { site: Site; locale: Locale; page: string; children: React.ReactNode }) {
  const { t } = site;
  return (
    <>
      <Header t={t} locale={locale} name={site.name} page={page} />
      <main id="main">{children}</main>
      <footer className="wrap foot">
        <Logo name={site.name} href={path(locale)} />
        <nav aria-label={site.name}>
          <a href={path(locale, "/portfolio")}>{t.works}</a>
          <a href={path(locale, "/estimate")}>{t.estimate}</a>
          <a href="/account">{t.account}</a>
          <a href={path(locale, "/privacy")}>{t.privacyTitle}</a>
          {locales.filter((l) => l.value !== locale).map((l) => (
            <a key={l.value} href={path(l.value, page === "home" ? "" : "/" + page)} hrefLang={l.value} lang={l.value}>{l.name}</a>
          ))}
        </nav>
      </footer>
    </>
  );
}

export async function Home({ locale }: { locale: Locale }) {
  const site = await loadSite(locale);
  const { t } = site;
  const priced = site.options.filter((o) => o.group === "base" && o.price);
  const first = priced[0], second = priced.find((o) => o !== first && /telegram/i.test(o.name)) || priced[1];
  const cost = site.prices && second
    ? t.faqPrice.replace("{first}", first.name).replace("{a}", money(first.price)).replace("{second}", second.name).replace("{b}", money(second.price))
    : t.faqNoPrice;
  return (
    <Shell site={site} locale={locale} page="home">
      <Hero t={t} locale={locale} />
      <div className="sheet">
        <section className="about" id="about">
          <div className="wrap">
            <h2 data-reveal className="words">
              {t.aboutTitle.split(" ").map((w, i) => <span key={i} style={{ "--i": i } as any}><b>{w}</b> </span>)}
            </h2>
            <p>{t.aboutText}</p>
            <ul data-reveal>
              {t.facts.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
            </ul>
          </div>
        </section>
        <section className="wrap part" id="services">
          <div className="head"><h2>{t.servicesTitle}</h2><p>{t.servicesText}</p></div>
          <Services t={t} />
        </section>
        <section className="wrap part process" id="process">
          <h2>{t.processTitle}</h2>
          <ol>{t.steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </section>
        <section className="band">
          <a className="wrap" href={path(locale, "/portfolio")}>
            <span>{t.worksBand}</span>
            <b>{t.worksOpen}</b>
          </a>
        </section>
        {!!site.reviews.length && (
          <section className="wrap part" id="reviews">
            <h2>{t.reviewsTitle}</h2>
            <div className="quotes">
              {site.reviews.map((r) => <blockquote key={r.id}><p>{r.body}</p><cite>{r.title}</cite></blockquote>)}
            </div>
          </section>
        )}
        <section className="faq" id="faq">
          <img src="/a.webp" alt="" loading="lazy" width={1100} height={1100} />
          <div className="wrap">
            <h2>{t.faqTitle}</h2>
            <Faq items={t.faq.map(([q, a]) => [q, a || cost])} />
          </div>
        </section>
        <section className="wrap part ask" id="contact">
          <div><h2>{t.contactTitle}</h2><p>{t.contactText}</p><Direct site={site} /></div>
          <Contact t={t} locale={locale} />
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: await siteUrl(), description: t.metaText, ...(site.email && { email: site.email }) }).replace(/</g, "\\u003c"),
      }} />
    </Shell>
  );
}

export async function Works({ locale }: { locale: Locale }) {
  const site = await loadSite(locale);
  const { t } = site;
  return (
    <Shell site={site} locale={locale} page="portfolio">
      <div className="wrap inner">
        <h1>{t.worksTitle}</h1>
        <p className="intro">{t.worksText}</p>
        <Catalog works={site.works} prices={site.prices} t={t} locale={locale} />
        {site.prices && site.works.some((w) => w.price) && <p className="terms">{t.priceNote}</p>}
      </div>
    </Shell>
  );
}

export async function Estimate({ locale, work }: { locale: Locale; work?: string }) {
  const site = await loadSite(locale);
  const { t } = site;
  return (
    <Shell site={site} locale={locale} page="estimate">
      <div className="wrap inner">
        <h1>{t.estimateTitle}</h1>
        <p className="intro">{site.prices ? t.estimateText : t.estimateTextNoPrice}</p>
        <Estimator options={site.options} work={site.works.find((w) => String(w.id) === work)} prices={site.prices} t={t} locale={locale} />
      </div>
    </Shell>
  );
}

export async function Privacy({ locale }: { locale: Locale }) {
  const site = await loadSite(locale);
  const { t } = site;
  return (
    <Shell site={site} locale={locale} page="privacy">
      <article className="wrap inner legal">
        <h1>{t.privacyTitle}</h1>
        {t.privacyBody.map(([title, text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
        <Direct site={site} />
      </article>
    </Shell>
  );
}
