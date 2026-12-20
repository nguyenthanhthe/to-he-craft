import type { Metadata } from 'next';
import { AnchorGridClient } from './AnchorGridClient';

export const metadata: Metadata = {
  title: 'QA · Accessory Anchors',
  robots: { index: false, follow: false, nocache: true },
};

/** Internal QA page: every mascot × accessory combo rendered with the production renderer. */
export default function QaAnchorsPage() {
  return <AnchorGridClient />;
}
