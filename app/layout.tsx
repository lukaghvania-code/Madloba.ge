import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Inter, Noto_Sans_Georgian } from "next/font/google";
import { localeHtmlLang, normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { getSetting } from "@/lib/data/settings";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

const notoGeorgian = Noto_Sans_Georgian({
  subsets: ["georgian"],
  variable: "--font-georgian",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#16834A" },
    { media: "(prefers-color-scheme: dark)", color: "#0A100C" },
  ],
  width: "device-width",
  initialScale: 1,
};

/** Runs before first paint so a returning visitor never sees a flash of the wrong theme. */
const THEME_BOOT_SCRIPT = `(function(){try{var s=localStorage.getItem("bazari-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const locale = normalizeLocale(h.get("x-locale"));
  const t = getDictionary(locale);
  const name = getSetting("site_name", "Bazari");
  return {
    title: {
      default: `${name} — ${t.meta.tagline}`,
      template: `%s · ${name}`,
    },
    description: t.meta.description,
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    openGraph: {
      type: "website",
      siteName: name,
      title: `${name} — ${t.meta.tagline}`,
      description: t.meta.description,
      locale: localeHtmlLang[locale],
    },
    twitter: { card: "summary_large_image" },
    icons: { icon: "/favicon.svg" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const locale = normalizeLocale(h.get("x-locale"));
  return (
    <html
      lang={localeHtmlLang[locale]}
      className={`${inter.variable} ${notoGeorgian.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body
        className="min-h-dvh bg-canvas text-ink"
        style={{ ["--font-sans" as string]: "var(--font-inter), var(--font-georgian)" }}
      >
        {children}
      </body>
    </html>
  );
}
