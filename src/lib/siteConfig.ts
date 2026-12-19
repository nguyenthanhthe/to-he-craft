export interface SiteAuthor {
  name: string;
  role: string;
  id: string;
}

export interface SiteConfig {
  name: string;
  shortName: string;
  tagline: string;
  domain: string;
  shortDomain: string;
  url: string;
  repoUrl: string;
  productType: string;
  trackLabel: string;
  authors: SiteAuthor[];
}

export const SITE_CONFIG: SiteConfig = {
  name: 'Tò He Craft',
  shortName: 'Tò He Craft',
  tagline: 'Interactive Vietnamese folk rice-dough clay crafting & 7-language web game',
  domain: 'tohe-ulis.pages.dev',
  shortDomain: 'to-he-craft',
  url: 'https://tohe-ulis.pages.dev',
  repoUrl: 'https://github.com/nguyenthanhthe/to-he-craft',
  productType: 'Interactive Cultural Web Game',
  trackLabel: 'Open-Source Cultural Heritage Edition (AGPL-3.0-only)',
  authors: [
    { name: 'Nguyễn Thanh Thế', role: 'Creator & Maintainer', id: 'nguyenthanhthe' },
  ],
};
