import type { Metadata, Viewport } from "next";
import { Antonio, Caveat, Newsreader } from "next/font/google";
import { Colophon } from "@/components/Colophon";
import { Cursor } from "@/components/Cursor";
import { DoctrineProvider } from "@/components/Doctrine";
import { GlassPane } from "@/components/GlassPane";
import { Masthead } from "@/components/Masthead";
import { Reveals } from "@/components/Reveals";
import { Preloader, preloadScript } from "@/components/Preloader";
import { SmoothScroll } from "@/components/SmoothScroll";
import { laws, site, volumes } from "@/lib/content";
import "./globals.css";

const display = Antonio({
  variable: "--font-antonio",
  subsets: ["latin"],
  weight: "700",
});

const text = Newsreader({
  variable: "--font-text",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const hand = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Every page declares its address on this domain, so copies on other hosts (e.g. *.vercel.app) don't compete with it.
  metadataBase: new URL(site.seo.url),
  title: {
    default: site.seo.title,
    template: `%s — ${site.author.name}`,
  },
  description: site.seo.description,
  alternates: { canonical: "/" },
  authors: [{ name: site.author.name, url: site.seo.url }],
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.author.name,
    title: site.seo.title,
    description: site.seo.description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: site.seo.title,
    description: site.seo.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#e6d9bb",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const { doctrine, author, hero } = site;
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${text.variable} ${hand.variable}`}
    >
      <head>
        {/* Marks scripting as available before paint, so reveal states never hide content when JS is off. */}
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.classList.add("js")' }} />
        <script dangerouslySetInnerHTML={{ __html: preloadScript }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Preloader mark={author.mark} edition={hero.kicker} />
        <SmoothScroll />
        <Cursor />
        <GlassPane />
        <DoctrineProvider
          name={doctrine.name}
          subtitle={doctrine.subtitle}
          preface={doctrine.preface}
          laws={laws}
          volumes={volumes.map(({ slug, numeral, title, doctrine }) => ({
            slug,
            numeral,
            title,
            doctrine,
          }))}
        >
          <div className="page">
            <Masthead />
            <main id="main">{children}</main>
            <Colophon />
            <Reveals />
          </div>
        </DoctrineProvider>
        <div className="grain" aria-hidden />
        {/* Roughens pen strokes slightly, like ink bleeding into paper. */}
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
          <filter id="ink">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="2.2" />
          </filter>
        </svg>
      </body>
    </html>
  );
}
