import type { Metadata } from 'next';
import { SCENARIO_CAMPAIGNS, getCampaignOrLandmarkById } from '@/data/scenarios';
import { LANDMARKS } from '@/data/ulisCampusData';
import {
  SEO_OG_IMAGE_HEIGHT,
  SEO_OG_IMAGE_WIDTH,
  SEO_RUSH_OG_IMAGE_PATH,
} from '@/lib/seoLocales';
import { SITE_CONFIG } from '@/lib/siteConfig';
import { PlayCampaignClient } from './PlayCampaignClient';

export function generateStaticParams() {
  const ids = Array.from(
    new Set([
      ...SCENARIO_CAMPAIGNS.map((c) => c.id),
      ...LANDMARKS.map((l) => l.id),
      'ru-academic-moscow',
      'kr-sunbae-etiquette',
      'custom',
    ]),
  );
  return ids.map((campaignId) => ({ campaignId }));
}

export async function generateMetadata({
  params,
}: PageProps<'/play/[campaignId]'>): Promise<Metadata> {
  const { campaignId } = await params;
  const decodedId = decodeURIComponent(campaignId);
  const campaign = getCampaignOrLandmarkById(decodedId);
  const canonicalPath = `/play/${encodeURIComponent(decodedId)}`;

  const title = campaign
    ? `${campaign.title} | ${SITE_CONFIG.name}`
    : `Cultural Pragmatics Mission | ${SITE_CONFIG.name}`;
  const description = campaign
    ? `${campaign.description} (${campaign.languageBadge} · ${campaign.targetCulture})`
    : `Play interactive cross-cultural pragmatics missions and dialogue challenges on ${SITE_CONFIG.name}.`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      url: canonicalPath,
      siteName: SITE_CONFIG.name,
      title,
      description,
      images: [
        {
          url: SEO_RUSH_OG_IMAGE_PATH,
          width: SEO_OG_IMAGE_WIDTH,
          height: SEO_OG_IMAGE_HEIGHT,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [SEO_RUSH_OG_IMAGE_PATH],
    },
  };
}

export default async function PlayCampaignPage({
  params,
}: PageProps<'/play/[campaignId]'>) {
  // Truyền params đã resolve xuống client — tránh useParams() làm Suspense
  // fallback treo vĩnh viễn trong static export (bug prerender/hydrate).
  const { campaignId } = await params;
  return <PlayCampaignClient campaignId={decodeURIComponent(campaignId)} />;
}
