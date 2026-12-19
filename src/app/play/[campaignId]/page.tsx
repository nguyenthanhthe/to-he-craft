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

export default async function PlayCampaignPage({
  params,
}: PageProps<'/play/[campaignId]'>) {
  // Truyền params đã resolve xuống client — tránh useParams() làm Suspense
  // fallback treo vĩnh viễn trong static export (bug prerender/hydrate).
  const { campaignId } = await params;
  return <PlayCampaignClient campaignId={decodeURIComponent(campaignId)} />;
}
