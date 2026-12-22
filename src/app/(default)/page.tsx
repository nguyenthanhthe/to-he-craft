import type { Metadata } from 'next';
import '@/studio/studio.css';
import { StudioEntry } from '@/studio/StudioEntry';
import { buildDefaultHomeMetadata, buildGameJsonLd } from '@/lib/seo';

export const metadata: Metadata = buildDefaultHomeMetadata();

export default function Home({}: PageProps<'/'>) {
  const jsonLd = buildGameJsonLd();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StudioEntry />
    </>
  );
}
