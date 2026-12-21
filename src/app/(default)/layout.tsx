import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import {
  buildRootMetadata,
  ROOT_VIEWPORT,
  RootDocumentLayout,
} from "@/components/RootDocumentLayout";

export const viewport: Viewport = ROOT_VIEWPORT;
export const metadata: Metadata = buildRootMetadata("en", "/");

export default function DefaultRootLayout({ children }: { children: ReactNode }) {
  return <RootDocumentLayout htmlLang="en">{children}</RootDocumentLayout>;
}
