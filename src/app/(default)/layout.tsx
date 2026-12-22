import type { Metadata, Viewport } from 'next';
import '../globals.css';
import { ROOT_HTML_CLASS, SHARED_VIEWPORT } from '@/lib/rootLayoutFonts';
import { DEFAULT_OG_IMAGE, LOCALE_SEO_MAP } from '@/lib/seo';
import { SITE_CONFIG } from '@/lib/siteConfig';

export const viewport: Viewport = SHARED_VIEWPORT;

const en = LOCALE_SEO_MAP.en;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: en.title,
  description: en.description,
  authors: SITE_CONFIG.authors.map((author) => ({
    name: `${author.name} (${author.role})`,
  })),
  openGraph: {
    type: 'website',
    locale: en.ogLocale,
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: en.title,
    description: en.description,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: en.ogImageAlt,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: en.title,
    description: en.description,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function DefaultRootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={ROOT_HTML_CLASS}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
