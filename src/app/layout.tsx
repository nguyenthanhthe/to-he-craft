import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/lib/siteConfig";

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

const pageTitle = "Tò He Studio — Nặn Tò He bột gạo Việt Nam";
const pageDescription =
  "Tò He Studio: nặn Tò He bột gạo Việt Nam trong xưởng 3D trực tiếp — trộn màu tự nhiên, tạo hình 10 mẫu Tò He, chạm khắc, phủ men và trao tặng.";

const ogImages = [
  {
    url: "/og/landing.jpg",
    width: 1200,
    height: 630,
    alt: "Tò He Studio — Vietnamese folk rice-dough clay crafting in 7 languages",
  },
  {
    url: "/og/rush-phoenix.jpg",
    width: 1200,
    height: 630,
    alt: "Tò He Studio — Folk Phoenix figurine crafted in rice-dough clay",
  },
];

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/",
  },
  authors: SITE_CONFIG.authors.map((author) => ({
    name: `${author.name} (${author.role})`,
  })),
  openGraph: {
    type: "website",
    locale: "vi_VN",
    alternateLocale: ["en_US", "ko_KR", "ja_JP", "fr_FR", "zh_CN", "ru_RU"],
    url: SITE_CONFIG.url,
    siteName: "Tò He Studio",
    title: pageTitle,
    description: pageDescription,
    images: ogImages,
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: ["/og/landing.jpg"],
  },
};

const videoGameJsonLd = {
  "@context": "https://schema.org",
  "@type": "VideoGame",
  name: "Tò He Studio",
  alternateName: SITE_CONFIG.name,
  url: SITE_CONFIG.url,
  image: `${SITE_CONFIG.url}/og/landing.jpg`,
  description: pageDescription,
  genre: ["Educational", "Simulation", "Cultural Heritage"],
  gamePlatform: "Web Browser",
  applicationCategory: "Game",
  operatingSystem: "Any",
  inLanguage: ["vi", "en", "ko", "ja", "fr", "zh", "ru"],
  author: SITE_CONFIG.authors.map((author) => ({
    "@type": "Person",
    name: author.name,
  })),
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(videoGameJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {children}
      </body>
    </html>
  );
}
