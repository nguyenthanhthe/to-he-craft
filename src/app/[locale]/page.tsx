import { ToHeGameRoot } from '@/game/components/ToHeGameRoot';
import {
  DEFAULT_LOCALE,
  isLocaleSlug,
  LOCALE_TO_GAME_LANG,
  SUPPORTED_LOCALES,
  type LocaleSlug,
} from '@/lib/locale';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ locale: LocaleSlug }> {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export default async function LocalizedHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  const locale: LocaleSlug = isLocaleSlug(raw) ? raw : DEFAULT_LOCALE;
  return (
    <ToHeGameRoot
      routeLocale={locale}
      initialLang={LOCALE_TO_GAME_LANG[locale]}
    />
  );
}
