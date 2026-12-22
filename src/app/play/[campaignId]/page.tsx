import type { Metadata } from 'next';
import { getCampaignById, SCENARIO_CAMPAIGNS } from '@/data/scenarios';
import { LANDMARKS } from '@/data/ulisCampusData';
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
  const path = `/play/${encodeURIComponent(decodedId)}`;
  const url = `${SITE_CONFIG.url}${path}`;
  const campaign = getCampaignById(decodedId);

  if (!campaign) {
    const title = `Kịch bản tùy chỉnh | ${SITE_CONFIG.name}`;
    const description =
      'Chơi kịch bản giao tiếp liên văn hóa tùy chỉnh được tạo từ Quest Studio.';
    return {
      title,
      description,
      alternates: { canonical: path },
      robots: { index: false, follow: false },
      openGraph: {
        type: 'website',
        locale: 'vi_VN',
        siteName: 'Tò He Studio',
        url,
        title,
        description,
        images: [
          {
            url: '/og/rush-phoenix.jpg',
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
        images: ['/og/rush-phoenix.jpg'],
      },
    };
  }

  const title = `${campaign.title} | ${SITE_CONFIG.name}`;
  const description = campaign.description;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      siteName: 'Tò He Studio',
      url,
      title,
      description,
      images: [
        {
          url: '/og/rush-phoenix.jpg',
          width: 1200,
          height: 630,
          alt: campaign.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/og/rush-phoenix.jpg'],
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
