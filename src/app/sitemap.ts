import type { MetadataRoute } from 'next';
import { SCENARIO_CAMPAIGNS } from '@/data/scenarios';
import { LANDMARKS } from '@/data/ulisCampusData';
import {
  SEO_LOCALE_LIST,
  SEO_SITE_URL,
  buildHreflangAlternates,
} from '@/lib/seoLocales';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SEO_SITE_URL.replace(/\/+$/, '');
  const now = new Date();
  const localeAlternates = buildHreflangAlternates(base);

  const staticCampaignIds = Array.from(
    new Set([
      ...SCENARIO_CAMPAIGNS.map((c) => c.id),
      ...LANDMARKS.map((l) => l.id),
      'ru-academic-moscow',
      'kr-sunbae-etiquette',
    ]),
  );

  const rootEntry: MetadataRoute.Sitemap[number] = {
    url: `${base}/`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 1,
    alternates: {
      languages: localeAlternates,
    },
  };

  const localizedEntries: MetadataRoute.Sitemap = SEO_LOCALE_LIST.map((locale) => ({
    url: `${base}/${locale.urlSlug}/`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.9,
    alternates: {
      languages: localeAlternates,
    },
  }));

  const publicRouteEntries: MetadataRoute.Sitemap = [
    { url: `${base}/study`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/stage`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/account`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/profiles`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/review`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ];

  const campaignEntries: MetadataRoute.Sitemap = staticCampaignIds.map((campaignId) => ({
    url: `${base}/play/${encodeURIComponent(campaignId)}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [
    rootEntry,
    ...localizedEntries,
    ...publicRouteEntries,
    ...campaignEntries,
  ];
}
