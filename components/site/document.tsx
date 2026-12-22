import "@fontsource-variable/manrope/index.css";
import "@/app/style.css";
import type { Locale } from "@/lib/i18n";
import Motion from "./motion";

export default function Document({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        {children}
        <Motion />
      </body>
    </html>
  );
}
