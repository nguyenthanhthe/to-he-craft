/**
 * Localized PWA install prompt & offline status copy across all 7 supported app languages.
 * Store-free so it can be imported safely from the root layout's client PWA banner.
 */
import type { GameLangId } from '@/game/data/lexicon';

export interface PwaCopy {
  installTitle: string;
  installBody: string;
  installAction: string;
  iosTitle: string;
  iosBody: string;
  dismissLabel: string;
  offlineTitle: string;
  offlineBody: string;
}

export const PWA_COPY: Record<GameLangId, PwaCopy> = {
  vi: {
    installTitle: 'Cài đặt Tò He Craft',
    installBody: 'Thêm vào màn hình chính để nặn Tò He nhanh và chơi cả khi ngoại tuyến.',
    installAction: 'Cài đặt',
    iosTitle: 'Thêm vào màn hình chính',
    iosBody: 'Chạm biểu tượng Chia sẻ trên Safari, rồi chọn "Thêm vào MH chính".',
    dismissLabel: 'Đóng thông báo cài đặt',
    offlineTitle: 'Đang ngoại tuyến',
    offlineBody: 'Nặn Tò He tại máy vẫn hoạt động; tính năng trực tuyến sẽ tiếp tục khi có mạng.',
  },
  en: {
    installTitle: 'Install Tò He Craft',
    installBody: 'Add to your home screen for instant launch and offline sculpting.',
    installAction: 'Install',
    iosTitle: 'Add to Home Screen',
    iosBody: 'Tap Share in Safari, then choose "Add to Home Screen".',
    dismissLabel: 'Dismiss install prompt',
    offlineTitle: 'Offline mode',
    offlineBody: 'Local sculpting works offline; online features will resume when reconnected.',
  },
  kr: {
    installTitle: 'Tò He Craft 설치',
    installBody: '홈 화면에 추가하면 오프라인에서도 바로 빚고 즐길 수 있어요.',
    installAction: '설치',
    iosTitle: '홈 화면에 추가',
    iosBody: 'Safari에서 공유 버튼을 누른 뒤 "홈 화면에 추가"를 선택하세요.',
    dismissLabel: '설치 안내 닫기',
    offlineTitle: '오프라인 모드',
    offlineBody: '로컬 빚기는 오프라인에서도 작동하며, 온라인 기능은 연결 후 다시 실행됩니다.',
  },
  jp: {
    installTitle: 'Tò He Craft をインストール',
    installBody: 'ホーム画面に追加すると、オフラインでもすぐに造形を楽しめます。',
    installAction: 'インストール',
    iosTitle: 'ホーム画面に追加',
    iosBody: 'Safari の共有ボタンをタップし、「ホーム画面に追加」を選んでください。',
    dismissLabel: 'インストール案内を閉じる',
    offlineTitle: 'オフライン中',
    offlineBody: 'ローカル造形はオフラインで利用できます。オンライン機能は再接続後に再開します。',
  },
  fr: {
    installTitle: 'Installer Tò He Craft',
    installBody: 'Ajoutez l’app à votre écran d’accueil pour sculpter même hors ligne.',
    installAction: 'Installer',
    iosTitle: 'Ajouter à l’écran d’accueil',
    iosBody: 'Touchez Partager dans Safari, puis choisissez « Sur l’écran d’accueil ».',
    dismissLabel: 'Fermer l’invitation d’installation',
    offlineTitle: 'Mode hors ligne',
    offlineBody: 'La sculpture locale fonctionne hors ligne ; la synchronisation reprendra dès la reconnexion.',
  },
  cn: {
    installTitle: '安装 Tò He Craft',
    installBody: '添加到主屏幕，随时快速启动并在离线状态下捏制面人。',
    installAction: '安装',
    iosTitle: '添加到主屏幕',
    iosBody: '在 Safari 中轻点“分享”，然后选择“添加到主屏幕”。',
    dismissLabel: '关闭安装提示',
    offlineTitle: '离线模式',
    offlineBody: '本地捏制可离线使用；联网后将自动恢复在线功能。',
  },
  ru: {
    installTitle: 'Установить Tò He Craft',
    installBody: 'Добавьте на главный экран для быстрого запуска и лепки без сети.',
    installAction: 'Установить',
    iosTitle: 'На экран «Домой»',
    iosBody: 'Нажмите «Поделиться» в Safari и выберите «На экран “Домой”».',
    dismissLabel: 'Скрыть предложение установки',
    offlineTitle: 'Нет подключения',
    offlineBody: 'Локальная лепка работает офлайн; сетевые функции возобновятся после подключения.',
  },
};

export function resolvePwaLang(htmlLang: string | null | undefined): GameLangId {
  const normalized = (htmlLang ?? '').trim().toLowerCase();
  if (normalized.startsWith('vi')) return 'vi';
  if (normalized.startsWith('ko') || normalized === 'kr') return 'kr';
  if (normalized.startsWith('ja') || normalized === 'jp') return 'jp';
  if (normalized.startsWith('fr')) return 'fr';
  if (normalized.startsWith('zh') || normalized === 'cn') return 'cn';
  if (normalized.startsWith('ru')) return 'ru';
  if (normalized.startsWith('en')) return 'en';
  return 'vi';
}

export function getPwaCopy(htmlLang: string | null | undefined): PwaCopy {
  return PWA_COPY[resolvePwaLang(htmlLang)];
}
