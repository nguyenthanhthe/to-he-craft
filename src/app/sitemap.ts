import type { MetadataRoute } from 'next';
import { SCENARIO_CAMPAIGNS } from '@/data/scenarios';
import { LANDMARKS } from '@/data/ulisCampusData';
import { SITE_CONFIG } from '@/lib/siteConfig';
import {
  ALL_LOCALE_CONFIGS,
  buildHreflangLanguages,
  getAbsoluteUrl,
  getLocalePath,
} from '@/lib/seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const localeAlternates = { languages: buildHreflangLanguages(true) };

  const rootEntry: MetadataRoute.Sitemap = [
    {
      url: `${SITE_CONFIG.url}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1.0,
      alternates: localeAlternates,
    },
  ];

  const localizedEntries: MetadataRoute.Sitemap = ALL_LOCALE_CONFIGS.map(
    (locale) => ({
      url: getAbsoluteUrl(getLocalePath(locale.slug)),
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: localeAlternates,
    }),
  );

  const staticAppEntries: MetadataRoute.Sitemap = [
    {
      url: getAbsoluteUrl('/study'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: getAbsoluteUrl('/stage'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: getAbsoluteUrl('/profiles'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ];

  const campaignIds = Array.from(
    new Set([
      ...SCENARIO_CAMPAIGNS.map((c) => c.id),
      ...LANDMARKS.map((l) => l.id),
      'ru-academic-moscow',
      'kr-sunbae-etiquette',
    ]),
  );

  const playEntries: MetadataRoute.Sitemap = campaignIds.map((campaignId) => ({
    url: getAbsoluteUrl(`/play/${encodeURIComponent(campaignId)}`),
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [
    ...rootEntry,
    ...localizedEntries,
    ...staticAppEntries,
    ...playEntries,
  ];
}
