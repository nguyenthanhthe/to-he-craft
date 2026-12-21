/**
 * Complete 7-language accessibility UI strings (`en`, `kr`, `jp`, `fr`, `cn`, `ru`, `vi`)
 * for Rush timer controls, voice captions, toast dismissal, and live-region announcements.
 */
import type { GameLangId } from './lexicon';

export interface GameA11yStrings {
  voiceCaptionRegionAria: string;
  voiceCaptionCloseAria: string;
  toastDismissAria: string;
  rushStartBtn: string;
  rushRelaxedToggle: string;
  rushRelaxedBadge: string;
  rushPauseBtn: string;
  rushResumeBtn: string;
  rushPausedBadge: string;
  rushExtendBtn: string;
  rushEndBtn: string;
  rushExtendAria: (remaining: number) => string;
  rushStartedNote: (relaxed: boolean) => string;
  rushPausedNote: string;
  rushResumedNote: string;
  rushExtendedNote: (seconds: number, remaining: number) => string;
  rushLowTimeWarn: (seconds: number) => string;
  rushGuestWarn: (seconds: number) => string;
  rushGuestLeftNote: string;
  postcardReadyNote: string;
  postcardSharedNote: string;
  postcardDownloadedNote: string;
  photoCapturedNote: string;
  photoSavedNote: string;
}

