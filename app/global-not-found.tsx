import Document from "@/components/site/document";
import { dictionaries } from "@/lib/texts";
export const metadata = { title: "404 — Apex Digital", robots: { index: false } };
export default function NotFound() {
  const t = dictionaries.uk;
  return (
    <Document locale="uk">
      <main className="missing">
        <img src="/a-640.webp" alt="" width={320} height={320} />
        <h1>{t.notFound}</h1>
        <p>{t.notFoundText}</p>
        <a className="btn blue" href="/">{t.home}</a>
      </main>
    </Document>
  );
}
