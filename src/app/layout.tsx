import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getAnalyticsConfig } from "@/lib/analytics";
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

export const viewport: Viewport = {
  themeColor: "#1E1008",
  // Lock light UI on Safari iOS (prevents Safari auto-dark per-site).
  colorScheme: "light",
};

const pageTitle = "Tò He Craft — Vietnamese Folk Clay & 7-Language Studio";
const pageDescription =
  "Interactive Vietnamese folk Tò He rice-dough sculpting game: blend natural plant dyes, shape 10 handcrafted figurines, hear 217 native voices across 7 languages, and snap AR Photo Booth keepsakes.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: pageTitle,
  description: pageDescription,
  authors: SITE_CONFIG.authors.map((author) => ({
    name: `${author.name} (${author.role})`,
  })),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: pageTitle,
    description: pageDescription,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const analytics = getAnalyticsConfig();

  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      {analytics.enabled && (
        <head>
          <script
            defer
            data-domain={analytics.domain}
            {...(analytics.apiEndpoint ? { "data-api": analytics.apiEndpoint } : {})}
            src={analytics.scriptSrc}
          />
        </head>
      )}
      <body className="min-h-full flex flex-col">
        <StoreHydrator />
        {children}
      </body>
    </html>
  );
}
