import type { Metadata, Viewport } from "next";
import {
  Fraunces,
  JetBrains_Mono,
  Lora,
  Manrope,
  Noto_Sans_JP,
  Noto_Sans_KR,
  Noto_Sans_SC,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { SITE_CONFIG } from "@/lib/siteConfig";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-latin-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  variable: "--font-latin-display",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-latin-mono",
  subsets: ["latin", "vietnamese", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-cyrillic-sans",
  subsets: ["cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  preload: false,
});

const lora = Lora({
  variable: "--font-cyrillic-display",
  subsets: ["cyrillic"],
  weight: ["600", "700"],
  preload: false,
});

const notoSansKR = Noto_Sans_KR({
  variable: "--font-kr",
  weight: ["500", "600", "700"],
  preload: false,
});

const notoSansJP = Noto_Sans_JP({
  variable: "--font-jp",
  weight: ["500", "600", "700"],
  preload: false,
});

const notoSansSC = Noto_Sans_SC({
  variable: "--font-sc",
  weight: ["500", "600", "700"],
  preload: false,
});

const fontVariablesClass = [
  jakarta.variable,
  fraunces.variable,
  jetbrainsMono.variable,
  manrope.variable,
  lora.variable,
  notoSansKR.variable,
  notoSansJP.variable,
  notoSansSC.variable,
].join(" ");

export const viewport: Viewport = {
  themeColor: "#1E1008",
  // Lock light UI on Safari iOS (prevents Safari auto-dark per-site).
  colorScheme: "light",
};

const pageTitle = "Tò He Studio — Nặn Tò He bột gạo Việt Nam";
const pageDescription =
  "Tò He Studio: nặn Tò He bột gạo Việt Nam trong xưởng 3D trực tiếp — trộn màu tự nhiên, tạo hình 10 mẫu Tò He, chạm khắc, phủ men và trao tặng.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: pageTitle,
  description: pageDescription,
  authors: SITE_CONFIG.authors.map((author) => ({
    name: `${author.name} (${author.role})`,
  })),
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: SITE_CONFIG.url,
    siteName: "Tò He Studio",
    title: pageTitle,
    description: pageDescription,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${fontVariablesClass} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
