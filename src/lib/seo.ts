import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/siteConfig';
import type { GameLangId } from '@/game/data/lexicon';
import { UI_STRINGS_V6 } from '@/game/data/uiStringsV6';

export type LocaleSlug = 'en' | 'ko' | 'ja' | 'fr' | 'zh' | 'ru' | 'vi';

export interface LocaleSeoConfig {
  slug: LocaleSlug;
  gameLang: GameLangId;
  htmlLang: string;
  hreflang: string;
  ogLocale: string;
  nativeName: string;
  title: string;
  description: string;
  ogImage: string;
  ogImageAlt: string;
}

export const DEFAULT_OG_IMAGE = '/og/og-default.jpg';
export const RUSH_OG_IMAGE = '/og/og-rush.jpg';

export const LOCALE_SLUGS: readonly LocaleSlug[] = [
  'en',
  'ko',
  'ja',
  'fr',
  'zh',
  'ru',
  'vi',
];

export const LOCALE_SEO_MAP: Record<LocaleSlug, LocaleSeoConfig> = {
  en: {
    slug: 'en',
    gameLang: 'en',
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    nativeName: 'English',
    title: UI_STRINGS_V6.en.docTitle,
    description:
      'Sculpt 10 Vietnamese folk rice-dough clay figurines on a woven bamboo tray, blend 5 natural plant dyes, and play in 7 languages with 217 neural voices — free in your browser.',
    ogImage: '/og/og-en.jpg',
    ogImageAlt: 'Tò He Craft — Vietnamese Folk Clay & 7-Language Studio preview card',
  },
  ko: {
    slug: 'ko',
    gameLang: 'kr',
    htmlLang: 'ko',
    hreflang: 'ko',
    ogLocale: 'ko_KR',
    nativeName: '한국어',
    title: UI_STRINGS_V6.kr.docTitle,
    description:
      '대나무 쟁반 위에서 10종의 베트남 전통 쌀점토 또헤를 빚고, 5가지 천연 염료를 섞어 7개국어 217개 원어민 음성과 함께 브라우저에서 무료로 즐겨보세요.',
    ogImage: '/og/og-ko.jpg',
    ogImageAlt: '또헤 크래프트 — 베트남 전통 쌀점토 & 7개국어 공방 미리보기',
  },
  ja: {
    slug: 'ja',
    gameLang: 'jp',
    htmlLang: 'ja',
    hreflang: 'ja',
    ogLocale: 'ja_JP',
    nativeName: '日本語',
    title: UI_STRINGS_V6.jp.docTitle,
    description:
      '竹ざるの上で10種類のベトナム伝統米粉細工「トーヘ」を成形し、5つの自然染料を調合。7言語・217種類のネイティブ音声付きでブラウザから無料で遊べます。',
    ogImage: '/og/og-ja.jpg',
    ogImageAlt: 'トーヘ工房 — ベトナム伝統米粉細工 & 7言語スタジオ プレビュー',
  },
  fr: {
    slug: 'fr',
    gameLang: 'fr',
    htmlLang: 'fr',
    hreflang: 'fr',
    ogLocale: 'fr_FR',
    nativeName: 'Français',
    title: UI_STRINGS_V6.fr.docTitle,
    description:
      'Modelez 10 figurines folkloriques vietnamiennes en pâte de riz sur un plateau en bambou, mélangez 5 teintures végétales et jouez en 7 langues avec 217 voix neuronales gratuites.',
    ogImage: '/og/og-fr.jpg',
    ogImageAlt: 'Tò He Craft — Atelier de Pâte de Riz & 7 Langues aperçu',
  },
  zh: {
    slug: 'zh',
    gameLang: 'cn',
    htmlLang: 'zh-CN',
    hreflang: 'zh-CN',
    ogLocale: 'zh_CN',
    nativeName: '中文',
    title: UI_STRINGS_V6.cn.docTitle,
    description:
      '在竹编托盘上亲手捏制10款越南传统糯米面人，调配5种天然植物颜料，畅玩7种语言与217条原生语音，浏览器免费即开即玩。',
    ogImage: '/og/og-zh.jpg',
    ogImageAlt: '面人匠坊 Tò He — 越南传统米粉工艺与七国语言 预览图',
  },
  ru: {
    slug: 'ru',
    gameLang: 'ru',
    htmlLang: 'ru',
    hreflang: 'ru',
    ogLocale: 'ru_RU',
    nativeName: 'Русский',
    title: UI_STRINGS_V6.ru.docTitle,
    description:
      'Лепите 10 вьетнамских народных фигурок из рисовой пасты на бамбуковом подносе, смешивайте 5 природных красителей и играйте на 7 языках с 217 озвучками бесплатно в браузере.',
    ogImage: '/og/og-ru.jpg',
    ogImageAlt: 'Мастерская То Хе — Вьетнамская лепка и 7 языков превью',
  },
  vi: {
    slug: 'vi',
    gameLang: 'vi',
    htmlLang: 'vi',
    hreflang: 'vi',
    ogLocale: 'vi_VN',
    nativeName: 'Tiếng Việt',
    title: UI_STRINGS_V6.vi.docTitle,
    description:
      'Nặn 10 mẫu Tò He bột gạo dân gian Việt Nam trên mẹt tre, pha 5 màu thực vật tự nhiên và khám phá 7 ngôn ngữ cùng 217 giọng đọc chuẩn miễn phí ngay trên trình duyệt.',
    ogImage: '/og/og-vi.jpg',
    ogImageAlt: 'Tò He Craft — Xưởng Nặn Tò He & 7 Ngôn Ngữ ảnh xem trước',
  },
};

