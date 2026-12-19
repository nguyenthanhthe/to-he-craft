import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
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
  // Khoá giao diện sáng cho Safari iOS (chống Safari tự áp dark per-site).
  colorScheme: "light",
};

const pageTitle = "Tò He Craft — Nghệ Thuật Nặn Tò He × 7 Ngôn Ngữ";
const pageDescription =
  "Trò chơi nặn Tò He dân gian Việt Nam: pha màu thảo mộc tự nhiên, nặn 10 linh vật bột nếp, 217 giọng đọc bản ngữ qua 7 ngôn ngữ và AR Photo Booth.";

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
    siteName: SITE_CONFIG.name,
    title: pageTitle,
    description: pageDescription,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StoreHydrator />
        {children}
      </body>
    </html>
  );
}
