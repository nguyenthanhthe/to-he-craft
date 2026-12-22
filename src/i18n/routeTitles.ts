import type { GameLangId } from '@/game/data/lexicon';

export type SecondaryRouteKey =
  | 'stage'
  | 'study'
  | 'play'
  | 'account'
  | 'profiles'
  | 'review';

export const ROUTE_TITLES: Record<SecondaryRouteKey, Record<GameLangId, string>> = {
  stage: {
    en: 'Auditorium Tò He Bamboo Tray | Tò He Craft',
    kr: '강당 토헤 대나무 쟁반 | Tò He Craft',
    jp: '講堂トーヘ竹トレイ | Tò He Craft',
    fr: 'Plateau de Bambou Tò He en Direct | Tò He Craft',
    cn: '礼堂托黑竹盘墙 | Tò He Craft',
    ru: 'Зал То Хе — Бамбуковый поднос | Tò He Craft',
    vi: 'Mẹt Tò He Hội Trường | Tò He Craft',
  },
  study: {
    en: '6-Faculty Language Study Lab | Tò He Craft',
    kr: '6개 학부 언어 학습실 | Tò He Craft',
    jp: '6学部言語スタディラボ | Tò He Craft',
    fr: 'Laboratoire des 6 Facultés de Langues | Tò He Craft',
    cn: '六大语言学院学习室 | Tò He Craft',
    ru: 'Учебная лаборатория 6 факультетов | Tò He Craft',
    vi: 'Phòng Học Thuật 6 Khoa Festival | Tò He Craft',
  },
  play: {
    en: 'Interactive Dialogue Quest | Tò He Craft',
    kr: '인터랙티브 대화 퀘스트 | Tò He Craft',
    jp: '対話クエスト | Tò He Craft',
    fr: 'Quête de Dialogue Interactive | Tò He Craft',
    cn: '情景对话任务 | Tò He Craft',
    ru: 'Интерактивный диалоговый квест | Tò He Craft',
    vi: 'Nhiệm Vụ Hội Thoại | Tò He Craft',
  },
  account: {
    en: 'Learner Account | Tò He Craft',
    kr: '학습자 계정 | Tò He Craft',
    jp: '学習者アカウント | Tò He Craft',
    fr: 'Compte Apprenant | Tò He Craft',
    cn: '学习者账户 | Tò He Craft',
    ru: 'Аккаунт учащегося | Tò He Craft',
    vi: 'Tài khoản học viên | Tò He Craft',
  },
  profiles: {
    en: 'Learner Profiles | Tò He Craft',
    kr: '학습자 프로필 | Tò He Craft',
    jp: '学習者プロフィール | Tò He Craft',
    fr: 'Profils des Apprenants | Tò He Craft',
    cn: '学习者档案 | Tò He Craft',
    ru: 'Профили учащихся | Tò He Craft',
    vi: 'Tìm hồ sơ học viên | Tò He Craft',
  },
  review: {
    en: 'Mentor Content Review Portal | Tò He Craft',
    kr: '멘토 콘텐츠 검수 포털 | Tò He Craft',
    jp: 'メンター教材レビューポータル | Tò He Craft',
    fr: 'Portail de Révision Mentor | Tò He Craft',
    cn: '导师内容审核门户 | Tò He Craft',
    ru: 'Портал проверки контента менторами | Tò He Craft',
    vi: 'Cổng Thẩm Định Mentor Festival | Tò He Craft',
  },
};

export function resolveSecondaryRouteKey(pathname: string): SecondaryRouteKey | null {
  if (pathname === '/stage' || pathname.startsWith('/stage/')) return 'stage';
  if (pathname === '/study' || pathname.startsWith('/study/')) return 'study';
  if (pathname === '/play' || pathname.startsWith('/play/')) return 'play';
  if (pathname === '/account' || pathname.startsWith('/account/')) return 'account';
  if (pathname === '/profiles' || pathname.startsWith('/profiles/')) return 'profiles';
  if (pathname === '/review' || pathname.startsWith('/review/')) return 'review';
  return null;
}
