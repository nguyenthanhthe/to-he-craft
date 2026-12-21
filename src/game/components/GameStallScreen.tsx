/* eslint-disable @next/next/no-img-element */
'use client';

/**
 * Tò He Craft Stall Gameplay Screen (`GameStallScreen`).
 *
 * Hands-on 4-stage craft loop (`dye -> sculpt -> style -> serve`) built on the pure
 * `craftLoopEngine` with 12 Festival Day orders (Morning -> Golden Hour -> Lantern Night):
 *  - Dye: explicitly pick 2 dye wells, then really knead on the canvas (mix % + smoothness).
 *  - Sculpt: pick a mascot, then trace 2 tactile guide strokes (or tap-assist).
 *  - Style: drag accessories onto the magnetic socket, comb-carve, plumpness, glaze, mood.
 *  - Serve: pick the right politeness register (or say it), then stars + coin tips + unlocks.
 * ONE language (`lang`) drives all UI and guest speech; `glossLang` is the only meaning layer.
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
  Coins,
  Crown,
  Dices,
  Download,
  Eye,
  EyeOff,
  Flame,
  Hand,
  HelpCircle,
  Home,
  Hourglass,
  Languages,
  Lock,
  MessageSquareHeart,
  Mic,
  MicOff,
  MoonStar,
  Palette,
  Pause,
  Play,
  PlusCircle,
  Scissors,
  Send,
  Shapes,
  Smile,
  Sparkles,
  Star,
  Sun,
  Sunset,
  Timer,
  Undo2,
  Volume2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { CLAY_FACES, CULTURAL_ACCESSORIES, FOLK_BASES } from '@/atelier/data/atelierCatalog';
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
  FOLK_PIGMENTS,
  type PigmentId,
} from '@/atelier/engine/pigmentRecipes';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';
import { PostcardModal } from '@/atelier/components/PostcardModal';
import { submitFigurineToWall } from '@/atelier/lib/wallChannel';
import {
  GAME_LANG_ORDER,
  GAME_LANG_PROFILES,
  getMixedWord,
  type GameLangId,
  type GuestGreetingCard,
  type WordEntry,
} from '@/game/data/lexicon';
import { getUiStrings } from '@/game/data/uiStrings';
import { getUiStringsV6 } from '@/game/data/uiStringsV6';
import { getA11yStrings } from '@/game/data/a11yStrings';
import { playGameSfx, playNativeVoice, unlockAndStartBgm } from '@/game/audio/soundEngine';
import { useAnnouncer } from '@/components/a11y/LiveAnnouncerProvider';
import {
  isVoiceRecognitionSupported,
  scoreSpokenMatch,
  startVoiceListen,
  type VoiceListenHandle,
} from '@/game/audio/voiceCoach';
import { getCulturalBridge } from '@/game/data/culturalBridges';
import { fireHeritageConfetti } from '@/game/engine/confettiBurst';
import {
  FESTIVAL_ORDERS,
  RUSH_INITIAL_SECONDS,
  SCULPT_TAP_ASSIST_ACCURACY,
  SCULPT_TOTAL_STEPS,
  UNLOCKABLE_MASCOTS,
  createInitialKneadMetrics,
  createSculptChallenge,
  evaluateCraftDelivery,
  evaluateKneadQuality,
  evaluateRushOrder,
  getArtisanRank,
  getDailyFestivalOrder,
  getTimeOfDayForOrder,
  recordSculptStroke,
  type CraftDeliveryResult,
  type CraftPhase,
  type FestivalOrderSpec,
  type FestivalTimeOfDay,
  type KneadEvaluation,
  type KneadMetrics,
  type SculptChallengeState,
} from '@/game/engine/craftLoopEngine';
import type {
  AtmosphereOverride,
  CollectedToHe,
  CraftRewardPayload,
  GlossLang,
} from '@/game/store/game-ui-store';
import { GameBenchCanvas, type AccDragState, type FloatingWordCue } from './GameBenchCanvas';
import { AudioControlsBar } from './AudioControlsBar';
import { PhotoBoothModal } from './PhotoBoothModal';
import { InlineStarRatingBar } from './FeedbackModal';
import { cn } from '@/lib/utils';

export type PlayMode = 'orders' | 'rush' | 'daily' | 'free' | 'stage-express';
type StyleTab = 'acc' | 'comb' | 'face';
type PropId = Exclude<AccessoryId, 'none'>;
type GuestMood = 'happy' | 'neutral' | 'waiting';

const RUSH_GUEST_PATIENCE_SEC = 32;
const RUSH_EXTEND_SECONDS = 20;
const RUSH_MAX_EXTENSIONS = 10;
const RUSH_WARN_THRESHOLD_SEC = 20;
const TOAST_DURATION_MS = 2800;
const benchSounds = { playGameSfx, playNativeVoice, unlockAndStartBgm };
const ATMO_CYCLE: readonly AtmosphereOverride[] = ['auto', 'morning', 'golden', 'lantern'];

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

const ACC_THUMB_PATH: Record<PropId, string> = {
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

const ATMO_ICON: Record<FestivalTimeOfDay, typeof Sun> = {
  morning: Sun,
  golden: Sunset,
  lantern: MoonStar,
};

interface CraftSnapshot {
  dna: FigurineDNA;
  dyeA: PigmentId | null;
  dyeB: PigmentId | null;
  mascotPicked: boolean;
  sculpt: SculptChallengeState | null;
}

interface ToastItem {
  id: number;
  text: string;
  tone: 'gold' | 'green' | 'red';
}

interface GameStallScreenProps {
  playMode: PlayMode;
  wallCode?: string;
  lang: GameLangId;
  glossLang: GlossLang;
  atmosphereOverride: AtmosphereOverride;
  coins: number;
  streak: number;
  unlockedMascots: readonly FolkBaseId[];
  unlockedGlaze: boolean;
  completedOrderCount: number;
  muted: boolean;
  bgmOn: boolean;
  glazeEnabled: boolean;
  bestRushScore: number;
  dailyStreak: number;
  showInitialCoach: boolean;
  collectionCount: number;
  onGoHome: () => void;
  onSwitchPlayMode: (nextMode: PlayMode) => void;
  onSelectLang: (lang: GameLangId) => void;
  onCycleGloss: () => void;
  onSetAtmosphere: (next: AtmosphereOverride) => void;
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
  onApplyReward: (reward: CraftRewardPayload) => void;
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

/** Strip a leading step number ("1. Mix" -> "Mix") from stepper labels for compact reuse. */
function stripStepNumber(label: string): string {
  return label.replace(/^\s*\d+\s*[.．、:]\s*/, '');
}

/** Strip a trailing "+10" coin figure from bonus labels. */
function stripCoinSuffix(label: string): string {
  return label.replace(/\s*\+\s*\d+\s*$/, '');
}

function createOrderDna(lang: GameLangId, seed: number): FigurineDNA {
  return createDefaultDna({
    baseId: 'carp',
    p1: 'rice',
    p2: 'rice',
    mix: 0,
    accId: 'none',
    lang: toStageLang(lang),
    seed,
  });
}

