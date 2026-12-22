import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/lib/siteConfig";
import {
  DEFAULT_SEO_LOCALE,
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
  SEO_SITE_URL,
  buildCanonicalUrl,
  buildHreflangAlternates,
  buildVideoGameJsonLd,
  serializeJsonLdScript,
} from "@/lib/seoLocales";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#1E1008",
  // Lock light UI on Safari iOS (prevents Safari auto-dark per-site).
  colorScheme: "light",
};

const defaultCanonicalUrl = buildCanonicalUrl(DEFAULT_SEO_LOCALE, "default", SEO_SITE_URL);
const defaultJsonLd = serializeJsonLdScript(
  buildVideoGameJsonLd(DEFAULT_SEO_LOCALE, defaultCanonicalUrl, SEO_SITE_URL),
);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: DEFAULT_SEO_LOCALE.title,
  description: DEFAULT_SEO_LOCALE.description,
  authors: SITE_CONFIG.authors.map((author) => ({
    name: `${author.name} (${author.role})`,
  })),
  alternates: {
    canonical: "/",
    languages: buildHreflangAlternates(SEO_SITE_URL),
  },
  openGraph: {
    type: "website",
    locale: DEFAULT_SEO_LOCALE.ogLocale,
    url: defaultCanonicalUrl,
    siteName: DEFAULT_SEO_LOCALE.siteName,
    title: DEFAULT_SEO_LOCALE.title,
    description: DEFAULT_SEO_LOCALE.description,
    images: [
      {
        url: DEFAULT_SEO_LOCALE.ogImagePath,
        width: SEO_OG_IMAGE_WIDTH,
        height: SEO_OG_IMAGE_HEIGHT,
        alt: DEFAULT_SEO_LOCALE.ogImageAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_SEO_LOCALE.title,
    description: DEFAULT_SEO_LOCALE.description,
    images: [DEFAULT_SEO_LOCALE.ogImagePath],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={DEFAULT_SEO_LOCALE.htmlLang}
      className={`${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: defaultJsonLd }}
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
