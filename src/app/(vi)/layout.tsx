import type { ReactNode } from 'react';
import {
  AppDocumentShell,
  buildRootMetadata,
  sharedViewport,
} from '../AppDocumentShell';

export const viewport = sharedViewport;
export const metadata = buildRootMetadata('vi_VN');

export default function ViRootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <AppDocumentShell lang="vi">{children}</AppDocumentShell>;
}
