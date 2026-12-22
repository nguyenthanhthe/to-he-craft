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
  name: 'Tò He Studio',
  shortName: 'Tò He Studio',
  tagline: '3D Vietnamese folk rice-dough clay sculpting game',
  domain: 'tohe-ulis.pages.dev',
  shortDomain: 'to-he-craft',
  url: 'https://tohe-ulis.pages.dev',
  repoUrl: 'https://github.com/nguyenthanhthe/to-he-craft',
  productType: '3D Folk Clay Sculpting Game',
  trackLabel: 'Open-Source Cultural Heritage Edition (Apache-2.0 source code)',
  authors: [
    { name: 'Nguyễn Thanh Thế', role: 'Creator & Maintainer', id: 'nguyenthanhthe' },
  ],
};