export const A11Y_STRINGS: Record<GameLangId, GameA11yStrings> = {
  en: {
    voiceCaptionRegionAria: 'Voice narration caption',
    voiceCaptionCloseAria: 'Dismiss voice caption',
    toastDismissAria: 'Dismiss notification',
    rushStartBtn: 'Start Rush',
    rushRelaxedToggle: 'Relaxed Timer',
    rushRelaxedBadge: 'No limit',
    rushPauseBtn: 'Pause',
    rushResumeBtn: 'Resume',
    rushPausedBadge: 'Paused',
    rushExtendBtn: '+20s',
    rushEndBtn: 'Finish',
    rushExtendAria: (remaining) => `Extend Rush timer by 20 seconds (${remaining} left)`,
    rushStartedNote: (relaxed) =>
      relaxed ? 'Festival Rush started with Relaxed Timer enabled.' : 'Festival Rush started. 60 seconds on the clock.',
    rushPausedNote: 'Rush timer paused.',
    rushResumedNote: 'Rush timer resumed.',
    rushExtendedNote: (seconds, remaining) =>
      `Added ${seconds} seconds to Rush timer. ${remaining} extensions remaining.`,
    rushLowTimeWarn: (seconds) =>
      `Warning: ${seconds} seconds left in Rush. Activate +20s to extend or Pause.`,
    rushGuestWarn: (seconds) =>
      `Warning: Guest patience has ${seconds} seconds left. Activate +20s to extend or Pause.`,
    rushGuestLeftNote: 'Guest left. Next guest arrived.',
    postcardReadyNote: 'Postcard is ready to share or download.',
    postcardSharedNote: 'Postcard shared.',
    postcardDownloadedNote: 'Postcard downloaded.',
    photoCapturedNote: 'Photo captured. Ready to save or retake.',
    photoSavedNote: 'Photo saved.',
  },
  kr: {
    voiceCaptionRegionAria: '음성 자막',
    voiceCaptionCloseAria: '음성 자막 닫기',
    toastDismissAria: '알림 닫기',
    rushStartBtn: '러시 시작',
    rushRelaxedToggle: '여유 타이머',
    rushRelaxedBadge: '무제한',
    rushPauseBtn: '일시정지',
    rushResumeBtn: '계속하기',
    rushPausedBadge: '일시정지됨',
    rushExtendBtn: '+20초',
    rushEndBtn: '종료',
    rushExtendAria: (remaining) => `러시 시간 20초 연장 (${remaining}회 남음)`,
    rushStartedNote: (relaxed) =>
      relaxed ? '여유 타이머로 축제 러시를 시작했습니다.' : '축제 러시를 시작했습니다. 제한 시간 60초입니다.',
    rushPausedNote: '러시 타이머가 일시정지되었습니다.',
    rushResumedNote: '러시 타이머가 다시 시작되었습니다.',
    rushExtendedNote: (seconds, remaining) =>
      `러시 시간이 ${seconds}초 연장되었습니다. 남은 연장 횟수 ${remaining}회.`,
    rushLowTimeWarn: (seconds) =>
      `주의: 러시 시간이 ${seconds}초 남았습니다. +20초 연장 또는 일시정지를 누르세요.`,
    rushGuestWarn: (seconds) =>
      `주의: 손님 인내심이 ${seconds}초 남았습니다. +20초 연장 또는 일시정지를 누르세요.`,
    rushGuestLeftNote: '손님이 떠났습니다. 다음 손님이 왔습니다.',
    postcardReadyNote: '엽서가 준비되었습니다. 공유하거나 저장하세요.',
    postcardSharedNote: '엽서를 공유했습니다.',
    postcardDownloadedNote: '엽서를 저장했습니다.',
    photoCapturedNote: '사진을 촬영했습니다. 저장하거나 다시 찍을 수 있습니다.',
    photoSavedNote: '사진을 저장했습니다.',
  },
  jp: {
    voiceCaptionRegionAria: '音声字幕',
    voiceCaptionCloseAria: '音声字幕を閉じる',
    toastDismissAria: '通知を閉じる',
    rushStartBtn: 'ラッシュ開始',
    rushRelaxedToggle: 'ゆったりタイマー',
    rushRelaxedBadge: '時間無制限',
    rushPauseBtn: '一時停止',
    rushResumeBtn: '再開',
    rushPausedBadge: '一時停止中',
    rushExtendBtn: '+20秒',
    rushEndBtn: '終了',
    rushExtendAria: (remaining) => `ラッシュ時間を20秒延長（残り${remaining}回）`,
    rushStartedNote: (relaxed) =>
      relaxed ? 'ゆったりタイマーでラッシュを開始しました。' : '祭りラッシュを開始しました。残り60秒です。',
    rushPausedNote: 'ラッシュタイマーを一時停止しました。',
    rushResumedNote: 'ラッシュタイマーを再開しました。',
    rushExtendedNote: (seconds, remaining) =>
      `時間を${seconds}秒延長しました。残り延長回数は${remaining}回です。`,
    rushLowTimeWarn: (seconds) =>
      `注意：ラッシュ残り${seconds}秒です。+20秒延長または一時停止できます。`,
    rushGuestWarn: (seconds) =>
      `注意：お客さんの待ち時間が残り${seconds}秒です。+20秒延長または一時停止できます。`,
    rushGuestLeftNote: 'お客さんが帰りました。次のお客さんが来ました。',
    postcardReadyNote: 'ポストカードの準備ができました。',
    postcardSharedNote: 'ポストカードを共有しました。',
    postcardDownloadedNote: 'ポストカードを保存しました。',
    photoCapturedNote: '写真を撮影しました。保存または撮り直しできます。',
    photoSavedNote: '写真を保存しました。',
  },
  fr: {
    voiceCaptionRegionAria: 'Sous-titres vocaux',
    voiceCaptionCloseAria: 'Fermer les sous-titres',
    toastDismissAria: 'Fermer la notification',
    rushStartBtn: 'Lancer le Rush',
    rushRelaxedToggle: 'Chrono libre',
    rushRelaxedBadge: 'Sans limite',
    rushPauseBtn: 'Pause',
    rushResumeBtn: 'Reprendre',
    rushPausedBadge: 'En pause',
    rushExtendBtn: '+20s',
    rushEndBtn: 'Terminer',
    rushExtendAria: (remaining) => `Prolonger le chrono de 20 secondes (${remaining} restantes)`,
    rushStartedNote: (relaxed) =>
      relaxed ? 'Rush lancé en mode chrono libre.' : 'Rush lancé. 60 secondes au compteur.',
    rushPausedNote: 'Chrono Rush en pause.',
    rushResumedNote: 'Chrono Rush repris.',
    rushExtendedNote: (seconds, remaining) =>
      `${seconds} secondes ajoutées au chrono. ${remaining} prolongations restantes.`,
    rushLowTimeWarn: (seconds) =>
      `Attention : ${seconds} secondes restantes. Utilisez +20s ou Pause.`,
    rushGuestWarn: (seconds) =>
      `Attention : patience du visiteur à ${seconds} secondes. Utilisez +20s ou Pause.`,
    rushGuestLeftNote: 'Le visiteur est parti. Un nouveau visiteur arrive.',
    postcardReadyNote: 'La carte postale est prête à partager ou télécharger.',
    postcardSharedNote: 'Carte postale partagée.',
    postcardDownloadedNote: 'Carte postale téléchargée.',
    photoCapturedNote: 'Photo capturée. Prête à enregistrer ou reprendre.',
    photoSavedNote: 'Photo enregistrée.',
  },
  cn: {
    voiceCaptionRegionAria: '语音字幕',
    voiceCaptionCloseAria: '关闭语音字幕',
    toastDismissAria: '关闭通知',
    rushStartBtn: '开始冲刺',
    rushRelaxedToggle: '轻松计时',
    rushRelaxedBadge: '不限时',
    rushPauseBtn: '暂停',
    rushResumeBtn: '继续',
    rushPausedBadge: '已暂停',
    rushExtendBtn: '+20秒',
    rushEndBtn: '结束',
    rushExtendAria: (remaining) => `冲刺时间延长20秒（剩余${remaining}次）`,
    rushStartedNote: (relaxed) =>
      relaxed ? '已开启轻松计时，节日冲刺开始。' : '节日冲刺开始，限时60秒。',
    rushPausedNote: '冲刺计时已暂停。',
    rushResumedNote: '冲刺计时已继续。',
    rushExtendedNote: (seconds, remaining) =>
      `已延长${seconds}秒，剩余延长次数${remaining}次。`,
    rushLowTimeWarn: (seconds) =>
      `提示：冲刺仅剩${seconds}秒，可点击+20秒延长或暂停。`,
    rushGuestWarn: (seconds) =>
      `提示：顾客耐心仅剩${seconds}秒，可点击+20秒延长或暂停。`,
    rushGuestLeftNote: '顾客已离开，下一位顾客到来。',
    postcardReadyNote: '明信片已生成，可分享或下载。',
    postcardSharedNote: '明信片已分享。',
    postcardDownloadedNote: '明信片已下载。',
    photoCapturedNote: '已拍照，可保存或重拍。',
    photoSavedNote: '照片已保存。',
  },
  ru: {
    voiceCaptionRegionAria: 'Субтитры озвучки',
    voiceCaptionCloseAria: 'Закрыть субтитры',
    toastDismissAria: 'Закрыть уведомление',
    rushStartBtn: 'Начать рывок',
    rushRelaxedToggle: 'Без таймера',
    rushRelaxedBadge: 'Без лимита',
    rushPauseBtn: 'Пауза',
    rushResumeBtn: 'Продолжить',
    rushPausedBadge: 'Пауза',
    rushExtendBtn: '+20с',
    rushEndBtn: 'Завершить',
    rushExtendAria: (remaining) => `Продлить таймер на 20 секунд (осталось ${remaining})`,
    rushStartedNote: (relaxed) =>
      relaxed ? 'Рывок начат в свободном режиме без таймера.' : 'Рывок начат. Осталось 60 секунд.',
    rushPausedNote: 'Таймер рывка на паузе.',
    rushResumedNote: 'Таймер рывка возобновлён.',
    rushExtendedNote: (seconds, remaining) =>
      `Добавлено ${seconds} секунд. Осталось продлений: ${remaining}.`,
    rushLowTimeWarn: (seconds) =>
      `Внимание: осталось ${seconds} секунд. Нажмите +20с или Пауза.`,
    rushGuestWarn: (seconds) =>
      `Внимание: терпение гостя истечёт через ${seconds} секунд. Нажмите +20с или Пауза.`,
    rushGuestLeftNote: 'Гость ушёл. Подошёл следующий гость.',
    postcardReadyNote: 'Открытка готова к отправке или скачиванию.',
    postcardSharedNote: 'Открытка отправлена.',
    postcardDownloadedNote: 'Открытка скачана.',
    photoCapturedNote: 'Фото сделано. Можно сохранить или переснять.',
    photoSavedNote: 'Фото сохранено.',
  },
  vi: {
    voiceCaptionRegionAria: 'Phụ đề giọng đọc',
    voiceCaptionCloseAria: 'Đóng phụ đề giọng đọc',
    toastDismissAria: 'Đóng thông báo',
    rushStartBtn: 'Bắt đầu Chạy Sô',
    rushRelaxedToggle: 'Thư thả (Không hẹn giờ)',
    rushRelaxedBadge: 'Không giới hạn',
    rushPauseBtn: 'Tạm dừng',
    rushResumeBtn: 'Tiếp tục',
    rushPausedBadge: 'Đang tạm dừng',
    rushExtendBtn: '+20 giây',
    rushEndBtn: 'Kết thúc',
    rushExtendAria: (remaining) => `Gia hạn thêm 20 giây (còn ${remaining} lần)`,
    rushStartedNote: (relaxed) =>
      relaxed
        ? 'Đã bắt đầu Chạy Sô ở chế độ thư thả không giới hạn thời gian.'
        : 'Đã bắt đầu Chạy Sô 60 giây.',
    rushPausedNote: 'Đã tạm dừng đồng hồ Chạy Sô.',
    rushResumedNote: 'Đã tiếp tục đồng hồ Chạy Sô.',
    rushExtendedNote: (seconds, remaining) =>
      `Đã cộng thêm ${seconds} giây. Còn ${remaining} lần gia hạn.`,
    rushLowTimeWarn: (seconds) =>
      `Cảnh báo: Chỉ còn ${seconds} giây! Bấm +20 giây để gia hạn hoặc Tạm dừng.`,
    rushGuestWarn: (seconds) =>
      `Cảnh báo: Khách sắp hết kiên nhẫn sau ${seconds} giây! Bấm +20 giây hoặc Tạm dừng.`,
    rushGuestLeftNote: 'Khách đã rời đi. Vị khách tiếp theo vừa tới.',
    postcardReadyNote: 'Bưu thiếp đã sẵn sàng để chia sẻ hoặc tải về.',
    postcardSharedNote: 'Đã chia sẻ bưu thiếp.',
    postcardDownloadedNote: 'Đã tải bưu thiếp xuống.',
    photoCapturedNote: 'Đã chụp ảnh. Sẵn sàng lưu hoặc chụp lại.',
    photoSavedNote: 'Đã lưu ảnh.',
  },
};

export function getA11yStrings(lang: GameLangId): GameA11yStrings {
  return A11Y_STRINGS[lang] ?? A11Y_STRINGS.en;
}
