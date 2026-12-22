import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import '../../globals.css';
import { ROOT_HTML_CLASS, SHARED_VIEWPORT } from '@/lib/rootLayoutFonts';
import {
  buildLocalizedMetadata,
  getLocaleConfig,
  getLocaleStaticParams,
} from '@/lib/seo';

export const dynamicParams = false;
export const viewport: Viewport = SHARED_VIEWPORT;

export function generateStaticParams() {
  return getLocaleStaticParams();
}

export async function generateMetadata({
  params,
}: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const locale = getLocaleConfig(lang);
  if (!locale) return {};
  return buildLocalizedMetadata(locale.slug);
}

export default async function LocalizedRootLayout({
  children,
  params,
}: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  const locale = getLocaleConfig(lang);
  if (!locale) notFound();

  return (
    <html lang={locale.htmlLang} className={ROOT_HTML_CLASS}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
