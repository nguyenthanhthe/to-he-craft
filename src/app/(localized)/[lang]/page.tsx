import { notFound } from 'next/navigation';
import { ToHeGameRoot } from '@/game/components/ToHeGameRoot';
import {
  buildGameJsonLd,
  getLocaleConfig,
  getLocaleStaticParams,
} from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return getLocaleStaticParams();
}

export default async function LocalizedHomePage({
  params,
}: PageProps<'/[lang]'>) {
  const { lang } = await params;
  const locale = getLocaleConfig(lang);
  if (!locale) notFound();

  const jsonLd = buildGameJsonLd(locale.slug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ToHeGameRoot initialLang={locale.gameLang} />
    </>
  );
}
