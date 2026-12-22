import type { Metadata } from 'next';
import { getCampaignOrLandmarkById, SCENARIO_CAMPAIGNS } from '@/data/scenarios';
import { LANDMARKS } from '@/data/ulisCampusData';
import { RUSH_OG_IMAGE } from '@/lib/seo';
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
  const canonicalPath = `/play/${encodeURIComponent(decodedId)}`;

  if (decodedId === 'custom') {
    const title = `Kịch Bản Tùy Chỉnh | ${SITE_CONFIG.name}`;
    const description =
      'Chơi kịch bản giao tiếp đa văn hóa tùy chỉnh được tạo từ Quest Studio của Tò He Craft.';
    return {
      title,
      description,
      alternates: { canonical: canonicalPath },
      robots: { index: false, follow: false },
      openGraph: {
        type: 'website',
        locale: 'vi_VN',
        url: canonicalPath,
        siteName: SITE_CONFIG.name,
        title,
        description,
        images: [
          {
            url: RUSH_OG_IMAGE,
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [RUSH_OG_IMAGE],
      },
    };
  }

  const campaign = getCampaignOrLandmarkById(decodedId);
  const title = campaign
    ? `${campaign.title} | ${SITE_CONFIG.name}`
    : `Kịch Bản Văn Hóa ${decodedId} | ${SITE_CONFIG.name}`;
  const description = campaign
    ? campaign.description
    : `Khám phá tình huống giao tiếp liên văn hóa trên ${SITE_CONFIG.name}.`;

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: canonicalPath,
      siteName: SITE_CONFIG.name,
      title,
      description,
      images: [
        {
          url: RUSH_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [RUSH_OG_IMAGE],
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