export const ALL_LOCALE_CONFIGS: readonly LocaleSeoConfig[] = LOCALE_SLUGS.map(
  (slug) => LOCALE_SEO_MAP[slug],
);

export const ALL_IN_LANGUAGE_CODES: readonly string[] = ALL_LOCALE_CONFIGS.map(
  (locale) => locale.htmlLang,
);

export function isLocaleSlug(value: string): value is LocaleSlug {
  return (LOCALE_SLUGS as readonly string[]).includes(value);
}

export function getLocaleConfig(slug: string): LocaleSeoConfig | undefined {
  return isLocaleSlug(slug) ? LOCALE_SEO_MAP[slug] : undefined;
}

export function getLocaleStaticParams(): { lang: LocaleSlug }[] {
  return LOCALE_SLUGS.map((lang) => ({ lang }));
}

export function getLocalePath(slug: LocaleSlug): string {
  return `/${slug}/`;
}

export function getAbsoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return normalized === '/' ? SITE_CONFIG.url : `${SITE_CONFIG.url}${normalized}`;
}

export function buildHreflangLanguages(absolute = false): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of ALL_LOCALE_CONFIGS) {
    const path = getLocalePath(locale.slug);
    languages[locale.hreflang] = absolute ? getAbsoluteUrl(path) : path;
  }
  languages['x-default'] = absolute ? `${SITE_CONFIG.url}/` : '/';
  return languages;
}

export function buildDefaultHomeMetadata(): Metadata {
  const en = LOCALE_SEO_MAP.en;
  const alternateLocale = ALL_LOCALE_CONFIGS.filter(
    (l) => l.ogLocale !== en.ogLocale,
  ).map((l) => l.ogLocale);

  return {
    title: en.title,
    description: en.description,
    alternates: {
      canonical: '/',
      languages: buildHreflangLanguages(false),
    },
    openGraph: {
      type: 'website',
      locale: en.ogLocale,
      alternateLocale,
      url: SITE_CONFIG.url,
      siteName: SITE_CONFIG.name,
      title: en.title,
      description: en.description,
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: en.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: en.title,
      description: en.description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export function buildLocalizedMetadata(slug: LocaleSlug): Metadata {
  const locale = LOCALE_SEO_MAP[slug];
  const canonicalPath = getLocalePath(slug);
  const canonicalUrl = getAbsoluteUrl(canonicalPath);
  const alternateLocale = ALL_LOCALE_CONFIGS.filter(
    (l) => l.ogLocale !== locale.ogLocale,
  ).map((l) => l.ogLocale);

  return {
    metadataBase: new URL(SITE_CONFIG.url),
    title: locale.title,
    description: locale.description,
    authors: SITE_CONFIG.authors.map((author) => ({
      name: `${author.name} (${author.role})`,
    })),
    alternates: {
      canonical: canonicalPath,
      languages: buildHreflangLanguages(false),
    },
    openGraph: {
      type: 'website',
      locale: locale.ogLocale,
      alternateLocale,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      title: locale.title,
      description: locale.description,
      images: [
        {
          url: locale.ogImage,
          width: 1200,
          height: 630,
          alt: locale.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: locale.title,
      description: locale.description,
      images: [locale.ogImage],
    },
  };
}

export function buildGameJsonLd(slug?: LocaleSlug) {
  const locale = slug ? LOCALE_SEO_MAP[slug] : LOCALE_SEO_MAP.en;
  const pageUrl = slug ? getAbsoluteUrl(getLocalePath(slug)) : SITE_CONFIG.url;
  const imageUrl = getAbsoluteUrl(slug ? locale.ogImage : DEFAULT_OG_IMAGE);
  const authors = SITE_CONFIG.authors.map((author) => ({
    '@type': 'Person',
    name: author.name,
    url: SITE_CONFIG.repoUrl,
  }));

  return {
    '@context': 'https://schema.org',
    '@type': ['VideoGame', 'WebApplication'],
    name: locale.title,
    alternateName: SITE_CONFIG.name,
    description: locale.description,
    url: pageUrl,
    image: imageUrl,
    inLanguage: [...ALL_IN_LANGUAGE_CODES],
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any (Web Browser)',
    browserRequirements: 'Requires HTML5 Canvas & Web Audio API',
    genre: ['Cultural', 'Simulation', 'Educational', 'Casual'],
    playMode: 'SinglePlayer',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
    author: authors.length === 1 ? authors[0] : authors,
    publisher: authors[0],
  };
}
