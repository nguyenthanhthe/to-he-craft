import type { Metadata } from 'next';
import { SCENARIO_CAMPAIGNS } from '@/data/scenarios';
import { LANDMARKS } from '@/data/ulisCampusData';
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

  const campaign = SCENARIO_CAMPAIGNS.find((c) => c.id === decodedId);
  if (campaign) {
    return {
      title: campaign.title || campaign.name,
      description: campaign.description,
    };
  }

  const landmark = LANDMARKS.find((l) => l.id === decodedId);
  if (landmark) {
    return {
      title: `${landmark.name} — ${landmark.questTitle}`,
      description: `${landmark.questTitle} (${landmark.languageBadge}) cùng ${landmark.npcName} tại ${landmark.name}.`,
    };
  }

  if (decodedId === 'custom') {
    return {
      title: 'Kịch Bản Hội Thoại Tùy Chỉnh',
      description:
        'Thực hành kịch bản hội thoại 4 lượt tùy chỉnh từ Quest Studio với bộ chấm sắc thái văn hóa.',
    };
  }

  return {
    title: 'Nhiệm Vụ Hội Thoại',
    description:
      'Chọn một trong các chiến dịch giao tiếp 6 Khoa Ngôn ngữ hoặc không gian thực hành Festival.',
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
