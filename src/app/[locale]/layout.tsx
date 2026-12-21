import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import {
  buildRootMetadata,
  ROOT_VIEWPORT,
  RootDocumentLayout,
} from "@/components/RootDocumentLayout";
import {
  DEFAULT_LOCALE,
  getBcp47Lang,
  isLocaleSlug,
  SUPPORTED_LOCALES,
  type LocaleSlug,
} from "@/lib/locale";

export const dynamicParams = false;
export const viewport: Viewport = ROOT_VIEWPORT;

export function generateStaticParams(): Array<{ locale: LocaleSlug }> {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: LocaleSlug = isLocaleSlug(raw) ? raw : DEFAULT_LOCALE;
  return buildRootMetadata(locale, `/${locale}/`);
}

export default async function LocalizedRootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale: LocaleSlug = isLocaleSlug(raw) ? raw : DEFAULT_LOCALE;
  return (
    <RootDocumentLayout htmlLang={getBcp47Lang(locale)}>
      {children}
    </RootDocumentLayout>
  );
}
