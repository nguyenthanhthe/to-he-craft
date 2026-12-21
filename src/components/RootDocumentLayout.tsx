import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "@/app/globals.css";
import {
  buildHreflangAlternates,
  LOCALE_SEO_METADATA,
  type LocaleSlug,
} from "@/lib/locale";
import { SITE_CONFIG } from "@/lib/siteConfig";
import { StoreHydrator } from "@/store/StoreHydrator";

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

export const ROOT_VIEWPORT: Viewport = {
  themeColor: "#1E1008",
  // Lock light UI on Safari iOS (prevents Safari auto-dark per-site).
  colorScheme: "light",
};

export function buildRootMetadata(locale: LocaleSlug, canonicalPath?: string): Metadata {
  const seo = LOCALE_SEO_METADATA[locale];
  const resolvedPath = canonicalPath ?? `/${locale}/`;
  const canonicalUrl = new URL(resolvedPath, SITE_CONFIG.url).toString();
  const alternateOgLocales = Object.values(LOCALE_SEO_METADATA)
    .map((m) => m.ogLocale)
    .filter((og) => og !== seo.ogLocale);

  return {
    metadataBase: new URL(SITE_CONFIG.url),
    title: seo.title,
    description: seo.description,
    authors: SITE_CONFIG.authors.map((author) => ({
      name: `${author.name} (${author.role})`,
    })),
    alternates: {
      canonical: resolvedPath,
      languages: buildHreflangAlternates(),
    },
    openGraph: {
      type: "website",
      locale: seo.ogLocale,
      alternateLocale: alternateOgLocales,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      title: seo.title,
      description: seo.description,
    },
  };
}

export function RootDocumentLayout({
  htmlLang,
  children,
}: {
  htmlLang: string;
  children: ReactNode;
}) {
  return (
    <html
      lang={htmlLang}
      className={`${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StoreHydrator />
        {children}
      </body>
    </html>
  );
}
