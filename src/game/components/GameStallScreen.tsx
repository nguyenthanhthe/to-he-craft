/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Cozy Illustrated Tò He Stall Gameplay Screen (`GameStallScreen`).
 *
 * Implements the Stitch "Lacquer & Lantern" Design System (warm carved teak wood,
 * glowing honey-gold highlights, vermilion lacquer 3D buttons, parchment speech bubbles)
 * with ZERO white SaaS cards and ZERO Festival competition clutter!
 *
 * Key UX guarantees:
 *  - Prominent 1-tap 7-Language Bar (`EN KR JP FR CN RU VI`) in the top carved teak HUD:
 *    switching languages NEVER resets or loses the player's current Tò He clay!
 *  - Every dye, figurine, accessory, and greeting tap triggers a floating bilingual word
 *    bubble + pre-baked Neural MP3 native pronunciation (`<40ms`).
 *  - Zero-overflow `100dvh` layout tuned for BOTH Galaxy A03s (`384×853` mobile portrait)
 *    and Desktop (`1440×900` widescreen).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CalendarCheck,
  Camera,
  Check,
  Dices,
  Download,
  Flame,
  Globe,
  HelpCircle,
  Home,
  MessageSquareHeart,
  Mic,
  MicOff,
  Music,
  Palette,
  Scissors,
  Send,
  Shapes,
  Smile,
  Sparkles,
  Star,
  Timer,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  CLAY_FACES,
  CULTURAL_ACCESSORIES,
  FOLK_BASES,
} from '@/atelier/data/atelierCatalog';
import {
  ACCESSORY_IDS,
  createDefaultDna,
  FACE_IDS,
  FOLK_BASE_IDS,
  MAX_GROOVES,
  type AccessoryId,
  type AtelierLangId,
  type FaceId,
  type FigurineDNA,
  type FolkBaseId,
  type GrooveStroke,
  type PolitenessTier,
} from '@/atelier/engine/figurineDna';
import {
  getRecipeKey,
  mixPigments,
  PIGMENT_IDS,
  XUAN_LA_PIGMENTS,
  type PigmentId,
} from '@/atelier/engine/pigmentRecipes';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';
import { PostcardModal } from '@/atelier/components/PostcardModal';
import { submitFigurineToWall } from '@/atelier/lib/wallChannel';
import {
  FOLK_ORDER_PRESETS,
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  getDailyOrder,
  getMixedWord,
  type GameLangId,
  type GuestGreetingCard,
  type WordEntry,
} from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import {
  playGameSfx,
  playNativeVoice,
  unlockAndStartBgm,
} from '@/game/audio/soundEngine';
import {
  isVoiceRecognitionSupported,
  scoreSpokenMatch,
  startVoiceListen,
  type VoiceListenHandle,
} from '@/game/audio/voiceCoach';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { fireHeritageConfetti } from '@/game/engine/confettiBurst';
import type { CollectedToHe, UiLangMode } from '@/game/store/game-ui-store';
import {
  GameBenchCanvas,
  type FloatingWordCue,
  type GameBenchMode,
} from './GameBenchCanvas';
import { PhotoBoothModal } from './PhotoBoothModal';
import { InlineStarRatingBar } from './FeedbackModal';
import { cn } from '@/lib/utils';

export type PlayMode = 'orders' | 'rush' | 'daily' | 'free' | 'stage-express';
type CraftPhase = 'dye' | 'sculpt' | 'serve';
type SculptSubTab = 'shape' | 'acc' | 'comb' | 'face';

const PRESET_CARVES: readonly GrooveStroke[] = [
  [54, 130, 112, 154],
  [144, 154, 200, 130],
  [76, 174, 180, 174],
  [68, 96, 98, 120],
];

const CLAY_THUMB_PATH: Record<FolkBaseId, string> = {
  carp: '/game-art/clay-carp.webp',
  lotus: '/game-art/clay-lotus.webp',
  dragon: '/game-art/clay-dragon.webp',
  cat: '/game-art/clay-cat.webp',
  dragonfly: '/game-art/clay-dragonfly.webp',
  rabbit: '/game-art/clay-rabbit.webp',
  phoenix: '/game-art/clay-phoenix.webp',
  buffalo: '/game-art/clay-buffalo.webp',
  teu: '/game-art/clay-teu.webp',
  monkey: '/game-art/clay-monkey.webp',
};

const ACC_THUMB_PATH: Record<Exclude<AccessoryId, 'none'>, string> = {
  nonla: '/game-art/acc-nonla.webp',
  hanbok: '/game-art/acc-hanbok.webp',
  sensu: '/game-art/acc-sensu.webp',
  beret: '/game-art/acc-beret.webp',
  lantern: '/game-art/acc-lantern.webp',
  ushanka: '/game-art/acc-ushanka.webp',
};

const DYE_SPHERE_GRADIENTS: Record<PigmentId, string> = {
  rice: 'radial-gradient(circle at 32% 28%, #FFFFFF 0%, #F5ECD8 58%, #C4B08E 100%)',
  gac: 'radial-gradient(circle at 32% 28%, #FF8A80 0%, #D92B3A 56%, #7F151E 100%)',
  hoe: 'radial-gradient(circle at 32% 28%, #FFF0A8 0%, #EAB308 56%, #9A6704 100%)',
  cham: 'radial-gradient(circle at 32% 28%, #86EFAC 0%, #059669 56%, #064E3B 100%)',
  nhonoi: 'radial-gradient(circle at 32% 28%, #64748B 0%, #1E293B 58%, #090D16 100%)',
};

interface GameStallScreenProps {
  playMode: PlayMode;
  wallCode?: string;
  uiLang: GameLangId;
  uiLangMode: UiLangMode;
  learningLang: GameLangId;
  muted: boolean;
  bgmOn: boolean;
  glazeEnabled: boolean;
  bestRushScore: number;
  dailyStreak: number;
  showInitialCoach: boolean;
  collectionCount: number;
  onGoHome: () => void;
  onSwitchPlayMode: (nextMode: PlayMode) => void;
  onCycleUiLangMode: () => void;
  onSelectLearningLang: (lang: GameLangId) => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onToggleGlaze: () => void;
  onDismissCoach: () => void;
  onOpenAlbum: () => void;
  onOpenPhrasebook: () => void;
  onOpenFeedback: (initialStar?: number) => void;
  onDiscoverWord: (lang: GameLangId, audioKey: string) => void;
  onRecordRushScore: (score: number) => void;
  onCompleteDaily: (dateKey: string) => void;
  onSaveResult: (item: Omit<CollectedToHe, 'id' | 'createdAt'>) => void;
}

type MicFeedbackEvent =
  | { kind: 'listening'; phrase: string }
  | { kind: 'success'; score: number; spoken: string }
  | { kind: 'retry'; spoken: string }
  | { kind: 'denied' }
  | { kind: 'no-speech' };

function toStageLang(lang: GameLangId): AtelierLangId {
  return lang === 'vi' ? 'en' : lang;
}