/** Smooth count-up for earned coins (respects reduced motion). */
function CoinCountUp({ target }: { target: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();
    const dur = reduced ? 1 : 950;
    const step = (ts: number) => {
      const t = Math.min(1, (ts - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(target * eased));
      if (t < 1) raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [target]);
  return <span className="tabular-nums">{shown}</span>;
}

export function GameStallScreen({
  playMode,
  wallCode = '',
  lang,
  glossLang,
  atmosphereOverride,
  coins,
  streak,
  unlockedMascots,
  unlockedGlaze,
  completedOrderCount,
  muted,
  bgmOn,
  glazeEnabled,
  bestRushScore,
  dailyStreak,
  showInitialCoach,
  collectionCount,
  onGoHome,
  onSwitchPlayMode,
  onSelectLang,
  onCycleGloss,
  onSetAtmosphere,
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
  onApplyReward,
}: GameStallScreenProps) {
  const ui = getUiStrings(lang);
  const ui6 = getUiStringsV6(lang);
  const a11y = getA11yStrings(lang);
  const { announce } = useAnnouncer();
  const langProfile = GAME_LANG_PROFILES[lang];
  const isRush = playMode === 'rush';
  const isScored = playMode === 'orders' || playMode === 'daily';
  const isOrderDriven = isScored || isRush;
  const isFree = playMode === 'free' || playMode === 'stage-express';
  const dailyOrder = useMemo(() => getDailyFestivalOrder(), []);

  const [orderIdx, setOrderIdx] = useState(0);
  const currentOrder: FestivalOrderSpec =
    playMode === 'daily' ? dailyOrder : FESTIVAL_ORDERS[orderIdx % FESTIVAL_ORDERS.length];
  const clueTier = playMode === 'daily' ? 'clear' : currentOrder.clueTier;
  const timeOfDay: FestivalTimeOfDay =
    atmosphereOverride !== 'auto'
      ? atmosphereOverride
      : playMode === 'daily'
        ? dailyOrder.timeOfDay
        : getTimeOfDayForOrder(orderIdx, 'auto');

  /* ───────────── Gloss helpers (Off = target word + phonetic only) ───────────── */
  const glossOf = useCallback(
    (w: { meaningVi: string; meaningEn: string }) => {
      if (glossLang === 'vi') return lang === 'vi' ? '' : w.meaningVi;
      if (glossLang === 'en') return lang === 'en' ? '' : w.meaningEn;
      return '';
    },
    [glossLang, lang],
  );
  const wordSub = (w: WordEntry) => {
    const g = glossOf(w);
    return g ? `${w.phonetic} · ${g}` : w.phonetic;
  };

  /* ───────────── Core craft state ───────────── */
  const [phase, setPhase] = useState<CraftPhase>(() =>
    playMode === 'stage-express' ? 'style' : 'dye',
  );
  const [styleTab, setStyleTab] = useState<StyleTab>('acc');
  const [dyeA, setDyeA] = useState<PigmentId | null>(() => (isFree ? 'gac' : null));
  const [dyeB, setDyeB] = useState<PigmentId | null>(() => (isFree ? 'hoe' : null));
  const [activeSlot, setActiveSlot] = useState<'A' | 'B'>('A');
  const [kneadMetrics, setKneadMetrics] = useState<KneadMetrics>(createInitialKneadMetrics);
  const [kneadResult, setKneadResult] = useState<KneadEvaluation | null>(null);
  const [mascotPicked, setMascotPicked] = useState<boolean>(isFree);
  const [sculpt, setSculpt] = useState<SculptChallengeState | null>(null);
  const [dna, setDna] = useState<FigurineDNA>(() =>
    isFree
      ? createDefaultDna({
          baseId: 'carp',
          p1: 'gac',
          p2: 'hoe',
          mix: playMode === 'stage-express' ? 100 : 0,
          accId: playMode === 'stage-express' ? 'nonla' : 'none',
          lang: toStageLang(lang),
          seed: 20260831,
        })
      : createOrderDna(lang, 20260831),
  );
  const [clueRevealed, setClueRevealed] = useState(false);

  const wordSeqRef = useRef(1);
  const [floatingWord, setFloatingWord] = useState<FloatingWordCue | null>(() => ({
    id: 1,
    word: langProfile.orderGreeting,
    lang,
    accentHex: '#D7A764',
  }));

  const [celebrationTick, setCelebrationTick] = useState(0);
  const [popTick, setPopTick] = useState(0);
  const [resetSimTick, setResetSimTick] = useState(0);
  const [handoverStatus, setHandoverStatus] = useState<'idle' | 'oops' | 'won'>('idle');
  const [lastPickedTier, setLastPickedTier] = useState<PolitenessTier | null>(null);
  const [delivery, setDelivery] = useState<CraftDeliveryResult | null>(null);
  const [earnedVoiceBadge, setEarnedVoiceBadge] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const [micEvent, setMicEvent] = useState<MicFeedbackEvent | null>(null);
  const micHandleRef = useRef<VoiceListenHandle | null>(null);
  const [postcardPayload, setPostcardPayload] = useState<PostcardPayload | null>(null);
  const [photoBoothOpen, setPhotoBoothOpen] = useState(false);
  const [stagePlanted, setStagePlanted] = useState(false);
  const [stageSubmitting, setStageSubmitting] = useState(false);
  const [undoStack, setUndoStack] = useState<CraftSnapshot[]>([]);
  const [dragAcc, setDragAcc] = useState<AccDragState | null>(null);
  const [ghostOverBench, setGhostOverBench] = useState(false);
  const accDragRef = useRef<{
    accId: PropId;
    startX: number;
    startY: number;
    moved: boolean;
    pointerId: number;
  } | null>(null);
  const benchWrapRef = useRef<HTMLDivElement | null>(null);
  const orderCompletedRef = useRef<boolean>(false);
  const squashUndoRecordedRef = useRef<boolean>(false);
  const orderStartRef = useRef<number>(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeqRef = useRef(0);
  const toastTimersRef = useRef<
    Map<
      number,
      {
        timerId: number | null;
        remainingMs: number;
        startedAt: number;
        hovered: boolean;
        focused: boolean;
      }
    >
  >(new Map());

  useEffect(() => {
    orderStartRef.current = Date.now();
    const timers = toastTimersRef.current;
    return () => {
      for (const entry of timers.values()) {
        if (entry.timerId !== null) window.clearTimeout(entry.timerId);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: number) => {
    const entry = toastTimersRef.current.get(id);
    if (entry?.timerId !== null && entry?.timerId !== undefined) {
      window.clearTimeout(entry.timerId);
    }
    toastTimersRef.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const scheduleToastDismiss = useCallback(
    (id: number, delayMs: number) => {
      const entry = toastTimersRef.current.get(id);
      if (!entry) return;
      if (entry.timerId !== null) window.clearTimeout(entry.timerId);
      entry.remainingMs = delayMs;
      entry.startedAt = Date.now();
      entry.timerId = window.setTimeout(() => {
        dismissToast(id);
      }, delayMs);
    },
    [dismissToast],
  );

  const pauseToastTimer = useCallback((id: number, reason: 'hover' | 'focus') => {
    const entry = toastTimersRef.current.get(id);
    if (!entry) return;
    if (reason === 'hover') entry.hovered = true;
    else entry.focused = true;
    if (entry.timerId !== null) {
      window.clearTimeout(entry.timerId);
      entry.timerId = null;
      const elapsed = Date.now() - entry.startedAt;
      entry.remainingMs = Math.max(500, entry.remainingMs - elapsed);
    }
  }, []);

  const resumeToastTimer = useCallback(
    (id: number, reason: 'hover' | 'focus') => {
      const entry = toastTimersRef.current.get(id);
      if (!entry) return;
      if (reason === 'hover') entry.hovered = false;
      else entry.focused = false;
      if (!entry.hovered && !entry.focused && entry.timerId === null) {
        scheduleToastDismiss(id, entry.remainingMs);
      }
    },
    [scheduleToastDismiss],
  );

  const pushToast = useCallback(
    (text: string, tone: ToastItem['tone'] = 'gold') => {
      toastSeqRef.current += 1;
      const id = toastSeqRef.current;
      toastTimersRef.current.set(id, {
        timerId: null,
        remainingMs: TOAST_DURATION_MS,
        startedAt: Date.now(),
        hovered: false,
        focused: false,
      });
      setToasts((prev) => {
        const kept = prev.slice(-2);
        const keptIds = new Set(kept.map((t) => t.id));
        for (const item of prev) {
          if (!keptIds.has(item.id)) {
            const stale = toastTimersRef.current.get(item.id);
            if (stale?.timerId !== null && stale?.timerId !== undefined) {
              window.clearTimeout(stale.timerId);
            }
            toastTimersRef.current.delete(item.id);
          }
        }
        return [...kept, { id, text, tone }];
      });
      scheduleToastDismiss(id, TOAST_DURATION_MS);
      announce(text, tone === 'red' ? 'assertive' : 'polite');
    },
    [announce, scheduleToastDismiss],
  );

  /* ───────────── Festival Rush 60s state ───────────── */
  const [rushStarted, setRushStarted] = useState<boolean>(false);
  const [rushRelaxed, setRushRelaxed] = useState<boolean>(false);
  const [rushPaused, setRushPaused] = useState<boolean>(false);
  const [rushExtensionsUsed, setRushExtensionsUsed] = useState<number>(0);
  const [rushDeadline, setRushDeadline] = useState<number>(0);
  const [guestStartAt, setGuestStartAt] = useState<number>(0);
  const [rushNow, setRushNow] = useState<number>(0);
  const [rushScore, setRushScore] = useState<number>(0);
  const [rushCombo, setRushCombo] = useState<number>(0);
  const [rushFever, setRushFever] = useState<boolean>(false);
  const [rushServed, setRushServed] = useState<number>(0);
  const [rushFinished, setRushFinished] = useState<boolean>(false);
  const [rushNewRecord, setRushNewRecord] = useState<boolean>(false);
  const rushScoreRef = useRef<number>(0);
  const rushPausedAtRef = useRef<number | null>(null);
  const rushWarned20Ref = useRef<boolean>(false);
  const rushWarned10Ref = useRef<boolean>(false);
  const guestWarned20Ref = useRef<boolean>(false);

  useEffect(() => {
    rushScoreRef.current = rushScore;
  }, [rushScore]);

  const rushSecs = !isRush
    ? 0
    : !rushStarted || rushRelaxed
      ? RUSH_INITIAL_SECONDS
      : Math.max(0, Math.ceil((rushDeadline - rushNow) / 1000));
  const guestRemainingSec = !isRush
    ? 0
    : !rushStarted || rushRelaxed
      ? RUSH_GUEST_PATIENCE_SEC
      : Math.max(0, Math.ceil((RUSH_GUEST_PATIENCE_SEC * 1000 - (rushNow - guestStartAt)) / 1000));
  const patiencePct = !isRush
    ? 1
    : !rushStarted || rushRelaxed
      ? 1
      : Math.max(0, Math.min(1, 1 - (rushNow - guestStartAt) / (RUSH_GUEST_PATIENCE_SEC * 1000)));
  const rushExtensionsLeft = Math.max(0, RUSH_MAX_EXTENSIONS - rushExtensionsUsed);
  const rushWarningActive =
    isRush &&
    rushStarted &&
    !rushFinished &&
    !rushRelaxed &&
    (rushSecs <= RUSH_WARN_THRESHOLD_SEC || guestRemainingSec <= RUSH_WARN_THRESHOLD_SEC);

  const announceWord = useCallback(
    (word: WordEntry, wordLang: GameLangId, accentHex?: string, speak = true, forceUnmute = false) => {
      wordSeqRef.current += 1;
      onDiscoverWord(wordLang, word.audioKey);
      setFloatingWord({ id: wordSeqRef.current, word, lang: wordLang, accentHex });
      if (speak) {
        playNativeVoice(
          wordLang,
          word.audioKey,
          word.native,
          forceUnmute ? { forceUnmute: true } : undefined,
        );
      }
    },
    [onDiscoverWord],
  );

  const cancelVoiceMic = useCallback(() => {
    micHandleRef.current?.cancel();
    micHandleRef.current = null;
    setMicListening(false);
  }, []);

  /** Reset the bench for a brand-new guest (orders / rush). */
  const resetCraftForGuest = useCallback(
    (nextIdx: number) => {
      cancelVoiceMic();
      orderCompletedRef.current = false;
      setPhase('dye');
      setStyleTab('acc');
      setDyeA(null);
      setDyeB(null);
      setActiveSlot('A');
      setKneadMetrics(createInitialKneadMetrics());
      setKneadResult(null);
      setMascotPicked(false);
      setSculpt(null);
      setHandoverStatus('idle');
      setLastPickedTier(null);
      setDelivery(null);
      setEarnedVoiceBadge(false);
      setMicEvent(null);
      setUndoStack([]);
      setClueRevealed(false);
      setDragAcc(null);
      setDna(createOrderDna(lang, (Date.now() ^ (nextIdx * 9973)) >>> 0));
      setResetSimTick((t) => t + 1);
      orderStartRef.current = Date.now();
    },
    [cancelVoiceMic, lang],
  );

  // Rush clock + per-guest patience (real Date.now() deadline so the timer never drifts)
  useEffect(() => {
    if (!isRush || !rushStarted || rushFinished || rushPaused || rushRelaxed || rushDeadline === 0) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setRushNow(now);
      if (now >= rushDeadline) {
        window.clearInterval(id);
        setRushFinished(true);
        const finalScore = rushScoreRef.current;
        if (finalScore > bestRushScore && finalScore > 0) setRushNewRecord(true);
        onRecordRushScore(finalScore);
        playGameSfx('sfx-celebrate', 0.72);
        fireHeritageConfetti(finalScore >= 600 ? 'grand' : 'normal');
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [bestRushScore, isRush, onRecordRushScore, rushDeadline, rushFinished, rushPaused, rushRelaxed, rushStarted]);

  // Announce 20-second and 10-second expiration warnings assertively (WCAG 2.2 SC 2.2.1 / SCR16)
  useEffect(() => {
    if (!isRush || !rushStarted || rushFinished || rushPaused || rushRelaxed) return;
    if (rushSecs <= RUSH_WARN_THRESHOLD_SEC && rushSecs > 0 && !rushWarned20Ref.current) {
      rushWarned20Ref.current = true;
      announce(a11y.rushLowTimeWarn(rushSecs), 'assertive');
    } else if (rushSecs <= 10 && rushSecs > 0 && !rushWarned10Ref.current) {
      rushWarned10Ref.current = true;
      announce(a11y.rushLowTimeWarn(rushSecs), 'assertive');
    }
    if (guestRemainingSec <= RUSH_WARN_THRESHOLD_SEC && guestRemainingSec > 0 && !guestWarned20Ref.current) {
      guestWarned20Ref.current = true;
      announce(a11y.rushGuestWarn(guestRemainingSec), 'assertive');
    }
  }, [
    a11y,
    announce,
    guestRemainingSec,
    isRush,
    rushFinished,
    rushPaused,
    rushRelaxed,
    rushSecs,
    rushStarted,
  ]);

  // Guest walks away when patience runs out (combo breaks, next guest arrives)
  const patienceExpired =
    isRush && rushStarted && !rushFinished && !rushPaused && !rushRelaxed && patiencePct <= 0;
  useEffect(() => {
    if (!patienceExpired) return;
    const t = window.setTimeout(() => {
      playGameSfx('sfx-oops-wood', 0.7);
      setRushCombo(0);
      setRushFever(false);
      guestWarned20Ref.current = false;
      const nextIdx = (orderIdx + 1) % FESTIVAL_ORDERS.length;
      setOrderIdx(nextIdx);
      setGuestStartAt(Date.now());
      resetCraftForGuest(nextIdx);
      announce(a11y.rushGuestLeftNote, 'assertive');
    }, 0);
    return () => window.clearTimeout(t);
  }, [a11y.rushGuestLeftNote, announce, orderIdx, patienceExpired, resetCraftForGuest]);

  /* ───────────── Derived recipe matching (defaults never auto-satisfy) ───────────── */
  const dyeReady = dyeA !== null && dyeB !== null;
  const targetBlend = mixPigments(currentOrder.targetP1, currentOrder.targetP2, 1);
  const colorMatched =
    dyeReady && getRecipeKey(dna.p1, dna.p2) === getRecipeKey(currentOrder.targetP1, currentOrder.targetP2);
  const baseMatched = mascotPicked && dna.baseId === currentOrder.targetBase;
  const accMatched = dna.accId === currentOrder.targetAcc;
  const kneadEval = evaluateKneadQuality(kneadMetrics, dna.mix);
  const kneadReady = dyeReady && kneadEval.readyToSculpt;
  const sculptDone = Boolean(sculpt?.completed);
  const effectiveUnlocked: readonly FolkBaseId[] =
    isFree || isRush
      ? FOLK_BASE_IDS
      : unlockedMascots.includes(currentOrder.targetBase)
        ? unlockedMascots
        : [...unlockedMascots, currentOrder.targetBase];
  const glazeAvailable = unlockedGlaze || isFree;
  const rank = getArtisanRank(coins);

  const phaseList: readonly CraftPhase[] = isRush
    ? ['dye', 'sculpt', 'style']
    : ['dye', 'sculpt', 'style', 'serve'];
  const phaseLabel: Record<CraftPhase, string> = {
    dye: ui6.phaseMixLabel,
    sculpt: ui6.phaseSculptLabel,
    style: ui6.phaseStyleLabel,
    serve: ui6.phaseServeLabel,
  };
  const phaseUnlocked = (p: CraftPhase): boolean => {
    if (isFree || p === 'dye') return true;
    if (p === 'sculpt') return kneadReady;
    return kneadReady && sculptDone;
  };

  const guestMood: GuestMood =
    handoverStatus === 'won' || (colorMatched && baseMatched && accMatched)
      ? 'happy'
      : handoverStatus === 'oops' || (isRush && patiencePct < 0.35)
        ? 'waiting'
        : 'neutral';

  const culturalStory = useMemo(
    () => getCulturalBridge(dna.baseId, dna.accId, lang, lang),
    [dna.baseId, dna.accId, lang],
  );

  const handoverFeedback = useMemo(() => {
    if (handoverStatus === 'idle' || !lastPickedTier) return '';
    const hint = ui6.handoverHints[lastPickedTier];
    return handoverStatus === 'oops' ? `${hint} ${ui.oopsToneHint}` : hint;
  }, [handoverStatus, lastPickedTier, ui.oopsToneHint, ui6.handoverHints]);

  const micNote = useMemo(() => {
    if (!micEvent) return '';
    switch (micEvent.kind) {
      case 'listening':
        return ui.micListeningHint(langProfile.nameNative, micEvent.phrase);
      case 'success':
        return ui.micSuccessNote(micEvent.score, micEvent.spoken);
      case 'retry':
        return ui.micRetryNote(micEvent.spoken);
      case 'denied':
        return ui.micDeniedNote;
      case 'no-speech':
        return ui.micNoSpeechNote;
    }
  }, [langProfile.nameNative, micEvent, ui]);

  const micIsError =
    micEvent?.kind === 'denied' || micEvent?.kind === 'no-speech' || micEvent?.kind === 'retry';

  useEffect(() => {
    if (!micNote) return;
    announce(micNote, micIsError ? 'assertive' : 'polite');
  }, [announce, micIsError, micNote]);

  useEffect(() => {
    if (handoverStatus === 'oops' && handoverFeedback) {
      announce(handoverFeedback, 'assertive');
    } else if (handoverStatus === 'won' && delivery) {
      const rankSuffix = delivery.rankedUp ? ` ${ui6.rankLabels[delivery.newRank]}.` : '';
      announce(
        `${ui.wonHeadline}. ${handoverFeedback} ${delivery.stars}/3. +${delivery.totalCoinsEarned} ${ui6.coinsShortLabel}.${rankSuffix}`,
        'polite',
      );
    }
  }, [announce, delivery, handoverFeedback, handoverStatus, ui.wonHeadline, ui6.coinsShortLabel, ui6.rankLabels]);

  useEffect(() => {
    if (!isRush || !rushFinished) return;
    const recordSuffix = rushNewRecord ? ` ${ui6.rushNewRecordBadge}.` : '';
    announce(
      `${ui6.rushTimeUpTitle}. ${ui6.rushScoreLabel} ${rushScore}. ${ui6.rushOrdersDone(rushServed)}.${recordSuffix}`,
      'polite',
    );
  }, [announce, isRush, rushFinished, rushNewRecord, rushScore, rushServed, ui6]);

  useEffect(() => {
    if (playMode === 'stage-express' && stagePlanted) {
      announce(ui.plantedStageTitle, 'polite');
    }
  }, [announce, playMode, stagePlanted, ui.plantedStageTitle]);

  /* ───────────── Undo ───────────── */
  const snapshot = (): CraftSnapshot => ({ dna, dyeA, dyeB, mascotPicked, sculpt });
  const pushUndo = () => setUndoStack((prev) => [...prev.slice(-19), snapshot()]);

  const handleGlobalUndo = () => {
    if (undoStack.length === 0) return;
    cancelVoiceMic();
    playGameSfx('sfx-bamboo-tap', 0.55);
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    const recipeChanged =
      getRecipeKey(prev.dna.p1, prev.dna.p2) !== getRecipeKey(dna.p1, dna.p2) ||
      prev.dyeA !== dyeA ||
      prev.dyeB !== dyeB;
    const restoredMix = recipeChanged ? 0 : prev.dna.mix;
    setDna({ ...prev.dna, lang: toStageLang(lang), mix: restoredMix });
    setDyeA(prev.dyeA);
    setDyeB(prev.dyeB);
    setMascotPicked(prev.mascotPicked);
    setSculpt(prev.sculpt);
    if (recipeChanged) {
      setKneadMetrics(createInitialKneadMetrics());
      setResetSimTick((t) => t + 1);
    }
    if (!isFree) {
      const restoredDyeReady = prev.dyeA !== null && prev.dyeB !== null && restoredMix >= 80;
      const restoredSculptDone = Boolean(prev.mascotPicked && prev.sculpt?.completed);
      if (!restoredDyeReady && phase !== 'dye') {
        setPhase('dye');
      } else if (!restoredSculptDone && (phase === 'style' || phase === 'serve')) {
        setPhase('sculpt');
      }
    }
  };

  // Abort pending microphone callbacks on unmount or language / phase change
  useEffect(() => {
    return () => {
      cancelVoiceMic();
    };
  }, [lang, phase, cancelVoiceMic]);

  // Compact gentle coach overlay (orders mode, first visit) + focus containment & restoration
  const [coachStep, setCoachStep] = useState<number>(() =>
    showInitialCoach && playMode === 'orders' ? 0 : -1,
  );
  const coachDialogRef = useRef<HTMLDivElement | null>(null);
  const coachOpenerRef = useRef<HTMLElement | null>(null);
  const prevCoachOpenRef = useRef(false);

  useEffect(() => {
    const isOpen = coachStep >= 0 && coachStep < ui.coachSteps.length;
    if (isOpen && !prevCoachOpenRef.current && typeof document !== 'undefined') {
      coachOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (!isOpen && prevCoachOpenRef.current) {
      coachOpenerRef.current?.focus();
      coachOpenerRef.current = null;
    }
    prevCoachOpenRef.current = isOpen;
  }, [coachStep, ui.coachSteps.length]);

  /**
   * 1-TAP LIVE LANGUAGE SWITCH: preserves the craft 100% and re-voices the active element.
   */
  const handleSwitchLang = (nextLang: GameLangId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-bamboo-tap', 0.52);
    setMicEvent(null);
    onSelectLang(nextLang);
    setDna((prev) => ({ ...prev, lang: toStageLang(nextLang) }));
    const nextProf = GAME_LANG_PROFILES[nextLang];
    const blendHex = mixPigments(dna.p1, dna.p2, 1).hex;
    if (phase === 'dye') {
      const w = dyeReady
        ? getMixedWord(nextLang, dna.p1, dna.p2)
        : dyeA
          ? nextProf.dyes[dyeA]
          : nextProf.orderGreeting;
      announceWord(w, nextLang, blendHex, true, true);
    } else if (phase === 'sculpt') {
      announceWord(nextProf.bases[dna.baseId], nextLang, blendHex, true, true);
    } else if (phase === 'style' && dna.accId !== 'none') {
      announceWord(nextProf.accessories[dna.accId], nextLang, '#D7A764', true, true);
    } else {
      announceWord(nextProf.orderGreeting, nextLang, '#D7A764', true, true);
    }
  };

  /* ───────────── Stage 1: Dye ───────────── */
  const handleSelectPigment = (pigment: PigmentId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.65);
    pushUndo();
    const slot = activeSlot;
    const nextA = slot === 'A' ? pigment : dyeA;
    const nextB = slot === 'B' ? pigment : dyeB;
    setDyeA(nextA);
    setDyeB(nextB);
    setActiveSlot(slot === 'A' ? 'B' : 'A');
    const p1 = nextA ?? nextB ?? 'rice';
    const p2 = nextB ?? nextA ?? 'rice';
    const changed = getRecipeKey(p1, p2) !== getRecipeKey(dna.p1, dna.p2) || !dyeReady;
    setDna((prev) => ({ ...prev, p1, p2, mix: changed ? 0 : prev.mix }));
    if (changed) {
      setKneadMetrics(createInitialKneadMetrics());
      setKneadResult(null);
      setResetSimTick((t) => t + 1);
    }
    const bothPicked = nextA !== null && nextB !== null;
    const blend = mixPigments(p1, p2, 1);
    const word = bothPicked && p1 !== p2 ? getMixedWord(lang, p1, p2) : langProfile.dyes[pigment];
    announceWord(word, lang, blend.hex, true);
  };

  const goToSculpt = () => {
    if (!phaseUnlocked('sculpt')) return;
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.68);
    setKneadResult(kneadEval);
    setDna((prev) => ({ ...prev, mix: Math.max(prev.mix, 100) }));
    if (kneadEval.quality === 'master') pushToast(ui6.kneadMasterBadge, 'gold');
    else if (kneadEval.quality === 'silky') pushToast(ui6.kneadSilkyBadge, 'gold');
    setPhase('sculpt');
    if (mascotPicked) {
      announceWord(langProfile.bases[dna.baseId], lang, mixPigments(dna.p1, dna.p2, 1).hex, true);
    }
  };

  /* ───────────── Stage 2: Sculpt ───────────── */
  const handleSelectBase = (baseId: FolkBaseId) => {
    if (!effectiveUnlocked.includes(baseId)) return;
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.72);
    pushUndo();
    setDna((prev) => ({ ...prev, baseId, mix: Math.max(prev.mix, 100) }));
    setMascotPicked(true);
    if (!sculpt || sculpt.baseId !== baseId) setSculpt(createSculptChallenge(baseId));
    setPopTick((t) => t + 1);
    announceWord(langProfile.bases[baseId], lang, mixPigments(dna.p1, dna.p2, 1).hex, true);
  };

  const handleSculptStroke = (accuracy01: number) => {
    if (!sculpt || sculpt.completed) return;
    const res = recordSculptStroke(sculpt, accuracy01);
    if (!res.stepJustCompleted) {
      playGameSfx('sfx-oops-wood', 0.5);
      pushToast(ui6.sculptGestureHints[sculpt.baseId], 'red');
      return;
    }
    setSculpt(res.next);
    setPopTick((t) => t + 1);
    playGameSfx('sfx-sculpt-pop', 0.75);
    if (res.finishedNow) {
      const q = res.next.quality;
      const label =
        q === 'masterpiece' ? ui6.sculptDoneMaster : q === 'great' ? ui6.sculptDoneGreat : ui6.sculptDoneGood;
      pushToast(res.bonusCoins > 0 ? `${label} +${res.bonusCoins}` : label, 'green');
      setCelebrationTick((t) => t + 1);
    }
  };

  const goToStyle = () => {
    if (!phaseUnlocked('style')) return;
    playGameSfx('sfx-bamboo-tap', 0.6);
    setPhase('style');
    setStyleTab('acc');
  };

  /* ───────────── Stage 3: Style ───────────── */
  const fitAccessory = (accId: AccessoryId, viaSnap: boolean) => {
    unlockAndStartBgm();
    pushUndo();
    setDna((prev) => ({ ...prev, accId }));
    if (accId === 'none') {
      playGameSfx('sfx-bamboo-tap', 0.5);
      return;
    }
    playGameSfx('sfx-acc-snap', 0.75);
    setPopTick((t) => t + 1);
    if (viaSnap) pushToast(ui6.accSnappedToast, 'green');
    announceWord(langProfile.accessories[accId], lang, '#D7A764', true);
  };

  const handleTapAccessory = (accId: PropId) => {
    fitAccessory(dna.accId === accId ? 'none' : accId, false);
  };

  const handleAccDrop = (accId: PropId, snapped: boolean) => {
    setDragAcc(null);
    if (snapped) {
      fitAccessory(accId, true);
    } else {
      playGameSfx('sfx-oops-wood', 0.4);
      pushToast(ui6.dragAccPrompt, 'red');
    }
  };

  const handleSelectFace = (faceId: FaceId) => {
    unlockAndStartBgm();
    playGameSfx('sfx-bamboo-tap', 0.6);
    pushUndo();
    setDna((prev) => ({ ...prev, faceId }));
  };

  const addGroove = (stroke: GrooveStroke) => {
    const first = dna.grooves.length === 0;
    pushUndo();
    setDna((prev) => ({ ...prev, grooves: [...prev.grooves.slice(-(MAX_GROOVES - 1)), stroke] }));
    if (first && !isFree) pushToast(ui6.carveArtisanBonus, 'gold');
  };

  const handleAutoCarve = () => {
    unlockAndStartBgm();
    addGroove(PRESET_CARVES[dna.grooves.length % PRESET_CARVES.length]);
    playGameSfx('sfx-comb-carve', 0.72);
  };

  const handleUndoGroove = () => {
    if (dna.grooves.length === 0) return;
    playGameSfx('sfx-bamboo-tap', 0.5);
    pushUndo();
    setDna((prev) => ({ ...prev, grooves: prev.grooves.slice(0, -1) }));
  };

  /* ───────────── Stage 4: Serve ───────────── */
  const completeOrderVictory = (card: GuestGreetingCard, voiceAwarded: boolean) => {
    if (orderCompletedRef.current) return;
    orderCompletedRef.current = true;
    cancelVoiceMic();

    const result = evaluateCraftDelivery({
      order: currentOrder,
      dna,
      pickedTier: card.tier,
      kneadQuality: kneadResult?.quality ?? 'good',
      sculptQuality: sculpt?.quality ?? 'good',
      voiceBadge: voiceAwarded,
      currentStreak: streak,
      completedOrderCount,
      currentCoins: coins,
      elapsedSec: (Date.now() - orderStartRef.current) / 1000,
      existingUnlockedMascots: unlockedMascots,
      alreadyUnlockedGlaze: unlockedGlaze,
    });

    setDelivery(result);
    setEarnedVoiceBadge(voiceAwarded);
    setLastPickedTier(card.tier);
    setHandoverStatus('won');
    setCelebrationTick((t) => t + 1);
    onApplyReward({
      coinsEarned: result.totalCoinsEarned,
      nextStreak: result.nextStreak,
      orderId: currentOrder.id,
      newlyUnlockedMascots: result.newlyUnlockedMascots,
      glazeUnlocked: result.glazeUnlocked,
    });
    if (playMode === 'daily') onCompleteDaily(dailyOrder.dateKey);

    playGameSfx('sfx-whistle-tote', 0.76);
    fireHeritageConfetti(voiceAwarded || result.stars === 3 ? 'grand' : 'normal');
    window.setTimeout(() => playGameSfx('sfx-coin-chime', 0.8), 260);
    window.setTimeout(() => playGameSfx('sfx-celebrate', 0.7), 900);
    window.setTimeout(() => announceWord(langProfile.cheerLine, lang, '#D7A764', true), 520);
    result.newlyUnlockedMascots.forEach((id, i) => {
      window.setTimeout(
        () => pushToast(ui6.unlockedMascotToast(langProfile.bases[id].native), 'gold'),
        1100 + i * 700,
      );
    });
    if (result.glazeJustUnlocked) {
      window.setTimeout(() => pushToast(ui6.unlockedGlazeToast, 'gold'), 1500);
    }
    if (result.rankedUp) {
      window.setTimeout(() => pushToast(ui6.rankLabels[result.newRank], 'green'), 1900);
    }

    onSaveResult({
      dna,
      lang,
      orderId: currentOrder.id,
      stars: result.stars,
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
    if (!isFree && (!kneadReady || !sculptDone)) {
      setPhase(!kneadReady ? 'dye' : 'sculpt');
      return;
    }
    unlockAndStartBgm();
    if (card.tier !== currentOrder.targetTier) {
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
    micHandleRef.current = startVoiceListen(lang, {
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
    const nextIdx = (orderIdx + 1) % FESTIVAL_ORDERS.length;
    setOrderIdx(nextIdx);
    resetCraftForGuest(nextIdx);
    announceWord(langProfile.orderGreeting, lang, '#D7A764', true);
  };

  const handleStartRush = () => {
    unlockAndStartBgm();
    playGameSfx('sfx-whistle-tote', 0.72);
    const now = Date.now();
    setRushNow(now);
    setGuestStartAt(now);
    setRushDeadline(now + RUSH_INITIAL_SECONDS * 1000);
    setRushPaused(false);
    rushPausedAtRef.current = null;
    setRushExtensionsUsed(0);
    rushWarned20Ref.current = false;
    rushWarned10Ref.current = false;
    guestWarned20Ref.current = false;
    setRushStarted(true);
    announce(a11y.rushStartedNote(rushRelaxed), 'polite');
  };

  const handleToggleRushPause = () => {
    if (!isRush || !rushStarted || rushFinished || rushRelaxed) return;
    playGameSfx('sfx-bamboo-tap', 0.55);
    if (!rushPaused) {
      rushPausedAtRef.current = Date.now();
      setRushPaused(true);
      announce(a11y.rushPausedNote, 'polite');
    } else {
      const now = Date.now();
      const pausedDelta = now - (rushPausedAtRef.current ?? now);
      rushPausedAtRef.current = null;
      setRushDeadline((d) => d + pausedDelta);
      setGuestStartAt((g) => g + pausedDelta);
      setRushNow(now);
      setRushPaused(false);
      announce(a11y.rushResumedNote, 'polite');
    }
  };

  const handleExtendRush = () => {
    if (!isRush || !rushStarted || rushFinished || rushRelaxed || rushExtensionsUsed >= RUSH_MAX_EXTENSIONS) return;
    playGameSfx('sfx-coin-chime', 0.65);
    const now = rushPaused ? (rushPausedAtRef.current ?? Date.now()) : Date.now();
    const nextUsed = rushExtensionsUsed + 1;
    setRushExtensionsUsed(nextUsed);
    setRushDeadline((d) => d + RUSH_EXTEND_SECONDS * 1000);
    setGuestStartAt((g) => Math.min(now, g + RUSH_EXTEND_SECONDS * 1000));
    rushWarned20Ref.current = false;
    rushWarned10Ref.current = false;
    guestWarned20Ref.current = false;
    announce(a11y.rushExtendedNote(RUSH_EXTEND_SECONDS, RUSH_MAX_EXTENSIONS - nextUsed), 'polite');
  };

  const handleFinishRushNow = () => {
    if (!isRush || rushFinished) return;
    setRushFinished(true);
    setRushPaused(false);
    const finalScore = rushScoreRef.current;
    if (finalScore > bestRushScore && finalScore > 0) setRushNewRecord(true);
    onRecordRushScore(finalScore);
    playGameSfx('sfx-celebrate', 0.72);
    fireHeritageConfetti(finalScore >= 600 ? 'grand' : 'normal');
  };

  /** Festival Rush fast serve: combo, Fever and time bonus. */
  const handleRushServe = () => {
    if (!isRush || rushFinished) return;
    if (!rushStarted) {
      handleStartRush();
    }
    if (!kneadReady || !sculptDone) {
      setPhase(!kneadReady ? 'dye' : 'sculpt');
      return;
    }
    unlockAndStartBgm();
    const res = evaluateRushOrder({ order: currentOrder, dna, combo: rushCombo });
    setRushCombo(res.nextCombo);
    setRushServed((c) => c + 1);
    setRushScore((s) => s + res.points);
    setCelebrationTick((t) => t + 1);
    playGameSfx(res.matchedParts >= 2 ? 'sfx-whistle-tote' : 'sfx-clay-pop', 0.75);
    window.setTimeout(() => playGameSfx('sfx-coin-chime', 0.7), 180);
    pushToast(`+${res.points}`, res.matchedParts >= 2 ? 'green' : 'red');
    if (res.timeBonusSec > 0 && !rushRelaxed) {
      setRushDeadline((d) => d + res.timeBonusSec * 1000);
      window.setTimeout(() => pushToast(ui6.rushTimeBonus(res.timeBonusSec), 'gold'), 350);
    }
    if (res.feverActive && !rushFever) {
      playGameSfx('sfx-fever-up', 0.8);
      window.setTimeout(() => pushToast(ui6.rushFeverLabel, 'gold'), 650);
    }
    setRushFever(res.feverActive);
    if (res.perfect || res.feverActive) fireHeritageConfetti(res.feverActive ? 'grand' : 'normal');
    const nextIdx = (orderIdx + 1) % FESTIVAL_ORDERS.length;
    setOrderIdx(nextIdx);
    setGuestStartAt(Date.now());
    guestWarned20Ref.current = false;
    resetCraftForGuest(nextIdx);
    announceWord(langProfile.cheerLine, lang, '#D7A764', true);
  };

  const handleRestartRush = () => {
    playGameSfx('sfx-whistle-tote', 0.72);
    setRushScore(0);
    setRushCombo(0);
    setRushFever(false);
    setRushServed(0);
    setRushFinished(false);
    setRushNewRecord(false);
    setRushPaused(false);
    setRushExtensionsUsed(0);
    rushPausedAtRef.current = null;
    rushWarned20Ref.current = false;
    rushWarned10Ref.current = false;
    guestWarned20Ref.current = false;
    const now = Date.now();
    setRushNow(now);
    setGuestStartAt(now);
    setRushDeadline(now + RUSH_INITIAL_SECONDS * 1000);
    setRushStarted(true);
    const nextIdx = (orderIdx + 1) % FESTIVAL_ORDERS.length;
    setOrderIdx(nextIdx);
    resetCraftForGuest(nextIdx);
    announce(a11y.rushStartedNote(rushRelaxed), 'polite');
  };

  const handleRandomizeFree = () => {
    unlockAndStartBgm();
    playGameSfx('sfx-clay-pop', 0.72);
    pushUndo();
    const p1 = PIGMENT_IDS[Math.floor(Math.random() * PIGMENT_IDS.length)];
    const p2 = PIGMENT_IDS[Math.floor(Math.random() * PIGMENT_IDS.length)];
    const baseId = FOLK_BASE_IDS[Math.floor(Math.random() * FOLK_BASE_IDS.length)];
    const accPool = ACCESSORY_IDS.filter((a) => a !== 'none');
    const accId = accPool[Math.floor(Math.random() * accPool.length)];
    const faceId = FACE_IDS[Math.floor(Math.random() * FACE_IDS.length)];
    setDyeA(p1);
    setDyeB(p2);
    setMascotPicked(true);
    setSculpt(null);
    setDna(
      createDefaultDna({
        baseId,
        p1,
        p2,
        mix: 100,
        accId,
        faceId,
        grooves: [PRESET_CARVES[0]],
        lang: toStageLang(lang),
        seed: Math.floor(Math.random() * 0xffffffff),
      }),
    );
    setPopTick((t) => t + 1);
    announceWord(langProfile.bases[baseId], lang, mixPigments(p1, p2, 1).hex, true);
  };

  const handleCycleAtmosphere = () => {
    playGameSfx('sfx-bamboo-tap', 0.5);
    const i = ATMO_CYCLE.indexOf(atmosphereOverride);
    onSetAtmosphere(ATMO_CYCLE[(i + 1) % ATMO_CYCLE.length]);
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
        dna.accId !== 'none' && accMeta ? `${baseMeta.nameVi} · ${accMeta.nameVi}` : baseMeta.nameVi,
      titleEn:
        dna.accId !== 'none' && accMeta ? `${baseMeta.nameEn} · ${accMeta.nameEn}` : baseMeta.nameEn,
      nativeLine: winCard.native,
      romanization: winCard.phonetic,
      glossVi: winCard.meaningVi,
      glossEn: winCard.meaningEn,
      culturalNote: culturalStory.title,
      locale: lang === 'vi' ? 'vi' : 'en',
      lang,
    });
  };

  const handlePlantToStage = useCallback(async () => {
    if (!wallCode || stageSubmitting || stagePlanted) return;
    setStageSubmitting(true);
    playGameSfx('sfx-whistle-tote', 0.72);
    const res = await submitFigurineToWall(wallCode, { ...dna, mix: 100, lang: toStageLang(lang) });
    setStageSubmitting(false);
    if (res.ok) {
      setStagePlanted(true);
      setCelebrationTick((t) => t + 1);
      fireHeritageConfetti('normal');
      const winCard = langProfile.handoverCards[1];
      onSaveResult({
        dna,
        lang,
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
  }, [culturalStory.titleEn, culturalStory.titleVi, dna, lang, langProfile.handoverCards, onSaveResult, stagePlanted, stageSubmitting, wallCode]);

  const shuffledCards = useMemo(() => {
    const shift = orderIdx % 3;
    const arr = [...langProfile.handoverCards];
    return [arr[shift], arr[(shift + 1) % 3], arr[(shift + 2) % 3]];
  }, [langProfile.handoverCards, orderIdx]);

  // Escape dismisses the coach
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
  const AtmoIcon = ATMO_ICON[timeOfDay];
  const atmoName =
    timeOfDay === 'morning' ? ui6.atmoMorning : timeOfDay === 'golden' ? ui6.atmoGolden : ui6.atmoLantern;
  const glossLabel =
    glossLang === 'off' ? ui6.glossOffLabel : glossLang === 'vi' ? ui6.glossViLabel : ui6.glossEnLabel;
  const mixedWord = getMixedWord(lang, dna.p1, dna.p2);
  const blendNow = mixPigments(dna.p1, dna.p2, 1);
  const showRecipeChips = clueTier === 'clear' || clueRevealed;

  /** Hide the DOM drag ghost over the canvas (the canvas draws its own preview + snap ring). */
  const isOverBench = (clientX: number, clientY: number) => {
    const el = benchWrapRef.current;
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  };

  /* ───────────── Render helpers ───────────── */
  const chipCls = (matched: boolean) =>
    cn(
      'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-transform active:scale-95',
      matched
        ? 'border-[#2E7D4F] bg-[#E3F6E8] text-[#14532D]'
        : 'border-[#DFD2B8] bg-[#FFFDF8] text-[#1C140D] hover:border-[#C93B2B]/60',
    );
  const tileCls = (active: boolean) =>
    cn(
      'bamboo-chip flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-left transition-all active:scale-[0.97] lg:min-h-14 lg:gap-2.5 lg:px-3 lg:py-2',
      active && 'is-active',
    );

  const ctaCls =
    'lacquer-btn mt-auto inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-12';

  return (
    <div
      className={cn(
        `stall-atmo-${timeOfDay}`,
        'flex h-[100dvh] w-full flex-col overflow-hidden select-none transition-[background] duration-700',
      )}
      style={{
        backgroundColor: 'var(--stall-bg, #F6EEDF)',
        backgroundImage: 'var(--stall-bg-image, none)',
        color: 'var(--stall-ink, #1C140D)',
      }}
      data-testid="stall-root"
      data-time-of-day={timeOfDay}
      data-phase={phase}
    >
      {/* 1. HUD */}
      <header className="stall-hud relative z-30 flex shrink-0 flex-wrap items-center gap-1 px-1.5 py-1.5 sm:gap-1.5 sm:px-3 lg:flex-nowrap lg:px-4">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onGoHome();
            }}
            aria-label={ui.homeAria}
            data-testid="stall-home-btn"
            className="teak-btn inline-flex size-9 items-center justify-center rounded-xl sm:size-10"
          >
            <Home className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleGlobalUndo}
            disabled={undoStack.length === 0}
            aria-label={ui.undoAria}
            className="teak-btn inline-flex size-9 items-center justify-center rounded-xl disabled:opacity-40 sm:size-10"
          >
            <Undo2 className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* ONE 7-language bar */}
        <nav
          aria-label={ui.learningLangAria}
          className="no-scrollbar order-last flex w-full min-w-0 items-center justify-between gap-0.5 overflow-x-auto rounded-full border border-[#DFD2B8] bg-[#FFFDF8]/92 p-0.5 lg:order-none lg:mx-auto lg:w-auto"
        >
          {GAME_LANG_ORDER.map((l) => {
            const p = GAME_LANG_PROFILES[l];
            const active = l === lang;
            return (
              <button
                key={l}
                type="button"
                data-lang-id={l}
                lang={p.id === 'kr' ? 'ko' : p.id === 'jp' ? 'ja' : p.id === 'cn' ? 'zh' : p.id}
                title={p.nameNative}
                aria-label={p.nameNative}
                onClick={() => handleSwitchLang(l)}
                aria-pressed={active}
                className={cn(
                  'min-h-8 flex-1 shrink-0 cursor-pointer rounded-full px-2 font-mono text-[11px] font-extrabold transition-all sm:px-2.5 sm:text-xs lg:flex-none',
                  active
                    ? 'bg-[#C93B2B] text-white shadow-[0_2px_0_#8F2217]'
                    : 'text-[#5C4A38] hover:bg-[#F3E7D0] hover:text-[#1C140D]',
                )}
              >
                {p.code}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 lg:ml-0">
          {/* Coins + streak + rank */}
          <span
            className="paper-inset inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2 text-[11px] font-extrabold text-[#1C140D] sm:min-h-10"
            data-testid="coins-pill"
            title={`${ui6.coinsShortLabel} · ${ui6.streakShortLabel}`}
          >
            <Coins className="size-4 text-[var(--accent-gold-ink)]" aria-hidden="true" />
            <span className="tabular-nums" aria-label={ui6.coinsShortLabel}>
              {coins}
            </span>
            {streak > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#C93B2B]" aria-label={ui6.streakShortLabel}>
                <Flame className="size-3.5" aria-hidden="true" />
                <span className="tabular-nums">{streak}</span>
              </span>
            )}
            <span className="hidden items-center gap-0.5 border-l border-[#DFD2B8] pl-1.5 text-[var(--bamboo-deep)] xl:inline-flex">
              <Crown className="size-3.5" aria-hidden="true" />
              {ui6.rankLabels[rank]}
            </span>
          </span>

          <button
            type="button"
            onClick={handleCycleAtmosphere}
            aria-label={ui6.atmoSwitchAria}
            data-testid="atmo-toggle"
            title={ui6.atmoSwitchAria}
            className="teak-btn inline-flex min-h-9 items-center gap-1 rounded-xl px-2 text-[11px] font-bold sm:min-h-10"
          >
            <AtmoIcon className="size-4" aria-hidden="true" />
            <span className="hidden md:inline">
              {atmosphereOverride === 'auto' ? `${ui6.atmoAuto} · ${atmoName}` : atmoName}
            </span>
          </button>

          <button
            type="button"
            data-testid="gloss-toggle"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onCycleGloss();
            }}
            aria-label={ui6.glossToggleAria}
            aria-pressed={glossLang !== 'off'}
            className={cn(
              'teak-btn inline-flex min-h-9 items-center gap-1 rounded-xl px-2 text-[11px] font-bold sm:min-h-10',
              glossLang !== 'off' && 'is-active',
            )}
          >
            <Languages className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{glossLabel}</span>
          </button>

          <AudioControlsBar
            variant="stall"
            testIdPrefix="stall"
            muted={muted}
            bgmOn={bgmOn}
            onToggleMute={onToggleMute}
            onToggleBgm={onToggleBgm}
            muteAria={ui.muteAria}
            unmuteAria={ui.unmuteAria}
            bgmOnAria={ui.bgmOnAria}
            bgmOffAria={ui.bgmOffAria}
          />
          <button
            type="button"
            data-testid="stall-phrasebook-btn"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              onOpenPhrasebook();
            }}
            aria-label={ui6.phrasebookAria}
            className="teak-btn hidden size-10 items-center justify-center rounded-xl md:inline-flex"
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
            className="teak-btn hidden size-10 items-center justify-center rounded-xl xl:inline-flex"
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
            className="teak-btn inline-flex min-h-9 items-center gap-1 rounded-xl px-2 font-mono text-xs font-bold sm:min-h-10"
          >
            <BookOpen className="size-4" aria-hidden="true" />
            <span className="tabular-nums">{collectionCount}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playGameSfx('sfx-bamboo-tap', 0.5);
              setCoachStep(0);
            }}
            aria-label={ui.helpAria}
            className="teak-btn hidden size-10 items-center justify-center rounded-xl sm:inline-flex"
          >
            <HelpCircle className="size-4.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE */}
      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col gap-2 p-2 sm:p-3 lg:grid lg:grid-cols-12 lg:gap-3 lg:p-4">
        {/* Canvas hero */}
        <section ref={benchWrapRef} className="relative order-2 flex min-h-[28dvh] flex-1 flex-col lg:order-1 lg:col-span-7 lg:min-h-0">
          {/* Toasts float at bottom-right of the bench; pause dismissal on hover/focus and support manual dismiss */}
          <div
            role="status"
            aria-live="polite"
            className={cn(
              'pointer-events-none absolute right-2.5 z-30 flex max-w-[82%] flex-col items-end gap-1.5 sm:right-3',
              phase === 'dye' || (phase === 'sculpt' && !sculptDone) ? 'bottom-14' : 'bottom-2.5',
            )}
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                data-testid="stall-toast"
                onMouseEnter={() => pauseToastTimer(t.id, 'hover')}
                onMouseLeave={() => resumeToastTimer(t.id, 'hover')}
                onFocus={() => pauseToastTimer(t.id, 'focus')}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    resumeToastTimer(t.id, 'focus');
                  }
                }}
                className={cn(
                  'paper-card pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full py-1 pl-3 pr-1.5 text-[11px] font-extrabold shadow-lg sm:pl-3.5 sm:text-xs',
                  t.tone === 'green' ? 'text-[#14532D]' : t.tone === 'red' ? 'text-[#7A1F14]' : 'text-[#7A4E0C]',
                )}
              >
                {t.tone === 'green' ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : t.tone === 'red' ? <Hand className="size-3.5 shrink-0" aria-hidden="true" /> : <Coins className="size-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{t.text}</span>
                <button
                  type="button"
                  data-testid="toast-dismiss-btn"
                  onClick={() => dismissToast(t.id)}
                  aria-label={a11y.toastDismissAria}
                  className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-current hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1C140D]"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          <GameBenchCanvas
            sounds={benchSounds}
            phase={phase}
            dyeReady={dyeReady}
            dna={dna}
            lang={lang}
            glossLang={glossLang}
            timeOfDay={timeOfDay}
            combActive={phase === 'style' && styleTab === 'comb'}
            glaze={glazeEnabled && glazeAvailable}
            allowFlickToPlant={playMode === 'stage-express' && !stagePlanted}
            celebrationTick={celebrationTick}
            popTick={popTick}
            resetSimTick={resetSimTick}
            floatingWord={floatingWord}
            mascotPicked={mascotPicked}
            sculptChallenge={sculpt}
            onSculptStroke={handleSculptStroke}
            dragAcc={dragAcc}
            onAccDrop={handleAccDrop}
            showSocketForAcc={phase === 'style' && styleTab === 'acc' && dna.accId === 'none' ? currentOrder.targetAcc : null}
            onMixChange={(mix) => setDna((prev) => (prev.mix === mix ? prev : { ...prev, mix }))}
            onKneadMetrics={setKneadMetrics}
            onAddGroove={addGroove}
            onFlickPlant={handlePlantToStage}
          />
        </section>

        <div className="contents lg:order-2 lg:col-span-5 lg:flex lg:min-h-0 lg:flex-col lg:gap-3">
          {/* GUEST TICKET */}
          {isOrderDriven ? (
            <section className="paper-card order-1 flex shrink-0 flex-col gap-1.5 rounded-2xl p-2 text-[#1C140D] sm:p-2.5 lg:order-none">
              {isRush && (
                <div className="flex flex-col gap-1.5" data-testid="rush-hud">
                  <div className="paper-inset flex flex-wrap items-center justify-between gap-2 rounded-xl px-2.5 py-1 font-mono text-[11px] font-extrabold">
                    <span
                      data-testid="rush-clock"
                      className={cn(
                        'inline-flex items-center gap-1',
                        !rushRelaxed && rushStarted && rushSecs <= 10
                          ? 'animate-pulse text-[#C93B2B]'
                          : rushWarningActive
                            ? 'text-[#B45309]'
                            : 'text-[#1C140D]',
                      )}
                    >
                      <Timer className="size-3.5" aria-hidden="true" />
                      <span>
                        {rushRelaxed
                          ? a11y.rushRelaxedBadge
                          : `${Math.floor(rushSecs / 60)}:${String(rushSecs % 60).padStart(2, '0')}`}
                      </span>
                      {rushPaused && !rushRelaxed && (
                        <span className="rounded bg-[#F7E2B8] px-1.5 py-0.5 text-[9px] text-[#7A4E0C]">
                          {a11y.rushPausedBadge}
                        </span>
                      )}
                    </span>
                    <span>
                      {ui6.rushScoreLabel} <span className="tabular-nums">{rushScore}</span>
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]',
                        rushFever ? 'bg-[#C93B2B] text-white' : 'bg-[#F3E7D0] text-[var(--bamboo-deep)]',
                      )}
                    >
                      {rushFever ? <Zap className="size-3" aria-hidden="true" /> : <Flame className="size-3" aria-hidden="true" />}
                      <span>
                        {ui6.rushComboLabel} ×{Math.max(1, Math.min(4, rushCombo))}
                        {rushFever ? ` ${ui6.rushFeverLabel}` : ''}
                      </span>
                    </span>
                  </div>

                  {/* Pre-start Relaxed Timer toggle + Start button OR active Pause / Extend (+20s) controls */}
                  {!rushFinished && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      {!rushStarted ? (
                        <>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={rushRelaxed}
                            data-testid="rush-relaxed-toggle"
                            onClick={() => {
                              playGameSfx('sfx-bamboo-tap', 0.5);
                              setRushRelaxed((v) => !v);
                            }}
                            className={cn(
                              'bamboo-chip inline-flex min-h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-bold',
                              rushRelaxed && 'is-active',
                            )}
                          >
                            <Hourglass className="size-3.5" aria-hidden="true" />
                            <span>{a11y.rushRelaxedToggle}</span>
                          </button>
                          <button
                            type="button"
                            data-testid="rush-start-btn"
                            onClick={handleStartRush}
                            className="lacquer-btn inline-flex min-h-8 items-center gap-1.5 rounded-xl px-3 text-[11px] font-extrabold"
                          >
                            <Play className="size-3.5 fill-current" aria-hidden="true" />
                            <span>{a11y.rushStartBtn}</span>
                          </button>
                        </>
                      ) : rushRelaxed ? (
                        <div className="flex w-full items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F6E8] px-2.5 py-1 text-[10.5px] font-bold text-[#14532D]">
                            <Hourglass className="size-3" aria-hidden="true" />
                            <span>{a11y.rushRelaxedToggle}</span>
                          </span>
                          <button
                            type="button"
                            data-testid="rush-finish-btn"
                            onClick={handleFinishRushNow}
                            className="teak-btn inline-flex min-h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold"
                          >
                            <span>{a11y.rushEndBtn}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex w-full flex-wrap items-center justify-between gap-1.5">
                          <button
                            type="button"
                            data-testid="rush-pause-btn"
                            aria-pressed={rushPaused}
                            onClick={handleToggleRushPause}
                            className={cn(
                              'teak-btn inline-flex min-h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold',
                              rushPaused && 'is-active',
                            )}
                          >
                            {rushPaused ? (
                              <Play className="size-3.5 fill-current" aria-hidden="true" />
                            ) : (
                              <Pause className="size-3.5" aria-hidden="true" />
                            )}
                            <span>{rushPaused ? a11y.rushResumeBtn : a11y.rushPauseBtn}</span>
                          </button>
                          <button
                            type="button"
                            data-testid="rush-extend-btn"
                            disabled={rushExtensionsLeft <= 0}
                            onClick={handleExtendRush}
                            aria-label={a11y.rushExtendAria(rushExtensionsLeft)}
                            className={cn(
                              'inline-flex min-h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold disabled:cursor-not-allowed disabled:opacity-45',
                              rushWarningActive ? 'lacquer-btn ring-2 ring-[#FDBA49]' : 'teak-btn',
                            )}
                          >
                            <PlusCircle className="size-3.5" aria-hidden="true" />
                            <span>{a11y.rushExtendBtn}</span>
                            <span className="font-mono text-[10px] opacity-80">({rushExtensionsLeft})</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {!rushRelaxed && (
                    <div className="flex items-center gap-2 text-[10px] font-bold text-[#5C4A38]">
                      <Hourglass className="size-3 shrink-0" aria-hidden="true" />
                      <span className="shrink-0">{ui6.rushPatienceLabel}</span>
                      <div
                        className="h-2 flex-1 overflow-hidden rounded-full bg-[#EADFC8]"
                        role="progressbar"
                        aria-label={ui6.rushPatienceLabel}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(patiencePct * 100)}
                      >
                        <div
                          className={cn(
                            'h-full rounded-full transition-[width] duration-300',
                            patiencePct > 0.5 ? 'bg-[#2E7D4F]' : patiencePct > 0.25 ? 'bg-[#D7A764]' : 'bg-[#C93B2B]',
                          )}
                          style={{ width: `${Math.round(patiencePct * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
              {playMode === 'daily' && (
                <div className="paper-inset flex items-center justify-between gap-2 rounded-xl px-2.5 py-1 font-mono text-[10px] font-bold text-[#916033]">
                  <span className="inline-flex items-center gap-1">
                    <CalendarCheck className="size-3.5" aria-hidden="true" />
                    <span>{ui6.dailyTitle(dailyOrder.dateKey)}</span>
                  </span>
                  {dailyStreak > 0 && <span>{ui6.dailyStreakLabel(dailyStreak)}</span>}
                </div>
              )}

              <div className="flex items-start gap-2 sm:gap-2.5">
                <div className="relative shrink-0" data-guest-mood={guestMood}>
                  <div
                    className={cn(
                      'flex size-14 items-center justify-center overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-[#FFF6E4] to-[#EEDDBC] sm:size-[4.5rem]',
                      guestMood === 'happy'
                        ? 'border-[#D7A764] shadow-[0_0_0_3px_rgba(215,167,100,0.35)]'
                        : guestMood === 'waiting'
                          ? 'border-[#C93B2B]/70'
                          : 'border-[#DFD2B8]',
                    )}
                  >
                    <img
                      src={langProfile.guestPortrait}
                      alt={langProfile.guestName}
                      className={cn(
                        'h-full w-full object-contain transition-transform duration-300',
                        guestMood === 'happy' && 'scale-110',
                        guestMood === 'waiting' && 'saturate-[0.7]',
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      'absolute -right-1.5 -top-1.5 inline-flex size-6 items-center justify-center rounded-full border-2 border-white shadow',
                      guestMood === 'happy'
                        ? 'bg-[#D7A764] text-[#1C140D]'
                        : guestMood === 'waiting'
                          ? 'bg-[#C93B2B] text-white'
                          : 'bg-[#F3E7D0] text-[#5C4A38]',
                    )}
                    aria-hidden="true"
                  >
                    {guestMood === 'waiting' ? <Hourglass className="size-3" /> : guestMood === 'happy' ? <Sparkles className="size-3" /> : <Smile className="size-3" />}
                  </span>
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#C93B2B] px-2 py-0.5 font-mono text-[9px] font-extrabold text-white shadow">
                    {currentOrder.role === 'elder' ? ui.roleElder : ui.roleFriend}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-serif text-sm font-extrabold text-[#1C140D]">
                          {langProfile.guestName}
                        </span>
                        <span className="rounded bg-[#F3E7D0] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5C4A38]">
                          {langProfile.code}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs font-bold text-[#1C140D] sm:text-sm">
                        “{langProfile.orderGreeting.native}”
                      </p>
                      <p className="truncate font-mono text-[10px] text-[#6B5440]">
                        {wordSub(langProfile.orderGreeting)}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="guest-speaker-btn"
                      onClick={() => {
                        unlockAndStartBgm();
                        announceWord(langProfile.orderGreeting, lang, '#D7A764', true, true);
                      }}
                      aria-label={ui.hearGuestAria}
                      className="lacquer-btn inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full sm:size-9"
                    >
                      <Volume2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  {clueTier !== 'clear' && (
                    <div className="paper-inset mt-1.5 rounded-xl px-2.5 py-1.5" data-testid="story-clue">
                      <p className="text-[11px] font-semibold italic leading-snug text-[#3A2A1C] sm:text-xs">
                        {ui6.storyClues[currentOrder.clueKey] ?? ''}
                      </p>
                      <button
                        type="button"
                        data-testid="clue-reveal-btn"
                        onClick={() => {
                          playGameSfx('sfx-bamboo-tap', 0.5);
                          setClueRevealed((v) => !v);
                        }}
                        aria-expanded={clueRevealed}
                        className="mt-1 inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-lg text-[11px] font-bold text-[#C93B2B] hover:underline"
                      >
                        {clueRevealed ? <EyeOff className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
                        <span>{clueRevealed ? ui6.clueHideBtn : ui6.clueRevealBtn}</span>
                      </button>
                    </div>
                  )}

                  {showRecipeChips ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        data-recipe="color"
                        onClick={() =>
                          announceWord(
                            getMixedWord(lang, currentOrder.targetP1, currentOrder.targetP2),
                            lang,
                            targetBlend.hex,
                            true,
                            true,
                          )
                        }
                        className={chipCls(colorMatched)}
                      >
                        <span className="size-3 shrink-0 rounded-full border border-black/20" style={{ backgroundColor: targetBlend.hex }} />
                        <span>{getMixedWord(lang, currentOrder.targetP1, currentOrder.targetP2).native}</span>
                        {colorMatched && <Check className="size-3.5" aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        data-recipe="mascot"
                        onClick={() => announceWord(langProfile.bases[currentOrder.targetBase], lang, targetBlend.hex, true, true)}
                        className={chipCls(baseMatched)}
                      >
                        <img src={CLAY_THUMB_PATH[currentOrder.targetBase]} alt="" className="size-4 shrink-0 object-contain" />
                        <span>{langProfile.bases[currentOrder.targetBase].native}</span>
                        {baseMatched && <Check className="size-3.5" aria-hidden="true" />}
                      </button>
                      <button
                        type="button"
                        data-recipe="prop"
                        onClick={() => announceWord(langProfile.accessories[currentOrder.targetAcc], lang, '#D7A764', true, true)}
                        className={chipCls(accMatched)}
                      >
                        <img src={ACC_THUMB_PATH[currentOrder.targetAcc]} alt="" className="size-4 shrink-0 object-contain" />
                        <span>{langProfile.accessories[currentOrder.targetAcc].native}</span>
                        {accMatched && <Check className="size-3.5" aria-hidden="true" />}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center gap-1" aria-hidden="true">
                      {[
                        { ok: colorMatched, Icon: Palette },
                        { ok: baseMatched, Icon: Shapes },
                        { ok: accMatched, Icon: Sparkles },
                      ].map(({ ok, Icon }, i) => (
                        <span
                          key={i}
                          className={cn(
                            'inline-flex size-7 items-center justify-center rounded-full border',
                            ok ? 'border-[#2E7D4F] bg-[#E3F6E8] text-[#14532D]' : 'border-[#DFD2B8] bg-[#FFFDF8] text-[#9C8468]',
                          )}
                        >
                          {ok ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : (
            <section className="paper-card order-1 flex shrink-0 items-center justify-between gap-2 rounded-2xl px-3 py-2 text-[#1C140D] lg:order-none">
              <div className="min-w-0">
                <h2 className="truncate font-serif text-sm font-bold sm:text-base">
                  {playMode === 'stage-express' ? `${ui.stageExpressTitle} · #${wallCode}` : ui.freeModeTitle}
                </h2>
                <p className="truncate text-[11px] text-[#5C4A38]">{ui.freeModeSub(langProfile.nameNative)}</p>
              </div>
              {playMode === 'free' && (
                <button
                  type="button"
                  onClick={handleRandomizeFree}
                  className="teak-btn inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-bold"
                >
                  <Dices className="size-4" aria-hidden="true" />
                  <span>{ui.shuffleBtn}</span>
                </button>
              )}
            </section>
          )}

          {/* ARTISAN DRAWER */}
          <footer className="paper-card order-3 flex max-h-[46dvh] shrink-0 flex-col gap-2 overflow-hidden rounded-2xl p-2 text-[#1C140D] sm:p-3 lg:order-none lg:max-h-none lg:min-h-0 lg:flex-1 lg:gap-3 lg:p-4">
            {/* 4-stage stepper */}
            {!stagePlanted && !rushFinished && (
              <ol className={cn('grid gap-1 rounded-xl', isRush ? 'grid-cols-3' : 'grid-cols-4')} aria-label={ui6.sculptHeaderTitle}>
                {phaseList.map((p, i) => {
                  const active = phase === p;
                  const unlocked = phaseUnlocked(p);
                  const done = phaseList.indexOf(phase) > i;
                  return (
                    <li key={p}>
                      <button
                        type="button"
                        data-phase-tab={p}
                        disabled={!unlocked}
                        aria-current={active ? 'step' : undefined}
                        onClick={() => {
                          if (!unlocked) return;
                          unlockAndStartBgm();
                          playGameSfx('sfx-bamboo-tap', 0.5);
                          if (p === 'sculpt' && phase === 'dye') goToSculpt();
                          else setPhase(p);
                        }}
                        className={cn(
                          'bamboo-chip inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-45 lg:text-xs',
                          active && 'is-active',
                        )}
                      >
                        {done ? <Check className="size-3.5 shrink-0 text-[#2E7D4F]" aria-hidden="true" /> : !unlocked ? <Lock className="size-3 shrink-0" aria-hidden="true" /> : null}
                        <span className="truncate">{phaseLabel[p]}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}

            {isRush && rushFinished ? (
              /* RUSH FINALE */
              <div
                role="status"
                aria-live="polite"
                className="flex flex-1 flex-col justify-between gap-2.5 py-1 text-center"
              >
                <div className="paper-inset space-y-1 rounded-xl px-3.5 py-3">
                  <div className="flex items-center justify-center gap-1.5">
                    <Flame className="size-4 text-[#C93B2B]" aria-hidden="true" />
                    <h3 className="font-serif text-base font-extrabold">{ui6.rushTimeUpTitle}</h3>
                  </div>
                  <p className="font-mono text-3xl font-extrabold text-[#C93B2B] tabular-nums">{rushScore}</p>
                  <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] font-bold text-[#5C4A38]">
                    <span>{ui6.rushOrdersDone(rushServed)}</span>
                    <span>·</span>
                    <span>
                      {ui6.rushBestLabel} {Math.max(bestRushScore, rushScore)}
                    </span>
                    {rushNewRecord && (
                      <span className="rounded-full bg-[#C93B2B] px-2 py-0.5 text-[10px] text-white">{ui6.rushNewRecordBadge}</span>
                    )}
                  </div>
                </div>
                <InlineStarRatingBar lang={lang} onPickStar={(s) => onOpenFeedback(s)} />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSwitchPlayMode('orders')}
                    className="teak-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                  >
                    <span>{ui6.rushBackOrdersBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartRush}
                    className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
                  >
                    <Flame className="size-4" aria-hidden="true" />
                    <span>{ui6.rushPlayAgainBtn}</span>
                  </button>
                </div>
              </div>
            ) : playMode === 'stage-express' && stagePlanted ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center gap-2.5 py-2 text-center"
              >
                <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#E3F6E8] text-[#2E7D4F] ring-1 ring-[#2E7D4F]/30">
                  <Award className="size-6" aria-hidden="true" />
                </div>
                <p className="font-serif text-base font-bold">{ui.plantedStageTitle}</p>
                <div className="grid w-full grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPostcard}
                    className="teak-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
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
                    className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                  >
                    <Sparkles className="size-4" aria-hidden="true" />
                    <span>{ui.sculptAnotherBtn}</span>
                  </button>
                </div>
              </div>
            ) : phase === 'dye' ? (
              /* STAGE 1: DYE WELLS + KNEAD */
              <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-3">
                <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5 lg:gap-3">
                <p className="text-[11px] font-bold text-[#5C4A38] lg:text-xs">
                  {!dyeReady ? ui.dyePrompt : kneadReady ? ui.doughReadyHint : ui6.kneadNeedMixHint}
                </p>

                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  {(['A', 'B'] as const).map((slot) => {
                    const pig = slot === 'A' ? dyeA : dyeB;
                    const active = activeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        data-dye-slot={slot}
                        aria-pressed={active}
                        onClick={() => {
                          playGameSfx('sfx-bamboo-tap', 0.45);
                          setActiveSlot(slot);
                        }}
                        className={cn(
                          'paper-inset flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1 text-left transition-all sm:min-h-14 sm:gap-2 sm:py-1.5',
                          active && 'ring-2 ring-[#C93B2B]/70',
                        )}
                      >
                        <span className="shrink-0 font-mono text-[11px] font-extrabold text-[#916033] sm:text-xs">{slot}</span>
                        {pig ? (
                          <span className="size-7 shrink-0 rounded-full shadow-[0_2px_4px_rgba(60,35,10,0.3)] sm:size-9" style={{ background: DYE_SPHERE_GRADIENTS[pig] }} />
                        ) : (
                          <span className="size-7 shrink-0 rounded-full border-2 border-dashed border-[#CBB896] bg-[#FFFDF8] sm:size-9" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px] font-bold sm:text-xs">{pig ? langProfile.dyes[pig].native : '—'}</span>
                          {pig && <span className="block truncate font-mono text-[9px] text-[#6B5440] sm:text-[10px]">{wordSub(langProfile.dyes[pig])}</span>}
                        </span>
                      </button>
                    );
                  })}
                  {dyeReady && (
                    <>
                      <ArrowRight className="size-3.5 shrink-0 text-[#916033] sm:size-4" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => announceWord(mixedWord, lang, blendNow.hex, true, true)}
                        className="flex shrink-0 cursor-pointer flex-col items-center gap-0.5"
                        aria-label={mixedWord.native}
                      >
                        <span className="size-8 rounded-full ring-2 ring-[#D7A764] sm:size-10" style={{ backgroundColor: blendNow.hex }} />
                      </button>
                    </>
                  )}
                </div>

                <div className="paper-inset grid grid-cols-5 gap-1 rounded-xl p-1.5 sm:gap-1.5 sm:p-2 lg:gap-2 lg:p-3">
                  {FOLK_PIGMENTS.map((pig) => {
                    const selected = dyeA === pig.id || dyeB === pig.id;
                    const dyeWord = langProfile.dyes[pig.id];
                    return (
                      <button
                        key={pig.id}
                        type="button"
                        data-dye-id={pig.id}
                        onClick={() => handleSelectPigment(pig.id)}
                        aria-pressed={selected}
                        className="flex min-h-11 cursor-pointer flex-col items-center gap-0.5 rounded-xl py-0.5 transition-transform active:scale-95 sm:min-h-12 sm:gap-1 sm:py-1"
                      >
                        <span
                          className={cn(
                            'size-9 rounded-full transition-all sm:size-11 lg:size-12',
                            selected ? 'scale-105 ring-2 ring-[#C93B2B] ring-offset-2 ring-offset-[#FAF6EE]' : 'ring-1 ring-black/10',
                          )}
                          style={{ background: DYE_SPHERE_GRADIENTS[pig.id] }}
                        />
                        <span className="max-w-full truncate text-[10px] font-bold lg:text-xs">{dyeWord.native}</span>
                        <span className="hidden max-w-full truncate font-mono text-[10px] text-[#6B5440] lg:block">{wordSub(dyeWord)}</span>
                      </button>
                    );
                  })}
                </div>

                {dyeReady && (
                  <div className="paper-inset flex flex-col gap-1 rounded-xl px-2.5 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2" data-testid="knead-meters">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-serif text-xs font-extrabold sm:text-sm">{mixedWord.native}</div>
                        <div className="truncate font-mono text-[9px] text-[#6B5440] sm:text-[10px]">{wordSub(mixedWord)}</div>
                      </div>
                      {kneadReady && kneadEval.quality !== 'good' && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D7A764] px-2 py-0.5 text-[10px] font-extrabold text-[#1C140D]">
                          <Award className="size-3" aria-hidden="true" />
                          {kneadEval.quality === 'master' ? ui6.kneadMasterBadge : ui6.kneadSilkyBadge}
                        </span>
                      )}
                    </div>
                    {[
                      { label: stripStepNumber(ui6.phaseMixLabel), pct: dna.mix, color: blendNow.hex, testid: 'mix-meter' },
                      { label: ui6.kneadSmoothnessLabel, pct: kneadEval.smoothnessPct, color: '#2E7D4F', testid: 'smooth-meter' },
                    ].map((m) => (
                      <div key={m.testid} className="flex items-center gap-2 text-[10px] font-bold text-[#5C4A38]">
                        <span className="w-16 shrink-0 truncate sm:w-20">{m.label}</span>
                        <div
                          className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#EADFC8] sm:h-2.5"
                          role="progressbar"
                          aria-label={m.label}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={m.pct}
                          data-testid={m.testid}
                        >
                          <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${m.pct}%`, backgroundColor: m.color }} />
                          {m.testid === 'mix-meter' && <span className="absolute inset-y-0 left-[80%] w-0.5 bg-[#1C140D]/40" aria-hidden="true" />}
                        </div>
                        <span className="w-8 shrink-0 text-right font-mono tabular-nums sm:w-9">{m.pct}%</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Desktop Botanical Recipe & Kneading Craft Plaque (eliminates empty right-panel void) */}
                <div className="paper-inset hidden flex-col gap-1.5 rounded-xl px-3 py-2.5 lg:flex">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#916033]">
                      {ui.formulaHeading}
                    </span>
                    <Sparkles className="size-3.5 text-[#D7A764]" aria-hidden="true" />
                  </div>
                  <p className="text-[11px] leading-snug text-[#5C4A38]">{ui.kneadTipDesktop}</p>
                </div>
                </div>

                <button type="button" data-testid="to-sculpt-btn" onClick={goToSculpt} disabled={!phaseUnlocked('sculpt')} className={ctaCls}>
                  {!phaseUnlocked('sculpt') && <Lock className="size-4" aria-hidden="true" />}
                  <span>{ui.toSculptCta}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : phase === 'sculpt' ? (
              /* STAGE 2: MASCOT + TACTILE SCULPT */
              <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-sm font-extrabold lg:text-base">{ui6.sculptHeaderTitle}</h3>
                  {mascotPicked && sculpt && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#5C4A38]" data-testid="sculpt-progress">
                      {Array.from({ length: SCULPT_TOTAL_STEPS }).map((_, i) => (
                        <span
                          key={i}
                          className={cn('size-2.5 rounded-full', i < sculpt.stepIndex ? 'bg-[#2E7D4F]' : 'bg-[#DFD2B8]')}
                        />
                      ))}
                      <span>{ui6.sculptStepProgress(sculpt.stepIndex, SCULPT_TOTAL_STEPS)}</span>
                    </span>
                  )}
                </div>

                <div className="grid min-h-0 flex-1 auto-rows-max content-start grid-cols-3 gap-1.5 overflow-y-auto p-0.5 sm:grid-cols-4 lg:grid-cols-3 lg:gap-2">
                  {FOLK_BASES.map((b) => {
                    const active = mascotPicked && dna.baseId === b.id;
                    const locked = !effectiveUnlocked.includes(b.id);
                    const rule = UNLOCKABLE_MASCOTS.find((r) => r.baseId === b.id);
                    const w = langProfile.bases[b.id];
                    return (
                      <button
                        key={b.id}
                        type="button"
                        data-base-id={b.id}
                        disabled={locked}
                        aria-pressed={active}
                        onClick={() => handleSelectBase(b.id)}
                        title={locked && rule ? ui6.lockedMascotHint(rule.unlockCoins) : w.native}
                        className={cn(tileCls(active), 'relative !min-h-[4.4rem] flex-col !items-center !gap-0.5 !py-1.5 text-center lg:!min-h-20', locked && 'cursor-not-allowed opacity-60')}
                      >
                        <img src={CLAY_THUMB_PATH[b.id]} alt="" className={cn('size-9 shrink-0 object-contain lg:size-11', locked && 'opacity-70 grayscale')} />
                        <span className="block max-w-full shrink-0 truncate text-[10px] font-bold leading-tight lg:text-xs">{w.native}</span>
                        {locked && rule ? (
                          <span className="inline-flex max-w-full shrink-0 items-center gap-0.5 truncate text-[9px] font-bold leading-tight text-[#916033]">
                            <Lock className="size-2.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{ui6.lockedMascotHint(rule.unlockCoins)}</span>
                          </span>
                        ) : (
                          <span className="hidden max-w-full shrink-0 truncate font-mono text-[9px] leading-tight text-[#6B5440] lg:block">{wordSub(w)}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="paper-inset flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#3A2A1C]">
                  <Hand className="size-4 shrink-0 text-[#916033]" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    {!mascotPicked
                      ? ui6.sculptPickMascotFirst
                      : sculptDone
                        ? sculpt?.quality === 'masterpiece'
                          ? ui6.sculptDoneMaster
                          : sculpt?.quality === 'great'
                            ? ui6.sculptDoneGreat
                            : ui6.sculptDoneGood
                        : ui6.sculptGestureHints[dna.baseId]}
                  </span>
                  {mascotPicked && sculpt && !sculptDone && (
                    <button
                      type="button"
                      data-testid="sculpt-tap-assist"
                      onClick={() => {
                        unlockAndStartBgm();
                        handleSculptStroke(SCULPT_TAP_ASSIST_ACCURACY);
                      }}
                      className="teak-btn inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold"
                    >
                      <Wand2 className="size-3.5" aria-hidden="true" />
                      <span>{ui6.sculptTapAssistBtn}</span>
                    </button>
                  )}
                </div>

                <button type="button" data-testid="to-style-btn" onClick={goToStyle} disabled={!phaseUnlocked('style')} className={ctaCls}>
                  {!phaseUnlocked('style') && <Lock className="size-4" aria-hidden="true" />}
                  <span>{ui6.toStyleCta}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : phase === 'style' ? (
              /* STAGE 3: STYLE (drag props, comb, plumpness, glaze, mood) */
              <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-3">
                <div className="grid shrink-0 grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'acc', label: ui.sculptTabAcc, icon: Sparkles },
                      { id: 'comb', label: ui.sculptTabComb, icon: Scissors },
                      { id: 'face', label: ui.sculptTabMood, icon: Smile },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      data-style-tab={id}
                      aria-pressed={styleTab === id}
                      onClick={() => {
                        playGameSfx('sfx-bamboo-tap', 0.5);
                        setStyleTab(id);
                      }}
                      className={cn(
                        'bamboo-chip inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl text-[11px] font-bold lg:min-h-10 lg:text-xs',
                        styleTab === id && 'is-active',
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>

                {styleTab === 'acc' && (
                  <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-0.5">
                    <p className="text-[11px] font-semibold text-[#5C4A38]">{ui6.dragAccPrompt}</p>
                    <div className="grid auto-rows-max content-start grid-cols-3 gap-1.5 lg:gap-2">
                      {CULTURAL_ACCESSORIES.filter((a) => a.id !== 'none').map((acc) => {
                        const id = acc.id as PropId;
                        const active = dna.accId === id;
                        const w = langProfile.accessories[id];
                        return (
                          <button
                            key={id}
                            type="button"
                            data-acc-id={id}
                            aria-pressed={active}
                            onPointerDown={(e) => {
                              if (e.pointerType === 'mouse' && e.button !== 0) return;
                              e.currentTarget.setPointerCapture?.(e.pointerId);
                              accDragRef.current = { accId: id, startX: e.clientX, startY: e.clientY, moved: false, pointerId: e.pointerId };
                            }}
                            onPointerMove={(e) => {
                              const d = accDragRef.current;
                              if (!d || d.pointerId !== e.pointerId) return;
                              if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 8) return;
                              d.moved = true;
                              setGhostOverBench(isOverBench(e.clientX, e.clientY));
                              setDragAcc({ accId: d.accId, clientX: e.clientX, clientY: e.clientY, released: false });
                            }}
                            onPointerUp={(e) => {
                              const d = accDragRef.current;
                              if (!d || d.pointerId !== e.pointerId) return;
                              accDragRef.current = null;
                              e.currentTarget.releasePointerCapture?.(e.pointerId);
                              if (!d.moved) {
                                handleTapAccessory(d.accId);
                                return;
                              }
                              setDragAcc({ accId: d.accId, clientX: e.clientX, clientY: e.clientY, released: true });
                            }}
                            onPointerCancel={() => {
                              accDragRef.current = null;
                              setDragAcc(null);
                            }}
                            onClick={(e) => {
                              // Keyboard activation (Enter / Space) — pointer taps are handled above
                              if (e.detail === 0) handleTapAccessory(id);
                            }}
                            className={cn(tileCls(active), '!min-h-[4.25rem] touch-none flex-col !items-center !gap-0.5 !py-1.5 text-center lg:!min-h-20')}
                          >
                            <img src={ACC_THUMB_PATH[id]} alt="" draggable={false} className="pointer-events-none size-9 shrink-0 object-contain lg:size-11" />
                            <span className="block max-w-full shrink-0 truncate text-[10px] font-bold leading-tight lg:text-xs">{w.native}</span>
                            <span className="hidden max-w-full shrink-0 truncate font-mono text-[9px] leading-tight text-[#6B5440] lg:block">{wordSub(w)}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Desktop Cultural Bridge Preview Plaque (eliminates empty right-panel void) */}
                    <div className="paper-inset mt-1 hidden flex-col gap-1 rounded-xl px-3 py-2.5 lg:flex">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#916033]">
                          {ui.culturalBridgeBadge} · {culturalStory.badgeTag}
                        </span>
                        <Sparkles className="size-3.5 text-[#D7A764]" aria-hidden="true" />
                      </div>
                      <p className="font-serif text-xs font-extrabold text-[#1C140D]">{culturalStory.title}</p>
                      <p className="line-clamp-3 text-[11px] leading-snug text-[#5C4A38]">{culturalStory.body}</p>
                    </div>
                  </div>
                )}

                {styleTab === 'comb' && (
                  <div className="paper-inset space-y-2 rounded-xl p-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#3A2A1C]">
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
                            pushUndo();
                          }
                        }}
                        onBlur={() => {
                          squashUndoRecordedRef.current = false;
                        }}
                        onChange={(e) => {
                          if (!squashUndoRecordedRef.current) {
                            squashUndoRecordedRef.current = true;
                            pushUndo();
                          }
                          setDna((prev) => ({ ...prev, squash: Number(e.target.value) }));
                        }}
                        aria-label={ui.plumpnessLabel}
                        className="h-2 w-32 accent-[#C93B2B]"
                      />
                    </div>
                    {dna.grooves.length > 0 && !isFree && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#D7A764] px-2 py-0.5 text-[10px] font-extrabold text-[#1C140D]">
                        <Award className="size-3" aria-hidden="true" />
                        {ui6.carveArtisanBonus}
                      </span>
                    )}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button type="button" onClick={handleAutoCarve} className="teak-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold">
                        <Wand2 className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{ui.autoCarveBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleUndoGroove}
                        disabled={dna.grooves.length === 0}
                        className="teak-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold disabled:opacity-40"
                      >
                        <Undo2 className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {ui.undoGrooveBtn} ({dna.grooves.length}/{MAX_GROOVES})
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={!glazeAvailable}
                        onClick={() => {
                          playGameSfx('sfx-clay-pop', 0.55);
                          onToggleGlaze();
                        }}
                        aria-pressed={glazeEnabled && glazeAvailable}
                        className={cn(
                          'teak-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold disabled:opacity-45',
                          glazeEnabled && glazeAvailable && 'is-active',
                        )}
                      >
                        {glazeAvailable ? <Sparkles className="size-3.5 shrink-0" aria-hidden="true" /> : <Lock className="size-3.5 shrink-0" aria-hidden="true" />}
                        <span className="truncate">{glazeEnabled && glazeAvailable ? ui6.glazeOnLabel : ui6.glazeOffLabel}</span>
                      </button>
                    </div>
                  </div>
                )}

                {styleTab === 'face' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {CLAY_FACES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={dna.faceId === f.id}
                        onClick={() => handleSelectFace(f.id)}
                        className={cn('bamboo-chip min-h-11 cursor-pointer rounded-xl px-3 text-xs font-bold', dna.faceId === f.id && 'is-active')}
                      >
                        {ui.faces[f.id]}
                      </button>
                    ))}
                  </div>
                )}

                {isRush ? (
                  <button type="button" data-testid="rush-serve-btn" onClick={handleRushServe} className={ctaCls}>
                    <Flame className="size-4" aria-hidden="true" />
                    <span>{ui6.rushServeFastBtn}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                ) : playMode === 'stage-express' ? (
                  <button type="button" onClick={() => void handlePlantToStage()} disabled={stageSubmitting} className={ctaCls}>
                    <Send className="size-4" aria-hidden="true" />
                    <span>{ui.plantStageCta}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="to-serve-btn"
                    onClick={() => {
                      playGameSfx('sfx-bamboo-tap', 0.6);
                      setPhase('serve');
                    }}
                    className={ctaCls}
                  >
                    <span>{ui.toServeCta}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : (
              /* STAGE 4: SERVE */
              <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-3">
                {!isScored ? (
                  <div className="flex flex-col gap-2 py-1">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="open-ar-booth"
                        onClick={() => {
                          playGameSfx('sfx-bamboo-tap', 0.6);
                          setPhotoBoothOpen(true);
                        }}
                        className="teak-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                      >
                        <Camera className="size-4" aria-hidden="true" />
                        <span>{ui.arPhotoShortBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenPostcard}
                        className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
                      >
                        <Download className="size-4" aria-hidden="true" />
                        <span>{ui.savePostcardFullBtn}</span>
                      </button>
                    </div>
                    {wallCode && (
                      <button
                        type="button"
                        onClick={() => void handlePlantToStage()}
                        className="teak-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold"
                      >
                        <Send className="size-4" aria-hidden="true" />
                        <span>{ui.plantStageCta}</span>
                      </button>
                    )}
                  </div>
                ) : handoverStatus === 'won' && delivery ? (
                  <div className="flex min-h-0 flex-1 flex-col gap-2 lg:gap-2.5" data-testid="serve-result">
                    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5 lg:gap-2.5">
                    <div
                      role="status"
                      aria-live="polite"
                      className="paper-inset flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-serif text-sm font-extrabold text-[#14532D]">{ui.wonHeadline}</p>
                          {playMode === 'daily' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F6E8] px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#14532D]">
                              <CalendarCheck className="size-2.5" aria-hidden="true" />
                              <span>{ui6.dailyClearedBadge}</span>
                            </span>
                          )}
                          {earnedVoiceBadge && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#D7A764] px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#1C140D]">
                              <Mic className="size-2.5" aria-hidden="true" />
                              <span>{ui.voiceMedalLabel}</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-[#5C4A38]">{handoverFeedback}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5" aria-label={`${delivery.stars}/3`}>
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={cn('size-5', s <= delivery.stars ? 'fill-[#E0A526] text-[#B07A12]' : 'text-[#CBB896]')}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Coin breakdown */}
                    <div className="paper-inset rounded-xl px-3 py-2" data-testid="coin-breakdown">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-serif text-sm font-extrabold">
                          <Coins className="size-4 text-[var(--accent-gold-ink)]" aria-hidden="true" />
                          {ui6.coinsShortLabel}
                        </span>
                        <span className="font-mono text-xl font-extrabold text-[var(--accent-gold-ink)]">
                          +<CoinCountUp target={delivery.totalCoinsEarned} />
                        </span>
                      </div>
                      <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] font-semibold text-[#5C4A38] sm:text-[11px]">
                        {[
                          { label: `${'★'.repeat(delivery.stars)}`, v: delivery.baseCoins },
                          { label: stripStepNumber(ui6.phaseMixLabel), v: delivery.kneadBonusCoins },
                          { label: stripStepNumber(ui6.phaseSculptLabel), v: delivery.sculptBonusCoins },
                          { label: stripCoinSuffix(ui6.carveArtisanBonus), v: delivery.carveBonus },
                          { label: stripStepNumber(ui6.phaseServeLabel), v: delivery.speedTipCoins, icon: true },
                          { label: ui6.streakShortLabel, v: delivery.streakBonusCoins },
                          { label: ui.voiceMedalLabel, v: delivery.voiceBonusCoins },
                        ]
                          .filter((r) => r.v > 0)
                          .map((r) => (
                            <li key={r.label} className="flex items-center justify-between gap-1">
                              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                                {r.icon && <Timer className="size-3 shrink-0" aria-hidden="true" />}
                                <span className="truncate">{r.label}</span>
                              </span>
                              <span className="font-mono tabular-nums text-[#1C140D]">+{r.v}</span>
                            </li>
                          ))}
                      </ul>
                      {delivery.rankedUp && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#2E7D4F]">
                          <Crown className="size-3.5" aria-hidden="true" />
                          {ui6.rankLabels[delivery.newRank]}
                        </p>
                      )}
                    </div>

                    <div className="paper-inset rounded-xl px-3 py-2 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#916033]">
                          {ui.culturalBridgeBadge} · {culturalStory.badgeTag}
                        </span>
                        <Sparkles className="size-3.5 text-[#D7A764]" aria-hidden="true" />
                      </div>
                      <p className="mt-0.5 font-serif text-xs font-bold">{culturalStory.title}</p>
                      <p className="mt-0.5 line-clamp-3 text-[11px] leading-snug text-[#3A2A1C]">{culturalStory.body}</p>
                    </div>

                    <InlineStarRatingBar lang={lang} onPickStar={(s) => onOpenFeedback(s)} />
                    </div>

                    <div className="mt-auto grid shrink-0 grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        data-testid="open-ar-booth"
                        onClick={() => {
                          playGameSfx('sfx-bamboo-tap', 0.6);
                          setPhotoBoothOpen(true);
                        }}
                        className="teak-btn inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold"
                      >
                        <Camera className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{ui.arPhotoShortBtn}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="open-postcard-btn"
                        onClick={handleOpenPostcard}
                        className="teak-btn inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold"
                      >
                        <Download className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{ui.postcardShortBtn}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="next-guest-btn"
                        onClick={handleNextOrder}
                        className="lacquer-btn inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-extrabold"
                      >
                        <span className="truncate">{ui.nextGuestShortBtn}</span>
                        <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5 lg:gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#3A2A1C]">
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
                            micListening && 'is-active animate-pulse',
                          )}
                        >
                          {micListening ? <MicOff className="size-3.5" aria-hidden="true" /> : <Mic className="size-3.5" aria-hidden="true" />}
                          <span>{micListening ? ui.micListeningBtn : ui.micStartBtn}</span>
                        </button>
                      )}
                    </div>
                    {micNote && (
                      <div
                        role={micIsError ? 'alert' : 'status'}
                        aria-live={micIsError ? 'assertive' : 'polite'}
                        className="paper-inset rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#3A2A1C]"
                      >
                        {micNote}
                      </div>
                    )}
                    {handoverStatus === 'oops' && (
                      <div
                        role="status"
                        className="rounded-xl border border-[#C93B2B]/40 bg-[#FDECE8] px-3 py-1.5 text-[11px] font-bold text-[#7A1F14]"
                      >
                        {handoverFeedback}
                      </div>
                    )}
                    {shuffledCards.map((card) => {
                      const g = glossOf(card);
                      return (
                        <div key={card.tier} className="paper-inset flex items-center gap-2 rounded-xl px-2.5 py-1.5 lg:gap-3 lg:px-3.5 lg:py-2.5">
                          <button
                            type="button"
                            data-card-speaker={card.tier}
                            onClick={() => {
                              unlockAndStartBgm();
                              playNativeVoice(lang, card.audioKey, card.native, { forceUnmute: true });
                            }}
                            aria-label={ui.previewGreetingAria}
                            className="teak-btn inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full lg:size-10"
                          >
                            <Volume2 className="size-3.5 lg:size-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            data-tier={card.tier}
                            onClick={() => handlePickGreeting(card)}
                            className="min-w-0 flex-1 cursor-pointer text-left"
                          >
                            <div className="line-clamp-2 text-xs font-extrabold leading-snug lg:text-sm">{card.native}</div>
                            <div className="line-clamp-1 font-mono text-[10px] font-semibold text-[#916033] lg:text-xs">{card.phonetic}</div>
                            {g && <div className="line-clamp-1 text-[10px] font-medium text-[#5C4A38] lg:text-xs">{g}</div>}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </footer>
        </div>
      </main>

      {/* Drag ghost (outside the canvas; the canvas draws its own preview + snap ring) */}
      {dragAcc && !dragAcc.released && !ghostOverBench && (
        <img
          src={ACC_THUMB_PATH[dragAcc.accId]}
          alt=""
          aria-hidden="true"
          className="pointer-events-none fixed z-50 size-16 -translate-x-1/2 -translate-y-1/2 object-contain opacity-85 drop-shadow-lg"
          style={{ left: dragAcc.clientX, top: dragAcc.clientY }}
        />
      )}

      {/* Coach overlay */}
      {coachStep >= 0 && coachStep < coachCopy.length && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tohe-coach-title"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setCoachStep(-1);
              onDismissCoach();
              return;
            }
            if (e.key !== 'Tab' || !coachDialogRef.current) return;
            const focusables = Array.from(
              coachDialogRef.current.querySelectorAll<HTMLElement>(
                'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
              ),
            );
            if (focusables.length === 0) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1C10]/40 p-4 backdrop-blur-[2px]"
        >
          <div ref={coachDialogRef} className="paper-card w-full max-w-sm rounded-2xl p-4 text-[#1C140D]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 id="tohe-coach-title" className="rounded-full bg-[#C93B2B] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                {coachCopy[coachStep].badge}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCoachStep(-1);
                  onDismissCoach();
                }}
                aria-label={ui.coachCloseAria}
                className="teak-btn inline-flex size-8 cursor-pointer items-center justify-center rounded-lg"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mb-4 text-sm leading-relaxed">{coachCopy[coachStep].text}</p>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setCoachStep(-1);
                  onDismissCoach();
                }}
                className="teak-btn min-h-10 rounded-xl px-3 text-xs font-bold"
              >
                {ui.coachSkipBtn}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  playGameSfx('sfx-bamboo-tap', 0.5);
                  if (coachStep < coachCopy.length - 1) {
                    setCoachStep((s) => s + 1);
                  } else {
                    setCoachStep(-1);
                    onDismissCoach();
                  }
                }}
                className="lacquer-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold"
              >
                <span>{coachStep < coachCopy.length - 1 ? ui.coachNextBtn : ui.coachDoneBtn}</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <PostcardModal
        open={Boolean(postcardPayload)}
        payload={postcardPayload}
        lang={lang}
        glossLang={glossLang}
        wallCode={wallCode}
        onClose={() => setPostcardPayload(null)}
        onPlantToWall={wallCode ? () => void handlePlantToStage() : undefined}
      />

      <PhotoBoothModal
        open={photoBoothOpen}
        dna={dna}
        lang={lang}
        glossLang={glossLang}
        nativeLine={
          (langProfile.handoverCards.find((c) => c.tier === currentOrder.targetTier) ?? langProfile.handoverCards[1]).native
        }
        glossLine={culturalStory.title}
        onClose={() => setPhotoBoothOpen(false)}
      />
    </div>
  );
}
