import type { ReactNode } from 'react';
import {
  AppDocumentShell,
  buildRootMetadata,
  sharedViewport,
} from '../AppDocumentShell';

export const viewport = sharedViewport;
export const metadata = buildRootMetadata('en_US');

export default function GameRootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <AppDocumentShell lang="en">{children}</AppDocumentShell>;
}