export function GameStallScreen({
  playMode,
  wallCode = '',
  uiLang,
  uiLangMode,
  learningLang,
  muted,
  bgmOn,
  glazeEnabled,
  bestRushScore,
  dailyStreak,
  showInitialCoach,
  collectionCount,
  onGoHome,
  onSwitchPlayMode,
  onCycleUiLangMode,
  onSelectLearningLang,
  onToggleMute,
  onToggleBgm,
  onToggleGlaze,
  onDismissCoach,
  onOpenAlbum,
  onOpenPhrasebook,
  onOpenFeedback,
  onDiscoverWord,
  onRecordRushScore,
  onCompleteDaily,
  onSaveResult,
}: GameStallScreenProps) {
  const ui = getUiStrings(uiLang);
  const ui6 = getUiStringsV6(uiLang);
  const langProfile = GAME_LANG_PROFILES[learningLang];
  const isOrderDriven = playMode === 'orders' || playMode === 'daily' || playMode === 'rush';
  const dailyOrder = useMemo(() => getDailyOrder(), []);

  // Festival Rush 60s Arcade state (real Date.now() deadline so timer never drifts!)
  const [rushDeadline, setRushDeadline] = useState<number>(() =>
    playMode === 'rush' ? Date.now() + 60_000 : 0,
  );
  const [rushSecs, setRushSecs] = useState<number>(60);
  const [rushScore, setRushScore] = useState<number>(0);
  const [rushCombo, setRushCombo] = useState<number>(0);
  const [rushServed, setRushServed] = useState<number>(0);
  const [rushFinished, setRushFinished] = useState<boolean>(false);
  const [rushNewRecord, setRushNewRecord] = useState<boolean>(false);
  const rushScoreRef = useRef<number>(0);

  useEffect(() => {
    rushScoreRef.current = rushScore;
  }, [rushScore]);

  useEffect(() => {
    if (playMode !== 'rush' || rushFinished || rushDeadline === 0) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((rushDeadline - Date.now()) / 1000));
      setRushSecs(rem);
      if (rem <= 0) {
        window.clearInterval(id);
        setRushFinished(true);
        const finalScore = rushScoreRef.current;
        if (finalScore > bestRushScore && finalScore > 0) {
          setRushNewRecord(true);
        }
        onRecordRushScore(finalScore);
        playGameSfx('sfx-celebrate', 0.72);
        fireHeritageConfetti(finalScore >= 600 ? 'grand' : 'normal');
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [bestRushScore, onRecordRushScore, playMode, rushDeadline, rushFinished]);
  const langDisplayName =
    uiLang === 'vi'
      ? langProfile.nameVi
      : uiLang === 'en'
        ? langProfile.nameEn
        : langProfile.nameNative;
  const wordSubLabel = (w: WordEntry) =>
    uiLang === learningLang ? w.phonetic : uiLang === 'vi' ? w.meaningVi : w.meaningEn;
  const uiModeBadge =
    uiLangMode === 'match'
      ? ui.uiModeAuto
      : uiLangMode === 'vi'
        ? ui.uiModeVi
        : ui.uiModeEn;

  const [orderIdx, setOrderIdx] = useState(0);
  const currentOrder =
    playMode === 'daily'
      ? dailyOrder
      : FOLK_ORDER_PRESETS[orderIdx % FOLK_ORDER_PRESETS.length];

  const [phase, setPhase] = useState<CraftPhase>(
    playMode === 'orders' || playMode === 'daily' || playMode === 'rush' ? 'dye' : 'sculpt',
  );
  const [sculptTab, setSculptTab] = useState<SculptSubTab>('shape');
  const [hasStartedKnead, setHasStartedKnead] = useState(
    playMode !== 'orders' && playMode !== 'daily',
  );

  const [dna, setDna] = useState<FigurineDNA>(() =>
    createDefaultDna({
      baseId: playMode === 'orders' || playMode === 'daily' ? 'lotus' : 'carp',
      p1: playMode === 'orders' || playMode === 'daily' ? 'rice' : 'gac',
      p2: playMode === 'orders' || playMode === 'daily' ? 'rice' : 'hoe',
      mix: playMode === 'orders' || playMode === 'daily' ? 0 : 100,
      accId: playMode === 'orders' || playMode === 'daily' ? 'none' : 'nonla',
      lang: toStageLang(learningLang),
      seed: 20260831,
    }),
  );

  const dyeSlotRef = useRef<1 | 2>(1);
  const wordSeqRef = useRef(1);
  const [floatingWord, setFloatingWord] = useState<FloatingWordCue | null>(() => ({
    id: 1,
    word: langProfile.orderGreeting,
    lang: learningLang,
    accentHex: '#FDBA49',
  }));

  const [celebrationTick, setCelebrationTick] = useState(0);
  const [resetSimTick, setResetSimTick] = useState(0);
  const [handoverStatus, setHandoverStatus] = useState<'idle' | 'oops' | 'won'>('idle');
  const [lastPickedTier, setLastPickedTier] = useState<PolitenessTier | null>(null);
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(3);
  const [earnedVoiceBadge, setEarnedVoiceBadge] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const [micEvent, setMicEvent] = useState<MicFeedbackEvent | null>(null);
  const micHandleRef = useRef<VoiceListenHandle | null>(null);
  const [postcardPayload, setPostcardPayload] = useState<PostcardPayload | null>(null);
  const [photoBoothOpen, setPhotoBoothOpen] = useState(false);
  const [stagePlanted, setStagePlanted] = useState(false);
  const [stageSubmitting, setStageSubmitting] = useState(false);
  const [undoStack, setUndoStack] = useState<FigurineDNA[]>([]);
  const orderCompletedRef = useRef<boolean>(false);
  const squashUndoRecordedRef = useRef<boolean>(false);

  const culturalStory = useMemo(
    () => getCulturalBridge(dna.baseId, dna.accId, learningLang, uiLang),
    [dna.baseId, dna.accId, learningLang, uiLang],
  );

  // Reactive handover & mic feedback so switching languages immediately updates text (zero stale VN!)
  const handoverFeedback = useMemo(() => {
    if (handoverStatus === 'idle') return '';
    const pickedCard = lastPickedTier
      ? langProfile.handoverCards.find((c) => c.tier === lastPickedTier)
      : undefined;
    if (handoverStatus === 'oops') {
      if (uiLang === 'vi' && pickedCard) return pickedCard.hintVi;
      if (uiLang === 'en' && pickedCard) return pickedCard.hintEn;
      return ui.oopsToneHint;
    }
    if (uiLang === 'vi' && pickedCard) return pickedCard.hintVi;
    if (uiLang === 'en' && pickedCard) return pickedCard.hintEn;
    return currentOrder.role === 'elder' ? ui.wonRespectfulNote : ui.wonFriendlyNote;
  }, [currentOrder.role, handoverStatus, langProfile.handoverCards, lastPickedTier, ui, uiLang]);

  const micNote = useMemo(() => {
    if (!micEvent) return '';
    switch (micEvent.kind) {
      case 'listening':
        return ui.micListeningHint(langDisplayName, micEvent.phrase);
      case 'success':
        return ui.micSuccessNote(micEvent.score, micEvent.spoken);
      case 'retry':
        return ui.micRetryNote(micEvent.spoken);
      case 'denied':
        return ui.micDeniedNote;
      case 'no-speech':
        return ui.micNoSpeechNote;
    }
  }, [langDisplayName, micEvent, ui]);

  const pushUndo = useCallback((snapshot: FigurineDNA) => {
    setUndoStack((prev) => [...prev.slice(-19), snapshot]);
  }, []);

  const cancelVoiceMic = useCallback(() => {
    micHandleRef.current?.cancel();
    micHandleRef.current = null;
    setMicListening(false);
  }, []);

  const handleGlobalUndo = () => {
    if (undoStack.length === 0) return;
    cancelVoiceMic();
    playGameSfx('sfx-bamboo-tap', 0.55);
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    // Preserve active learning language so Undo never desyncs DNA language from active track
    setDna({ ...previous, lang: toStageLang(learningLang) });
  };

  // Abort & discard pending microphone callbacks + listening indicator on unmount or language/phase change
  useEffect(() => {
    return () => {
      cancelVoiceMic();
    };
  }, [learningLang, phase, cancelVoiceMic]);

  // Compact 3-step gentle coach overlay (only in normal Orders mode on first visit)
  const [coachStep, setCoachStep] = useState<number>(() =>
    showInitialCoach && playMode === 'orders' ? 0 : -1,
  );

  const announceWord = useCallback(
    (
      word: WordEntry,
      lang: GameLangId,
      accentHex?: string,
      speak = true,
      forceUnmute = false,
    ) => {
      wordSeqRef.current += 1;
      onDiscoverWord(lang, word.audioKey);
      setFloatingWord({
        id: wordSeqRef.current,
        word,
        lang,
        accentHex,
      });
      if (speak) {
        playNativeVoice(
          lang,
          word.audioKey,
          word.native,
          forceUnmute ? { forceUnmute: true } : undefined,
        );
      }
    },
    [onDiscoverWord],
  );

  /**
   * 1-TAP LIVE LANGUAGE SWITCH:
   * Preserves the player's current clay dough, colors, folk base, grooves, and accessories 100%!
   * Instantly switches UI + re-voices the currently active craft element in the newly selected language!
   */
  const handleSwitchLearningLang = (nextLang: GameLangId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-bamboo-tap', 0.52);
    setMicEvent(null);
    onSelectLearningLang(nextLang);
    setDna((prev) => ({ ...prev, lang: toStageLang(nextLang) }));
    const nextProf = GAME_LANG_PROFILES[nextLang];
    if (phase === 'dye') {
      const mixedWord = getMixedWord(nextLang, dna.p1, dna.p2);
      const blend = mixPigments(dna.p1, dna.p2, 1);
      announceWord(mixedWord, nextLang, blend.hex, true, true);
    } else if (phase === 'sculpt') {
      announceWord(
        nextProf.bases[dna.baseId],
        nextLang,
        mixPigments(dna.p1, dna.p2, 1).hex,
        true,
        true,
      );
    } else {
      announceWord(nextProf.orderGreeting, nextLang, '#FDBA49', true, true);
    }
  };

  const handleSelectPigment = (pigment: PigmentId) => {
    unlockAndStartBgm();
    setHasStartedKnead(true);
    playGameSfx('sfx-clay-pop', 0.65);

    pushUndo(dna);
    const slot = dyeSlotRef.current;
    dyeSlotRef.current = slot === 1 ? 2 : 1;
    const nextP1 = slot === 1 ? pigment : dna.p1;
    const nextP2 = slot === 2 ? pigment : dna.p2;

    setDna((prev) => ({
      ...prev,
      p1: nextP1,
      p2: nextP2,
      mix: playMode === 'orders' && phase === 'dye' ? 0 : 100,
    }));
    if (playMode === 'orders' && phase === 'dye') {
      setResetSimTick((t) => t + 1);
    }

    const blend = mixPigments(nextP1, nextP2, 1);
    const word = nextP1 === nextP2
      ? langProfile.dyes[pigment]
      : getMixedWord(learningLang, nextP1, nextP2);
    announceWord(word, learningLang, blend.hex, true);
  };

  const handleSelectBase = (baseId: FolkBaseId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.72);
    pushUndo(dna);
    setDna((prev) => ({ ...prev, baseId, mix: Math.max(prev.mix, 100) }));
    announceWord(langProfile.bases[baseId], learningLang, mixPigments(dna.p1, dna.p2, 1).hex, true);
  };

  const handleSelectAccessory = (accId: AccessoryId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.7);
    pushUndo(dna);
    setDna((prev) => ({ ...prev, accId }));
    if (accId !== 'none') {
      announceWord(langProfile.accessories[accId], learningLang, '#FDBA49', true);
    }
  };

  const handleSelectFace = (faceId: FaceId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-bamboo-tap', 0.6);
    pushUndo(dna);
    setDna((prev) => ({ ...prev, faceId }));
  };

  const handleAutoCarve = () => {
    unlockAndStartBgm();
    pushUndo(dna);
    const stroke = PRESET_CARVES[dna.grooves.length % PRESET_CARVES.length];
    setDna((prev) => ({
      ...prev,
      grooves: [...prev.grooves.slice(-(MAX_GROOVES - 1)), stroke],
    }));
    playGameSfx('sfx-comb-carve', 0.72);
  };

  const handleUndoGroove = () => {
    if (dna.grooves.length === 0) return;
    playGameSfx('sfx-bamboo-tap', 0.5);
    pushUndo(dna);
    setDna((prev) => ({ ...prev, grooves: prev.grooves.slice(0, -1) }));
  };

  const completeOrderVictory = (card: GuestGreetingCard, voiceAwarded: boolean) => {
    // Guard with order-scoped ref so simultaneous card click + late speech callback never double-saves
    if (orderCompletedRef.current) return;
    orderCompletedRef.current = true;
    cancelVoiceMic();

    const colorOk =
      getRecipeKey(dna.p1, dna.p2) === getRecipeKey(currentOrder.targetP1, currentOrder.targetP2);
    const baseOk = dna.baseId === currentOrder.targetBase;
    const accOk = dna.accId === currentOrder.targetAcc;
    const matched = Number(colorOk) + Number(baseOk) + Number(accOk);
    const stars: 1 | 2 | 3 = matched >= 3 ? 3 : matched === 2 ? 2 : 1;

    setEarnedStars(stars);
    setEarnedVoiceBadge(voiceAwarded);
    setLastPickedTier(card.tier);
    setHandoverStatus('won');
    setCelebrationTick((t) => t + 1);
    if (playMode === 'daily') {
      onCompleteDaily(dailyOrder.dateKey);
    }
    playGameSfx('sfx-whistle-tote', 0.76);
    fireHeritageConfetti(voiceAwarded || stars === 3 ? 'grand' : 'normal');
    window.setTimeout(() => playGameSfx('sfx-celebrate', 0.72), 160);
    window.setTimeout(
      () => announceWord(langProfile.cheerLine, learningLang, '#FDBA49', true),
      460,
    );
    onSaveResult({
      dna,
      lang: learningLang,
      orderId: currentOrder.id,
      stars,
      nativeLine: card.native,
      phonetic: card.phonetic,
      glossVi: card.meaningVi,
      glossEn: card.meaningEn,
      culturalTitleVi: culturalStory.titleVi,
      culturalTitleEn: culturalStory.titleEn,
      voiceBadge: voiceAwarded,
    });
  };

  const handlePickGreeting = (card: GuestGreetingCard) => {
    unlockAndStartBgm();
    const wantTier = currentOrder.targetTier;
    if (card.tier !== wantTier) {
      setLastPickedTier(card.tier);
      setHandoverStatus('oops');
      playGameSfx('sfx-oops-wood', 0.72);
      return;
    }
    completeOrderVictory(card, false);
  };

  const handleToggleVoiceMic = () => {
    unlockAndStartBgm();
    if (micListening) {
      cancelVoiceMic();
      return;
    }
    const targetCard =
      langProfile.handoverCards.find((c) => c.tier === currentOrder.targetTier) ??
      langProfile.handoverCards[1];
    setMicEvent({ kind: 'listening', phrase: targetCard.native });
    setMicListening(true);
    micHandleRef.current = startVoiceListen(learningLang, {
      onTranscript: (spoken) => {
        const res = scoreSpokenMatch(spoken, targetCard.native, targetCard.phonetic);
        if (res.matched) {
          setMicEvent({ kind: 'success', score: res.score, spoken: res.transcript });
          completeOrderVictory(targetCard, true);
        } else {
          playGameSfx('sfx-oops-wood', 0.65);
          setMicEvent({ kind: 'retry', spoken: res.transcript });
        }
      },
      onError: (reason) => {
        setMicEvent({ kind: reason === 'permission' ? 'denied' : 'no-speech' });
      },
      onEnd: () => {
        setMicListening(false);
        micHandleRef.current = null;
      },
    });
  };

  const handleNextOrder = () => {
    playGameSfx('sfx-bamboo-tap', 0.6);
    cancelVoiceMic();
    orderCompletedRef.current = false;
    const nextIdx = (orderIdx + 1) % FOLK_ORDER_PRESETS.length;
    setOrderIdx(nextIdx);
    setPhase('dye');
    setSculptTab('shape');
    setHasStartedKnead(false);
    setHandoverStatus('idle');
    setLastPickedTier(null);
    setEarnedVoiceBadge(false);
    setMicEvent(null);
    setUndoStack([]);
    dyeSlotRef.current = 1;
    setDna(
      createDefaultDna({
        baseId: 'lotus',
        p1: 'rice',
        p2: 'rice',
        mix: 0,
        accId: 'none',
        lang: toStageLang(learningLang),
        seed: (Date.now() ^ (nextIdx * 9973)) >>> 0,
      }),
    );
    setResetSimTick((t) => t + 1);
    announceWord(langProfile.orderGreeting, learningLang, '#FDBA49', true);
  };

  /** Fast-serve combo handler for Festival Rush 60s Arcade Mode! */
  const handleRushServeFast = () => {
    if (playMode !== 'rush' || rushFinished) return;
    unlockAndStartBgm();
    const colorOk =
      getRecipeKey(dna.p1, dna.p2) === getRecipeKey(currentOrder.targetP1, currentOrder.targetP2);
    const baseOk = dna.baseId === currentOrder.targetBase;
    const accOk = dna.accId === currentOrder.targetAcc;
    const matched = Number(colorOk) + Number(baseOk) + Number(accOk);
    const nextCombo = matched >= 2 ? rushCombo + 1 : 1;
    const mult = Math.min(4, nextCombo);
    const gained = (80 + matched * 60 + (matched === 3 ? 60 : 0)) * mult;

    setRushCombo(nextCombo);
    setRushServed((c) => c + 1);
    setRushScore((s) => s + gained);
    setCelebrationTick((t) => t + 1);
    playGameSfx(matched >= 2 ? 'sfx-whistle-tote' : 'sfx-clay-pop', 0.75);
    if (nextCombo >= 3 || matched === 3) {
      fireHeritageConfetti(nextCombo >= 3 ? 'grand' : 'normal');
    }
    const nextIdx = (orderIdx + 1) % FOLK_ORDER_PRESETS.length;
    setOrderIdx(nextIdx);
    setPhase('dye');
    setSculptTab('shape');
    dyeSlotRef.current = 1;
    announceWord(langProfile.cheerLine, learningLang, '#FDBA49', true);
  };

  const handleRestartRush = () => {
    playGameSfx('sfx-whistle-tote', 0.72);
    setRushScore(0);
    setRushCombo(0);
    setRushServed(0);
    setRushFinished(false);
    setRushNewRecord(false);
    setRushSecs(60);
    setRushDeadline(Date.now() + 60_000);
    setOrderIdx((i) => (i + 1) % FOLK_ORDER_PRESETS.length);
    setPhase('dye');
    setSculptTab('shape');
  };

  const handleRandomizeFree = () => {
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.72);
    pushUndo(dna);
    const p1 = PIGMENT_IDS[Math.floor(Math.random() * PIGMENT_IDS.length)];
    const p2 = PIGMENT_IDS[Math.floor(Math.random() * PIGMENT_IDS.length)];
    const baseId = FOLK_BASE_IDS[Math.floor(Math.random() * FOLK_BASE_IDS.length)];
    const accPool = ACCESSORY_IDS.filter((a) => a !== 'none');
    const accId = accPool[Math.floor(Math.random() * accPool.length)];
    const faceId = FACE_IDS[Math.floor(Math.random() * FACE_IDS.length)];
    setDna(
      createDefaultDna({
        baseId,
        p1,
        p2,
        mix: 100,
        accId,
        faceId,
        grooves: [PRESET_CARVES[0]],
        lang: toStageLang(learningLang),
        seed: Math.floor(Math.random() * 0xffffffff),
      }),
    );
    announceWord(langProfile.bases[baseId], learningLang, mixPigments(p1, p2, 1).hex, true);
  };

  const handleOpenPostcard = () => {
    playGameSfx('sfx-bamboo-tap', 0.6);
    const baseMeta = FOLK_BASES.find((b) => b.id === dna.baseId) ?? FOLK_BASES[0];
    const accMeta = CULTURAL_ACCESSORIES.find((a) => a.id === dna.accId);
    const winCard =
      langProfile.handoverCards.find((c) => c.tier === currentOrder.targetTier) ??
      langProfile.handoverCards[1];
    setPostcardPayload({
      dna,
      titleVi:
        dna.accId !== 'none' && accMeta
          ? `${baseMeta.nameVi} · ${accMeta.nameVi}`
          : baseMeta.nameVi,
      titleEn:
        dna.accId !== 'none' && accMeta
          ? `${baseMeta.nameEn} · ${accMeta.nameEn}`
          : baseMeta.nameEn,
      nativeLine: winCard.native,
      romanization: winCard.phonetic,
      glossVi: winCard.meaningVi,
      glossEn: winCard.meaningEn,
      culturalNote: culturalStory.title,
      locale: uiLang === 'vi' ? 'vi' : 'en',
    });
  };

  const handlePlantToStage = useCallback(async () => {
    if (!wallCode || stageSubmitting || stagePlanted) return;
    setStageSubmitting(true);
    playGameSfx('sfx-whistle-tote', 0.72);
    const res = await submitFigurineToWall(wallCode, {
      ...dna,
      mix: 100,
      lang: toStageLang(learningLang),
    });
    setStageSubmitting(false);
    if (res.ok) {
      setStagePlanted(true);
      setCelebrationTick((t) => t + 1);
      fireHeritageConfetti('normal');
      const winCard = langProfile.handoverCards[1];
      onSaveResult({
        dna,
        lang: learningLang,
        orderId: 'stage',
        stars: 3,
        nativeLine: winCard.native,
        phonetic: winCard.phonetic,
        glossVi: winCard.meaningVi,
        glossEn: winCard.meaningEn,
        culturalTitleVi: culturalStory.titleVi,
        culturalTitleEn: culturalStory.titleEn,
      });
    }
  }, [culturalStory.titleEn, culturalStory.titleVi, dna, langProfile.handoverCards, learningLang, onSaveResult, stagePlanted, stageSubmitting, wallCode]);

  // Target order match indicators
  const targetBlend = mixPigments(currentOrder.targetP1, currentOrder.targetP2, 1);
  const colorMatched =
    getRecipeKey(dna.p1, dna.p2) === getRecipeKey(currentOrder.targetP1, currentOrder.targetP2);
  const baseMatched = dna.baseId === currentOrder.targetBase;
  const accMatched = dna.accId === currentOrder.targetAcc;

  const benchMode: GameBenchMode =
    (playMode === 'orders' || playMode === 'daily') && phase === 'dye'
      ? hasStartedKnead
        ? 'knead'
        : 'raw'
      : 'sculpt';

  const shuffledCards = useMemo(() => {
    const shift = orderIdx % 3;
    const arr = [...langProfile.handoverCards];
    return [arr[shift], arr[(shift + 1) % 3], arr[(shift + 2) % 3]];
  }, [langProfile.handoverCards, orderIdx]);

  // Escape dismisses gentle coach
  useEffect(() => {
    if (coachStep < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCoachStep(-1);
        onDismissCoach();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [coachStep, onDismissCoach]);

  const coachCopy = ui.coachSteps;

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#1E1008] text-[#FBDCCE] select-none">
      {/* 1. TOP SLIM CARVED TEAK-WOOD HUD BAR (Stitch Lacquer & Lantern) */}
      <header className="teak-panel relative z-30 flex shrink-0 items-center justify-between gap-1 border-b border-[#C89F65]/30 px-1.5 py-1.5 sm:gap-1.5 sm:px-4 sm:py-2">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onGoHome();
            }}
            aria-label={ui.homeAria}
            className="teak-btn inline-flex size-9 items-center justify-center rounded-xl text-[#EBBF82] sm:size-10"
          >
            <Home className="size-4" aria-hidden="true" />
          </button>

          {undoStack.length > 0 && (
            <button
              type="button"
              onClick={handleGlobalUndo}
              aria-label={ui.undoAria}
              className="teak-btn inline-flex size-9 items-center justify-center rounded-xl text-[#FDBA49] sm:size-10"
            >
              <Undo2 className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Center: Prominent 1-Tap 7-Language Bar (EN KR JP FR CN RU VI) */}
        <nav
          aria-label={ui.learningLangAria}
          className="flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-full border border-[#C89F65]/25 bg-[#180B04]/90 p-0.5 no-scrollbar"
        >
          {GAME_LANG_ORDER.map((lang) => {
            const p = GAME_LANG_PROFILES[lang];
            const active = lang === learningLang;
            return (
              <button
                key={lang}
                type="button"
                data-lang-id={lang}
                onClick={() => handleSwitchLearningLang(lang)}
                aria-pressed={active}
                className={cn(
                  'min-h-8 shrink-0 cursor-pointer rounded-full px-1.5 font-mono text-[10px] font-extrabold transition-all sm:px-2.5 sm:text-xs',
                  active
                    ? 'bg-[#C93B2B] text-[#FFF5EE] shadow-[0_2px_0_#8F2418]'
                    : 'text-[#D7B8A8] hover:bg-[#37261D] hover:text-[#FFDDAF]',
                )}
              >
                {p.code}
              </button>
            );
          })}
        </nav>

        {/* Right: UI Mode (AUTO/VI/EN) + Music + Mute + Album + Help */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-testid="ui-mode-toggle"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onCycleUiLangMode();
            }}
            aria-label={ui.uiModeToggleAria}
            className="teak-btn inline-flex min-h-8 items-center gap-1 rounded-xl px-1.5 font-mono text-[9px] font-bold text-[#FDBA49] sm:min-h-10 sm:px-2.5 sm:text-[11px]"
          >
            <Globe className="hidden size-3.5 sm:inline" aria-hidden="true" />
            <span>{uiModeBadge}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBgm}
            aria-label={bgmOn ? ui.bgmOnAria : ui.bgmOffAria}
            aria-pressed={bgmOn && !muted}
            className={cn(
              'teak-btn hidden size-10 items-center justify-center rounded-xl md:inline-flex',
              bgmOn && !muted ? 'text-[#FDBA49]' : 'text-[#A98984]',
            )}
          >
            <Music className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? ui.unmuteAria : ui.muteAria}
            aria-pressed={muted}
            className="teak-btn inline-flex size-9 items-center justify-center rounded-xl sm:size-10"
          >
            {muted ? (
              <VolumeX className="size-4.5 text-[#FFB4A8]" aria-hidden="true" />
            ) : (
              <Volume2 className="size-4.5 text-[#FDBA49]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-testid="stall-phrasebook-btn"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onOpenPhrasebook();
            }}
            aria-label={ui6.phrasebookAria}
            className="teak-btn hidden size-10 items-center justify-center rounded-xl text-[#FDBA49] md:inline-flex"
          >
            <BookMarked className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="stall-feedback-btn"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onOpenFeedback(0);
            }}
            aria-label={ui6.feedbackAria}
            className="teak-btn hidden size-10 items-center justify-center rounded-xl text-[#FDBA49] lg:inline-flex"
          >
            <MessageSquareHeart className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onOpenAlbum();
            }}
            aria-label={ui.albumAria}
            className="teak-btn inline-flex min-h-9 items-center gap-1 rounded-xl px-2 font-mono text-xs font-bold text-[#FFDDAF] sm:min-h-10"
          >
            <BookOpen className="size-4 text-[#FDBA49]" aria-hidden="true" />
            <span className="tabular-nums">{collectionCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              setCoachStep(0);
            }}
            aria-label={ui.helpAria}
            className="teak-btn hidden size-10 items-center justify-center rounded-xl text-[#EBBF82] sm:inline-flex"
          >
            <HelpCircle className="size-4.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* 2. MAIN COZY GAME WORKSPACE (Portrait Mobile Stack | Balanced Desktop 2-Column) */}
      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-2 p-2 sm:p-3 lg:grid lg:grid-cols-12 lg:gap-3 lg:p-4">
        {/* LEFT HERO (Desktop col-span-7): Full-Height Illustrated Bamboo Craft Bench */}
        <section className="order-2 flex min-h-0 flex-1 flex-col lg:order-1 lg:col-span-7">
          <GameBenchCanvas
            mode={benchMode}
            dna={dna}
            uiLang={uiLang}
            learningLang={learningLang}
            combActive={phase === 'sculpt' && sculptTab === 'comb'}
            glaze={glazeEnabled}
            allowFlickToPlant={playMode === 'stage-express' && !stagePlanted}
            celebrationTick={celebrationTick}
            resetSimTick={resetSimTick}
            floatingWord={floatingWord}
            onMixChange={(mix) => setDna((prev) => (prev.mix === mix ? prev : { ...prev, mix }))}
            onAddGroove={(stroke) => {
              pushUndo(dna);
              setDna((prev) => ({
                ...prev,
                grooves: [...prev.grooves.slice(-(MAX_GROOVES - 1)), stroke],
              }));
            }}
            onFlickPlant={handlePlantToStage}
          />
        </section>

        {/* RIGHT / TOP+BOTTOM STALL COLUMN (Desktop col-span-5) */}
        <div className="contents lg:order-2 lg:col-span-5 lg:flex lg:min-h-0 lg:flex-col lg:gap-3">
          {/* UPPER GUEST COUNTER (Orders / Daily Mystery / Festival Rush 60s Arcade!) */}
          {isOrderDriven ? (
            <section className="teak-panel order-1 flex shrink-0 flex-col gap-1.5 rounded-2xl border border-[#C89F65]/35 p-1.5 sm:p-2.5 lg:order-none">
              {playMode === 'rush' && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FDBA49]/40 bg-[#180B04]/90 px-2.5 py-1 font-mono text-[11px] font-extrabold">
                  <span className={cn('inline-flex items-center gap-1', rushSecs <= 10 ? 'animate-pulse text-[#FF8A80]' : 'text-[#FDBA49]')}>
                    <Timer className="size-3.5" aria-hidden="true" />
                    <span>00:{String(rushSecs).padStart(2, '0')}</span>
                  </span>
                  <span className="text-[#FFDDAF]">
                    {ui6.rushScoreLabel} {rushScore}
                  </span>
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]', rushCombo >= 3 ? 'bg-[#C93B2B] text-[#FFF5EE]' : 'bg-[#37261D] text-[#FDBA49]')}>
                    <Flame className="size-3" aria-hidden="true" />
                    <span>×{Math.max(1, Math.min(4, rushCombo))} {rushCombo >= 3 ? ui6.rushFeverLabel : ''}</span>
                  </span>
                </div>
              )}
              {playMode === 'daily' && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FDBA49]/35 bg-[#180B04]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-[#FDBA49]">
                  <span className="inline-flex items-center gap-1">
                    <CalendarCheck className="size-3.5" aria-hidden="true" />
                    <span>{ui6.dailyTitle(dailyOrder.dateKey)}</span>
                  </span>
                  {dailyStreak > 0 && <span>{ui6.dailyStreakLabel(dailyStreak)}</span>}
                </div>
              )}
              <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="relative shrink-0">
                <div
                  className={cn(
                    'flex size-14 items-center justify-center overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-[#4A2F20] to-[#28180F] sm:size-20',
                    handoverStatus === 'won'
                      ? 'border-[#FDBA49] shadow-[0_0_16px_rgba(253,186,73,0.45)]'
                      : 'border-[#C89F65]/50',
                  )}
                >
                  <img
                    src={langProfile.guestPortrait}
                    alt={langProfile.guestName}
                    className={cn(
                      'h-full w-full object-contain transition-transform duration-300',
                      handoverStatus === 'won' && 'scale-108',
                    )}
                  />
                </div>
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#C93B2B] px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#FFF4ED] shadow">
                  {currentOrder.role === 'elder' ? ui.roleElder : ui.roleFriend}
                </span>
              </div>

              {/* Warm Parchment Speech Bubble */}
              <div className="parchment-card min-w-0 flex-1 rounded-xl px-2.5 py-1.5 text-[#291800] sm:py-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-serif text-xs font-extrabold text-[#5F410F] sm:text-sm">
                        {langProfile.guestName}
                      </span>
                      <span className="rounded bg-[#E8C88E]/70 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#442B00]">
                        {langProfile.nameNative}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs font-bold text-[#291800] sm:text-sm">
                      “{langProfile.orderGreeting.native}”
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="guest-speaker-btn"
                    onClick={() => {
                      unlockAndStartBgm();
                      announceWord(langProfile.orderGreeting, learningLang, '#FDBA49', true, true);
                    }}
                    aria-label={ui.hearGuestAria}
                    className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#C93B2B] text-[#FFF4ED] shadow-[0_2px_0_#8F2418] active:translate-y-[1px] sm:size-9"
                  >
                    <Volume2 className="size-4" aria-hidden="true" />
                  </button>
                </div>

                {/* 3 Clickable Visual Order Stamps (Tap any stamp to hear its target word!) */}
                <div className="mt-1 flex flex-wrap items-center gap-1 sm:mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      unlockAndStartBgm();
                      announceWord(
                        getMixedWord(learningLang, currentOrder.targetP1, currentOrder.targetP2),
                        learningLang,
                        targetBlend.hex,
                        true,
                        true,
                      );
                    }}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-transform active:scale-95',
                      colorMatched
                        ? 'border-[#2E7D4F] bg-[#DCFCE7] text-[#14532D]'
                        : 'border-[#C89F65]/60 bg-[#FFF8EA] text-[#442B00] hover:border-[#C93B2B]/60',
                    )}
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full border border-black/20"
                      style={{ backgroundColor: targetBlend.hex }}
                    />
                    <span>{getMixedWord(learningLang, currentOrder.targetP1, currentOrder.targetP2).native}</span>
                    {colorMatched && <Check className="size-3" aria-hidden="true" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      unlockAndStartBgm();
                      announceWord(
                        langProfile.bases[currentOrder.targetBase],
                        learningLang,
                        targetBlend.hex,
                        true,
                        true,
                      );
                    }}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-transform active:scale-95',
                      baseMatched
                        ? 'border-[#2E7D4F] bg-[#DCFCE7] text-[#14532D]'
                        : 'border-[#C89F65]/60 bg-[#FFF8EA] text-[#442B00] hover:border-[#C93B2B]/60',
                    )}
                  >
                    <img
                      src={CLAY_THUMB_PATH[currentOrder.targetBase]}
                      alt=""
                      className="size-3.5 shrink-0 object-contain"
                    />
                    <span>{langProfile.bases[currentOrder.targetBase].native}</span>
                    {baseMatched && <Check className="size-3" aria-hidden="true" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      unlockAndStartBgm();
                      announceWord(
                        langProfile.accessories[currentOrder.targetAcc],
                        learningLang,
                        '#FDBA49',
                        true,
                        true,
                      );
                    }}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-transform active:scale-95',
                      accMatched
                        ? 'border-[#2E7D4F] bg-[#DCFCE7] text-[#14532D]'
                        : 'border-[#C89F65]/60 bg-[#FFF8EA] text-[#442B00] hover:border-[#C93B2B]/60',
                    )}
                  >
                    <span>{langProfile.accessories[currentOrder.targetAcc].native}</span>
                    {accMatched && <Check className="size-3" aria-hidden="true" />}
                  </button>
                </div>
              </div>
              </div>
            </section>
          ) : (
            <section className="teak-panel order-1 flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-[#C89F65]/35 px-3 py-2 lg:order-none">
              <div className="min-w-0">
                <h2 className="truncate font-serif text-sm font-bold text-[#FFDDAF] sm:text-base">
                  {playMode === 'stage-express'
                    ? `${ui.stageExpressTitle} · #${wallCode}`
                    : ui.freeModeTitle}
                </h2>
                <p className="truncate text-[11px] text-[#E2BEB9]">
                  {ui.freeModeSub(langDisplayName)}
                </p>
              </div>
              {playMode === 'free' && (
                <button
                  type="button"
                  onClick={handleRandomizeFree}
                  className="teak-btn inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-[#FDBA49]"
                >
                  <Dices className="size-4" aria-hidden="true" />
                  <span>{ui.shuffleBtn}</span>
                </button>
              )}
            </section>
          )}

          {/* BOTTOM / LOWER CARVED WOODEN ARTISAN DRAWER */}
          <footer className="teak-panel order-3 flex max-h-[40dvh] shrink-0 flex-col gap-2 overflow-y-auto rounded-2xl border border-[#C89F65]/35 p-2 sm:p-3 lg:order-none lg:max-h-none lg:min-h-0 lg:flex-1 lg:gap-3 lg:overflow-hidden lg:p-4">
            {/* Phase Switcher Strip */}
            {!stagePlanted && !rushFinished && (
              <div className={cn('grid gap-1.5 rounded-xl bg-[#180B04]/85 p-1', playMode === 'rush' ? 'grid-cols-2' : 'grid-cols-3')}>
                {(
                  playMode === 'rush'
                    ? ([
                        { id: 'dye', label: ui.tabDye, icon: Palette },
                        { id: 'sculpt', label: ui.tabSculpt, icon: Shapes },
                      ] as const)
                    : playMode === 'orders' || playMode === 'daily'
                      ? ([
                          { id: 'dye', label: ui.tabDye, icon: Palette },
                          { id: 'sculpt', label: ui.tabSculpt, icon: Shapes },
                          { id: 'serve', label: ui.tabServe, icon: Send },
                        ] as const)
                      : ([
                          { id: 'dye', label: ui.tabFreeDye, icon: Palette },
                          { id: 'sculpt', label: ui.tabFreeSculpt, icon: Shapes },
                          { id: 'serve', label: ui.tabFreeFinish, icon: Sparkles },
                        ] as const)
                ).map(({ id, label, icon: Icon }) => {
                  const active = phase === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-phase-tab={id}
                      onClick={() => {
                        unlockAndStartBgm();
                        playGameSfx('sfx-bamboo-tap', 0.5);
                        setPhase(id);
                      }}
                      className={cn(
                        'inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-lg text-xs font-bold transition-all',
                        active
                          ? 'bg-[#433127] text-[#FDBA49] shadow-[inset_0_1px_0_rgba(255,221,175,0.22)] ring-1 ring-[#FDBA49]/45'
                          : 'text-[#C8A89A] hover:text-[#F6EBD8]',
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* FESTIVAL RUSH FINALE SUMMARY */}
            {playMode === 'rush' && rushFinished ? (
              <div className="flex flex-1 flex-col justify-between gap-2.5 py-1 text-center">
                <div className="parchment-card space-y-1 rounded-xl px-3.5 py-3 text-[#291800]">
                  <div className="flex items-center justify-center gap-1.5">
                    <Flame className="size-4 text-[#C93B2B]" aria-hidden="true" />
                    <h3 className="font-serif text-base font-extrabold text-[#291800]">
                      {ui6.rushTimeUpTitle}
                    </h3>
                  </div>
                  <p className="font-mono text-3xl font-extrabold text-[#C93B2B] tabular-nums">
                    {rushScore}
                  </p>
                  <div className="flex items-center justify-center gap-2 font-mono text-[11px] font-bold text-[#5F410F]">
                    <span>{ui6.rushOrdersDone(rushServed)}</span>
                    <span>·</span>
                    <span>{ui6.rushBestLabel} {Math.max(bestRushScore, rushScore)}</span>
                    {rushNewRecord && (
                      <span className="rounded-full bg-[#C93B2B] px-2 py-0.5 text-[10px] text-[#FFF5EE]">
                        {ui6.rushNewRecordBadge}
                      </span>
                    )}
                  </div>
                </div>
                <InlineStarRatingBar uiLang={uiLang} onPickStar={(s) => onOpenFeedback(s)} />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSwitchPlayMode('orders')}
                    className="teak-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FFDDAF]"
                  >
                    <span>{ui6.rushBackOrdersBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartRush}
                    className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-[#FFF5EE]"
                  >
                    <Flame className="size-4" aria-hidden="true" />
                    <span>{ui6.rushPlayAgainBtn}</span>
                  </button>
                </div>
              </div>
            ) : playMode === 'stage-express' && stagePlanted ? (
              <div className="flex flex-col items-center gap-2.5 py-2 text-center">
                <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#2E7D4F]/30 text-[#86EFAC] ring-1 ring-[#86EFAC]/40">
                  <Award className="size-6" aria-hidden="true" />
                </div>
                <p className="font-serif text-base font-bold text-[#FFDDAF]">
                  {ui.plantedStageTitle}
                </p>
                <div className="grid w-full grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPostcard}
                    className="teak-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FDBA49]"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    <span>{ui.postcardShortBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStagePlanted(false);
                      handleRandomizeFree();
                    }}
                    className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FFF4ED]"
                  >
                    <Sparkles className="size-4" aria-hidden="true" />
                    <span>{ui.sculptAnotherBtn}</span>
                  </button>
                </div>
              </div>
            ) : phase === 'dye' ? (
              /* PHASE 1: 5 GLOSSY NATURAL FOLK CLAY DYE BALLS + LOCALIZED RECIPE CARD */
              <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-3.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#EBBF82] lg:text-xs">
                  <span>{ui.dyePrompt}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#180B04]/80 px-2 py-0.5 font-mono text-[10px] text-[#FFDDAF]">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: mixPigments(dna.p1, dna.p2, 1).hex }} />
                    <span>{getMixedWord(learningLang, dna.p1, dna.p2).native}</span>
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5 rounded-xl bg-[#180B04]/75 p-2 lg:gap-2 lg:p-3">
                  {XUAN_LA_PIGMENTS.map((pig) => {
                    const selected = dna.p1 === pig.id || dna.p2 === pig.id;
                    const dyeWord = langProfile.dyes[pig.id];
                    return (
                      <button
                        key={pig.id}
                        type="button"
                        data-dye-id={pig.id}
                        onClick={() => handleSelectPigment(pig.id)}
                        className="flex min-h-12 cursor-pointer flex-col items-center gap-1 rounded-xl py-1 transition-transform active:scale-92"
                      >
                        <span
                          className={cn(
                            'size-10 rounded-full transition-all sm:size-12 lg:size-14',
                            selected
                              ? 'scale-105 ring-2 ring-[#FDBA49] shadow-[0_0_14px_rgba(253,186,73,0.5)]'
                              : 'ring-1 ring-white/20',
                          )}
                          style={{ background: DYE_SPHERE_GRADIENTS[pig.id] }}
                        />
                        <span className="max-w-full truncate text-[10px] font-bold text-[#FFDDAF] lg:text-xs">
                          {dyeWord.native}
                        </span>
                        <span className="hidden max-w-full truncate text-[10px] text-[#C8A89A] lg:block">
                          {wordSubLabel(dyeWord)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Desktop Dye Mixing Formula Card (100% localized, zero stray VN!) */}
                {(() => {
                  const blend = mixPigments(dna.p1, dna.p2, 1);
                  const w1 = langProfile.dyes[dna.p1];
                  const w2 = langProfile.dyes[dna.p2];
                  const wm = getMixedWord(learningLang, dna.p1, dna.p2);
                  const formulaLine =
                    uiLang === 'vi'
                      ? `${w1.meaningVi} + ${w2.meaningVi} → ${wm.meaningVi}`
                      : uiLang === 'en'
                        ? `${w1.meaningEn} + ${w2.meaningEn} → ${wm.meaningEn}`
                        : `${w1.native} + ${w2.native} → ${wm.native}`;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        unlockAndStartBgm();
                        announceWord(wm, learningLang, blend.hex, true, true);
                      }}
                      className="hidden cursor-pointer flex-col gap-2 rounded-2xl border border-[#C89F65]/30 bg-[#180B04]/75 p-3.5 text-left transition-colors hover:border-[#FDBA49]/60 lg:flex"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C89F65]">
                          {ui.formulaHeading}
                        </span>
                        <Volume2 className="size-4 text-[#FDBA49]" aria-hidden="true" />
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="size-8 shrink-0 rounded-full ring-1 ring-white/25"
                          style={{ background: DYE_SPHERE_GRADIENTS[dna.p1] }}
                        />
                        <span className="font-mono text-sm font-bold text-[#C89F65]">+</span>
                        <span
                          className="size-8 shrink-0 rounded-full ring-1 ring-white/25"
                          style={{ background: DYE_SPHERE_GRADIENTS[dna.p2] }}
                        />
                        <ArrowRight className="size-4 shrink-0 text-[#FDBA49]" aria-hidden="true" />
                        <span
                          className="size-10 shrink-0 rounded-full ring-2 ring-[#FDBA49]/80"
                          style={{ backgroundColor: blend.hex }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-serif text-base font-extrabold text-[#FFDDAF]">
                            {wm.native}
                          </div>
                          <div className="truncate font-mono text-[11px] font-semibold text-[#FDBA49]">
                            {wm.phonetic}
                          </div>
                          <div className="truncate text-xs text-[#E2BEB9]">
                            {formulaLine}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })()}

                {/* Desktop Gentle Kneading Tip Plaque */}
                <div className="hidden items-center gap-2.5 rounded-xl border border-[#C89F65]/20 bg-[#2C1C13]/70 px-3 py-2.5 text-xs text-[#E2BEB9] lg:flex">
                  <Sparkles className="size-4 shrink-0 text-[#FDBA49]" aria-hidden="true" />
                  <span>{ui.kneadTipDesktop}</span>
                </div>

                <button
                  type="button"
                  data-testid="to-sculpt-btn"
                  onClick={() => {
                    unlockAndStartBgm();
                    playGameSfx('sfx-clay-pop', 0.68);
                    setDna((prev) => ({ ...prev, mix: Math.max(prev.mix, 100) }));
                    setPhase('sculpt');
                    announceWord(langProfile.bases[dna.baseId], learningLang, mixPigments(dna.p1, dna.p2, 1).hex, true);
                  }}
                  className="lacquer-btn mt-auto inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold text-[#FFF4ED] lg:min-h-13"
                >
                  <span>{ui.toSculptCta}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : phase === 'sculpt' ? (
              /* PHASE 2: REAL SPRITE BASE PICKER, ACCESSORIES, BAMBOO COMB & EXPRESSION */
              <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-3">
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'shape', label: ui.sculptTabShape, icon: Shapes },
                      { id: 'acc', label: ui.sculptTabAcc, icon: Sparkles },
                      { id: 'comb', label: ui.sculptTabComb, icon: Scissors },
                      { id: 'face', label: ui.sculptTabMood, icon: Smile },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      data-sculpt-tab={id}
                      onClick={() => {
                        playGameSfx('sfx-bamboo-tap', 0.5);
                        setSculptTab(id);
                      }}
                      className={cn(
                        'inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border text-[11px] font-bold transition-all lg:min-h-10 lg:text-xs',
                        sculptTab === id
                          ? 'border-[#FDBA49]/70 bg-[#48352B] text-[#FDBA49]'
                          : 'border-[#C89F65]/25 bg-[#1E1008]/75 text-[#D7B8A8]',
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>

                {sculptTab === 'shape' && (
                  <div className="grid max-h-[168px] grid-cols-3 gap-1.5 overflow-y-auto pr-0.5 lg:max-h-[396px] lg:grid-cols-2 lg:gap-2">
                    {FOLK_BASES.map((b) => {
                      const active = dna.baseId === b.id;
                      const w = langProfile.bases[b.id];
                      return (
                        <button
                          key={b.id}
                          type="button"
                          data-base-id={b.id}
                          onClick={() => handleSelectBase(b.id)}
                          className={cn(
                            'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-left transition-all active:scale-96 lg:min-h-16 lg:gap-2.5 lg:px-3 lg:py-2',
                            active
                              ? 'border-[#FDBA49] bg-[#4A2F20] text-[#FFDDAF] shadow-[0_0_12px_rgba(253,186,73,0.3)]'
                              : 'border-[#C89F65]/25 bg-[#1E1008]/80 text-[#E2BEB9] hover:bg-[#37261D]',
                          )}
                        >
                          <img
                            src={CLAY_THUMB_PATH[b.id]}
                            alt=""
                            className="size-8 shrink-0 object-contain lg:size-11"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] font-bold lg:text-sm">
                              {w.native}
                            </div>
                            <div className="hidden truncate text-[10px] text-[#C8A89A] lg:block">
                              {wordSubLabel(w)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {sculptTab === 'acc' && (
                  <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-2 lg:gap-2">
                    {CULTURAL_ACCESSORIES.filter((a) => a.id !== 'none').map((acc) => {
                      const id = acc.id as Exclude<AccessoryId, 'none'>;
                      const active = dna.accId === id;
                      const w = langProfile.accessories[id];
                      return (
                        <button
                          key={id}
                          type="button"
                          data-acc-id={id}
                          onClick={() => handleSelectAccessory(active ? 'none' : id)}
                          className={cn(
                            'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-left transition-all active:scale-96 lg:min-h-16 lg:gap-2.5 lg:px-3 lg:py-2',
                            active
                              ? 'border-[#FDBA49] bg-[#4A2F20] text-[#FFDDAF] shadow-[0_0_12px_rgba(253,186,73,0.3)]'
                              : 'border-[#C89F65]/25 bg-[#1E1008]/80 text-[#E2BEB9] hover:bg-[#37261D]',
                          )}
                        >
                          <img
                            src={ACC_THUMB_PATH[id]}
                            alt=""
                            className="size-7 shrink-0 object-contain lg:size-10"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] font-bold lg:text-sm">
                              {w.native}
                            </div>
                            <div className="hidden truncate text-[10px] text-[#C8A89A] lg:block">
                              {wordSubLabel(w)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {sculptTab === 'comb' && (
                  <div className="space-y-2 rounded-xl bg-[#180B04]/70 p-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#EBBF82]">
                      <span>{ui.plumpnessLabel}</span>
                      <input
                        type="range"
                        min={-25}
                        max={25}
                        value={dna.squash}
                        onPointerDown={() => {
                          squashUndoRecordedRef.current = false;
                        }}
                        onKeyDown={() => {
                          if (!squashUndoRecordedRef.current) {
                            squashUndoRecordedRef.current = true;
                            pushUndo(dna);
                          }
                        }}
                        onBlur={() => {
                          squashUndoRecordedRef.current = false;
                        }}
                        onChange={(e) => {
                          if (!squashUndoRecordedRef.current) {
                            squashUndoRecordedRef.current = true;
                            pushUndo(dna);
                          }
                          setDna((prev) => ({ ...prev, squash: Number(e.target.value) }));
                        }}
                        aria-label={ui.plumpnessLabel}
                        className="h-2 w-32 accent-[#FDBA49]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={handleAutoCarve}
                        className="teak-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold text-[#FDBA49]"
                      >
                        <Wand2 className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{ui.autoCarveBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleUndoGroove}
                        disabled={dna.grooves.length === 0}
                        className="teak-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold text-[#E2BEB9] disabled:opacity-40"
                      >
                        <Undo2 className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {ui.undoGrooveBtn} ({dna.grooves.length}/{MAX_GROOVES})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playGameSfx('sfx-clay-pop', 0.55);
                          onToggleGlaze();
                        }}
                        aria-pressed={glazeEnabled}
                        className={cn(
                          'teak-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold',
                          glazeEnabled
                            ? 'text-[#86EFAC] ring-1 ring-[#22C55E]/60'
                            : 'text-[#FDBA49]',
                        )}
                      >
                        <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {glazeEnabled ? ui6.glazeOnLabel : ui6.glazeOffLabel}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {sculptTab === 'face' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {CLAY_FACES.map((f) => {
                      const active = dna.faceId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => handleSelectFace(f.id)}
                          className={cn(
                            'min-h-11 cursor-pointer rounded-xl border px-3 text-xs font-bold transition-all',
                            active
                              ? 'border-[#FDBA49] bg-[#4A2F20] text-[#FFDDAF]'
                              : 'border-[#C89F65]/25 bg-[#1E1008]/80 text-[#E2BEB9]',
                          )}
                        >
                          {ui.faces[f.id]}
                        </button>
                      );
                    })}
                  </div>
                )}

                {playMode === 'rush' ? (
                  <button
                    type="button"
                    data-testid="rush-serve-btn"
                    onClick={handleRushServeFast}
                    className="lacquer-btn mt-auto inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold text-[#FFF4ED] lg:min-h-13"
                  >
                    <Flame className="size-4" aria-hidden="true" />
                    <span>{ui6.rushServeFastBtn}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                ) : playMode === 'stage-express' ? (
                  <button
                    type="button"
                    onClick={() => void handlePlantToStage()}
                    disabled={stageSubmitting}
                    className="lacquer-btn mt-auto inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold text-[#FFF4ED] lg:min-h-13"
                  >
                    <Send className="size-4" aria-hidden="true" />
                    <span>{ui.plantStageCta}</span>
                  </button>
                ) : playMode === 'free' ? (
                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="open-ar-booth"
                      onClick={() => {
                        playGameSfx('sfx-bamboo-tap', 0.6);
                        setPhotoBoothOpen(true);
                      }}
                      className="teak-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#FDBA49] lg:min-h-13"
                    >
                      <Camera className="size-4" aria-hidden="true" />
                      <span>{ui.arPhotoShortBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenPostcard}
                      className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-[#FFF4ED] lg:min-h-13"
                    >
                      <Download className="size-4" aria-hidden="true" />
                      <span>{ui.postcardShortBtn}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="to-serve-btn"
                    onClick={() => {
                      playGameSfx('sfx-bamboo-tap', 0.6);
                      setPhase('serve');
                    }}
                    className="lacquer-btn mt-auto inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold text-[#FFF4ED] lg:min-h-13"
                  >
                    <span>{ui.toServeCta}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : (
              /* PHASE 3: SERVE / POLITENESS HANDOVER WITH VOICE PREVIEW */
              <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-3">
                {playMode !== 'orders' && playMode !== 'daily' ? (
                  <div className="flex flex-col gap-2 py-1">
                    <button
                      type="button"
                      onClick={handleOpenPostcard}
                      className="lacquer-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold text-[#FFF4ED]"
                    >
                      <Download className="size-4" aria-hidden="true" />
                      <span>{ui.savePostcardFullBtn}</span>
                    </button>
                    {wallCode && (
                      <button
                        type="button"
                        onClick={() => void handlePlantToStage()}
                        className="teak-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-[#FDBA49]"
                      >
                        <Send className="size-4" aria-hidden="true" />
                        <span>{ui.plantStageCta}</span>
                      </button>
                    )}
                  </div>
                ) : handoverStatus === 'won' ? (
                  <div className="flex flex-1 flex-col gap-2 lg:gap-2.5">
                    <div className="parchment-card flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[#291800]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-serif text-sm font-extrabold text-[#14532D]">
                            {ui.wonHeadline}
                          </p>
                          {playMode === 'daily' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#14532D]">
                              <CalendarCheck className="size-2.5" aria-hidden="true" />
                              <span>{ui6.dailyClearedBadge}</span>
                            </span>
                          )}
                          {earnedVoiceBadge && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDBA49] px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#291800]">
                              <Mic className="size-2.5" aria-hidden="true" />
                              <span>{ui.voiceMedalLabel}</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-[#5F410F]">
                          {handoverFeedback}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={cn(
                              'size-5',
                              s <= earnedStars
                                ? 'fill-[#EAB308] text-[#B45309]'
                                : 'text-[#C89F65]/40',
                            )}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Festival Cultural Bridge 2-Sentence Keepsake Story (100% localized in all 7 languages!) */}
                    <div className="rounded-xl border border-[#C89F65]/35 bg-[#180B04]/80 px-3 py-2 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FDBA49]">
                          {ui.culturalBridgeBadge} · {culturalStory.badgeTag}
                        </span>
                        <Sparkles className="size-3.5 text-[#FDBA49]" aria-hidden="true" />
                      </div>
                      <p className="mt-0.5 font-serif text-xs font-bold text-[#FFDDAF]">
                        {culturalStory.title}
                      </p>
                      <p className="mt-0.5 line-clamp-3 text-[11px] leading-snug text-[#E2BEB9]">
                        {culturalStory.body}
                      </p>
                    </div>

                    <InlineStarRatingBar uiLang={uiLang} onPickStar={(s) => onOpenFeedback(s)} />

                    <div className="mt-auto grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        data-testid="open-ar-booth"
                        onClick={() => {
                          playGameSfx('sfx-bamboo-tap', 0.6);
                          setPhotoBoothOpen(true);
                        }}
                        className="teak-btn inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold text-[#86EFAC]"
                      >
                        <Camera className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{ui.arPhotoShortBtn}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="open-postcard-btn"
                        onClick={handleOpenPostcard}
                        className="teak-btn inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold text-[#FDBA49]"
                      >
                        <Download className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{ui.postcardShortBtn}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="next-guest-btn"
                        onClick={handleNextOrder}
                        className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-extrabold text-[#FFF4ED]"
                      >
                        <span className="truncate">{ui.nextGuestShortBtn}</span>
                        <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col gap-1.5 lg:gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="hidden text-xs font-bold text-[#EBBF82] lg:block">
                        {currentOrder.role === 'elder' ? ui.elderPrompt : ui.friendPrompt}
                      </p>
                      {isVoiceRecognitionSupported() && (
                        <button
                          type="button"
                          data-testid="voice-mic-btn"
                          onClick={handleToggleVoiceMic}
                          aria-pressed={micListening}
                          className={cn(
                            'teak-btn inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[11px] font-bold',
                            micListening
                              ? 'animate-pulse text-[#86EFAC] ring-1 ring-[#22C55E]'
                              : 'text-[#FDBA49]',
                          )}
                        >
                          {micListening ? (
                            <MicOff className="size-3.5" aria-hidden="true" />
                          ) : (
                            <Mic className="size-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {micListening ? ui.micListeningBtn : ui.micStartBtn}
                          </span>
                        </button>
                      )}
                    </div>
                    {micNote && (
                      <div className="rounded-xl border border-[#FDBA49]/45 bg-[#2C1C13] px-2.5 py-1.5 text-[11px] font-semibold text-[#FFDDAF]">
                        {micNote}
                      </div>
                    )}
                    {handoverStatus === 'oops' && (
                      <div className="rounded-xl border border-[#FDBA49]/50 bg-[#4A2F20] px-3 py-1.5 text-[11px] font-bold text-[#FFDDAF]">
                        {handoverFeedback}
                      </div>
                    )}
                    {shuffledCards.map((card) => (
                      <div
                        key={card.tier}
                        className="parchment-card flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[#291800] lg:gap-3 lg:px-3.5 lg:py-3"
                      >
                        <button
                          type="button"
                          data-card-speaker={card.tier}
                          onClick={() => {
                            unlockAndStartBgm();
                            playNativeVoice(learningLang, card.audioKey, card.native, {
                              forceUnmute: true,
                            });
                          }}
                          aria-label={ui.previewGreetingAria}
                          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#E8C88E] text-[#442B00] hover:bg-[#FDBA49] lg:size-10"
                        >
                          <Volume2 className="size-3.5 lg:size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-tier={card.tier}
                          onClick={() => handlePickGreeting(card)}
                          className="min-w-0 flex-1 cursor-pointer text-left"
                        >
                          <div className="truncate text-xs font-extrabold text-[#291800] lg:text-sm">
                            {card.native}
                          </div>
                          {uiLang === learningLang ? (
                            <div className="truncate font-mono text-[10px] font-semibold text-[#8A561E] lg:text-xs">
                              {uiLang === 'en'
                                ? card.meaningEn
                                : uiLang === 'vi'
                                  ? card.meaningVi
                                  : card.phonetic}
                            </div>
                          ) : (
                            <>
                              <div className="hidden truncate font-mono text-[10px] font-semibold text-[#8A561E] lg:block">
                                {card.phonetic}
                              </div>
                              <div className="truncate text-[10px] font-medium text-[#5F410F] lg:text-xs">
                                {uiLang === 'vi' ? card.meaningVi : card.meaningEn}
                              </div>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </footer>
        </div>
      </main>

      {/* Gentle 3-Step Compact Coach Overlay (only after clicking PLAY on first visit) */}
      {coachStep >= 0 && coachStep < coachCopy.length && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140B06]/65 p-4 backdrop-blur-[2px]"
        >
          <div className="teak-panel lantern-crest w-full max-w-sm rounded-2xl border-2 border-[#FDBA49]/60 p-4 text-[#F6EBD8]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#C93B2B] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#FFF4ED]">
                {coachCopy[coachStep].badge}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCoachStep(-1);
                  onDismissCoach();
                }}
                aria-label={ui.coachCloseAria}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg bg-[#37261D] text-[#E2BEB9]"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mb-4 text-sm leading-relaxed text-[#FFF2E0]">
              {coachCopy[coachStep].text}
            </p>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setCoachStep(-1);
                  onDismissCoach();
                }}
                className="teak-btn min-h-10 rounded-xl px-3 text-xs font-bold text-[#D7B8A8]"
              >
                {ui.coachSkipBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.5);
                  if (coachStep < coachCopy.length - 1) {
                    setCoachStep((s) => s + 1);
                  } else {
                    setCoachStep(-1);
                    onDismissCoach();
                  }
                }}
                className="lacquer-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-[#FFF4ED]"
              >
                <span>
                  {coachStep < coachCopy.length - 1
                    ? ui.coachNextBtn
                    : ui.coachDoneBtn}
                </span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bilingual Souvenir PNG Postcard Modal */}
      <PostcardModal
        open={Boolean(postcardPayload)}
        payload={postcardPayload}
        uiLang={uiLang}
        wallCode={wallCode}
        onClose={() => setPostcardPayload(null)}
        onPlantToWall={wallCode ? () => void handlePlantToStage() : undefined}
      />

      {/* Camera AR Hand-Tracking Photo Booth Modal */}
      <PhotoBoothModal
        open={photoBoothOpen}
        dna={dna}
        uiLang={uiLang}
        nativeLine={
          (
            langProfile.handoverCards.find((c) => c.tier === currentOrder.targetTier) ??
            langProfile.handoverCards[1]
          ).native
        }
        glossLine={culturalStory.title}
        onClose={() => setPhotoBoothOpen(false)}
      />
    </div>
  );
}
