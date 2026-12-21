import type { Metadata, Viewport } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import type { Bcp47Tag } from '@/lib/bcp47';
import { SITE_CONFIG } from '@/lib/siteConfig';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
});

const fraunces = Fraunces({
  variable: '--font-display',
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
});

export const sharedViewport: Viewport = {
  themeColor: '#1E1008',
  // Lock light UI on Safari iOS (prevents Safari auto-dark per-site).
  colorScheme: 'light',
};

const pageTitle = 'Tò He Studio — Nặn Tò He bột gạo Việt Nam';
const pageDescription =
  'Tò He Studio: nặn Tò He bột gạo Việt Nam trong xưởng 3D trực tiếp — trộn màu tự nhiên, tạo hình 10 mẫu Tò He, chạm khắc, phủ men và trao tặng.';

export function buildRootMetadata(ogLocale: 'en_US' | 'vi_VN' = 'vi_VN'): Metadata {
  return {
    metadataBase: new URL(SITE_CONFIG.url),
    title: pageTitle,
    description: pageDescription,
    authors: SITE_CONFIG.authors.map((author) => ({
      name: `${author.name} (${author.role})`,
    })),
    openGraph: {
      type: 'website',
      locale: ogLocale,
      url: SITE_CONFIG.url,
      siteName: 'Tò He Studio',
      title: pageTitle,
      description: pageDescription,
    },
  };
}

export function AppDocumentShell({
  lang,
  children,
}: Readonly<{
  lang: Bcp47Tag;
  children: ReactNode;
}>) {
  return (
    <html
      lang={lang}
      className={`${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
