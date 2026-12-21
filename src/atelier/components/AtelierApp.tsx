'use client';

/**
 * Global Tò He Atelier (`/`) — Locked 100dvh Tactile 2.5D Clay-Sculpting & 6-Language Web Game.
 *
 * Handles:
 *  - Guided Guest Orders (12 multilingual guests across EN, KR, JP, FR, CN, RU)
 *  - Free Clay Atelier sandbox + deterministic PNG Souvenir Postcard export
 *  - Live Auditorium Stage Express mode (`/?wall=CODE`, SFX muted politely by default)
 *  - Legacy classroom QR forward (`/?pin=XXXXXX` -> `/study?pin=XXXXXX`)
 */
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  HelpCircle,
  Menu,
  Music,
  Palette,
  Presentation,
  Radio,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import {
  ClayBenchCanvas,
  type BenchMode,
} from './ClayBenchCanvas';
import {
  CraftControlsTray,
  type AtelierMode,
  type SculptTab,
} from './CraftControlsTray';
import { GuestOrderHeader, type GuestPortraitMood } from './GuestOrderHeader';
import { PassportDrawer } from './PassportDrawer';
import { PostcardModal } from './PostcardModal';
import { SpotlightTutorial } from './SpotlightTutorial';
import {
  CULTURAL_ACCESSORIES,
  FACE_LABELS_FALLBACK,
  FOLK_BASES,
  getAccessoryMeta,
  getFolkBaseMeta,
  getUlisLangMeta,
  ULIS_LANGUAGES,
} from './atelierHelpers';
import {
  evaluateOrderHandover,
  GUEST_ORDERS,
  type GuestOrder,
  type HandoverEvaluation,
} from '@/atelier/data/guestOrders';
import { getAtelierCopy } from '@/atelier/data/i18n';
import {
  createDefaultDna,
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
  hydrateFolkMusicPreference,
  playCelebrationFanfare,
  playCombCarve,
  playPlantFlick,
  playSpotlightStep,
  setFolkMusicEnabled,
  stopFolkMusicSession,
} from '@/atelier/engine/folkAudio';
import { shouldAutoOpenSpotlight } from '@/atelier/lib/spotlightLayout';
import {
  getPigmentMeta,
  getRecipeKey,
  mixPigments,
  PIGMENT_IDS,
  type PigmentId,
} from '@/atelier/engine/pigmentRecipes';
import type { PostcardPayload } from '@/atelier/engine/postcardExporter';
import { submitFigurineToWall } from '@/atelier/lib/wallChannel';
import {
  useAtelierStore,
  type SavedFigurineItem,
} from '@/atelier/store/atelier-store';
import { SoundControl } from '@/components/SoundControl';
import { ToHeStickIcon } from '@/components/icons/ToHeAnimatedIcons';
import {
  playButtonPress,
  playSoftWarning,
  playTabSwitch,
  playTileTap,
  setAudioMuted,
} from '@/lib/audioFeedback';
import {
  buildStudyPinUrl,
  normalizeWallCode,
  ROUTES,
} from '@/lib/routes';
import {
  prefetchSpeech,
  preloadSpeechVoices,
  speakInLanguage,
  stopSpeech,
} from '@/lib/speech';
import { cn } from '@/lib/utils';

const emptySubscribe = () => () => {};

function readUrlSearch(): string {
  if (typeof window === 'undefined') return '';
  return window.location.search;
}

const PRESET_CARVE_PATTERNS: readonly GrooveStroke[] = [
  [62, 150, 118, 174],
  [138, 174, 194, 150],
  [76, 190, 180, 190],
  [52, 130, 92, 150],
  [204, 130, 164, 150],
];

const SIGNATURE_FOLK_BLENDS: ReadonlyArray<{
  p1: PigmentId;
  p2: PigmentId;
  shortVi: string;
  shortEn: string;
}> = [
  { p1: 'gac', p2: 'hoe', shortVi: 'Cam', shortEn: 'Orange' },
  { p1: 'gac', p2: 'rice', shortVi: 'Hồng', shortEn: 'Pink' },
  { p1: 'cham', p2: 'hoe', shortVi: 'Đọt Tre', shortEn: 'Bamboo' },
  { p1: 'gac', p2: 'cham', shortVi: 'Tím', shortEn: 'Purple' },
  { p1: 'cham', p2: 'rice', shortVi: 'Ngọc', shortEn: 'Jade' },
];

const STARTER_PIGMENT_PAIRS: ReadonlyArray<readonly [PigmentId, PigmentId]> = [
  ['gac', 'rice'],
  ['cham', 'rice'],
  ['hoe', 'rice'],
  ['gac', 'hoe'],
];

/**
 * Create a lively showcase starter Tò He for a guest order that NEVER pre-matches
 * the guest's target dye pair, target folk base, or target accessory (0/3 pre-checked).
 */
function createStarterDnaForOrder(order: GuestOrder, seed: number): FigurineDNA {
  const targetKey = getRecipeKey(order.targetP1, order.targetP2);
  const startPair =
    STARTER_PIGMENT_PAIRS.find(([a, b]) => getRecipeKey(a, b) !== targetKey) ??
    (['rice', 'rice'] as const);
  const startBaseIdx =
    (FOLK_BASE_IDS.indexOf(order.targetBaseId) + 1) % FOLK_BASE_IDS.length;
  const startBase = FOLK_BASE_IDS[startBaseIdx];

  return createDefaultDna({
    baseId: startBase,
    p1: startPair[0],
    p2: startPair[1],
    mix: 0,
    accId: 'none',
    lang: order.lang,
    seed,
  });
}

export function AtelierApp() {
  // Static-export-safe URL query reading via useSyncExternalStore
  const searchStr = useSyncExternalStore(emptySubscribe, readUrlSearch, () => '');
  const { wallCode, legacyPin } = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const rawWall = params.get('wall') ?? '';
    const normWall = normalizeWallCode(rawWall);
    const rawPin = (params.get('pin') ?? '').replace(/\D/g, '');
    return {
      wallCode: normWall.length === 6 ? normWall : '',
      legacyPin: rawPin.length === 6 ? rawPin : '',
    };
  }, [searchStr]);

  const locale = useAtelierStore((s) => s.locale);
  const toggleLocale = useAtelierStore((s) => s.toggleLocale);
  const completedOrderIds = useAtelierStore((s) => s.completedOrderIds);
  const unlockedPhrases = useAtelierStore((s) => s.unlockedPhrases);
  const onboardingSeen = useAtelierStore((s) => s.onboardingSeen);
  const hasHydrated = useAtelierStore((s) => s.hasHydrated);
  const setHasHydrated = useAtelierStore((s) => s.setHasHydrated);
  const markOnboardingSeen = useAtelierStore((s) => s.markOnboardingSeen);
  const setMusicStoreEnabled = useAtelierStore((s) => s.setMusicEnabled);
  const recordOrderComplete = useAtelierStore((s) => s.recordOrderComplete);
  const saveFigurine = useAtelierStore((s) => s.saveFigurine);

  const copy = getAtelierCopy(locale);

  const [modeOverride, setModeOverride] = useState<AtelierMode | null>(null);
  const mode: AtelierMode = modeOverride ?? (wallCode ? 'stage-express' : 'orders');

  const [orderIndex, setOrderIndex] = useState(0);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [sculptTab, setSculptTab] = useState<SculptTab>('shape');
  const combActive = sculptTab === 'comb' && (mode !== 'orders' || step === 3);
  const [handoverEval, setHandoverEval] = useState<HandoverEvaluation | null>(null);
  const [oopsTick, setOopsTick] = useState(0);
  const [celebrationTick, setCelebrationTick] = useState(0);
  const [resetSimTick, setResetSimTick] = useState(0);
  const [passportOpen, setPassportOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [manualTourOpen, setManualTourOpen] = useState(false);
  const [postcardPayload, setPostcardPayload] = useState<PostcardPayload | null>(null);
  const [stagePlanted, setStagePlanted] = useState(false);
  const [stageSubmitting, setStageSubmitting] = useState(false);
  const [musicLive, setMusicLive] = useState(false);

  const currentOrder = GUEST_ORDERS[orderIndex % GUEST_ORDERS.length];

  const [dna, setDna] = useState<FigurineDNA>(() =>
    createStarterDnaForOrder(GUEST_ORDERS[0], 20260831),
  );

  // Track which pigment slot updates next when tapping 2 of 5 natural pigment balls
  const pigmentSlotRef = useRef<1 | 2>(1);
  const wallMutedInitRef = useRef(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const celebrationTtsTimerRef = useRef<number | null>(null);

  const clearCelebrationTtsTimer = useCallback(() => {
    if (celebrationTtsTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(celebrationTtsTimerRef.current);
      celebrationTtsTimerRef.current = null;
    }
  }, []);

  // Ensure Zustand persist hydration gate unblocks cleanly on mount if already rehydrated
  useEffect(() => {
    if (!hasHydrated && useAtelierStore.persist?.hasHydrated?.()) {
      setHasHydrated(true);
    }
  }, [hasHydrated, setHasHydrated]);

  const autoSpotlightOpen = shouldAutoOpenSpotlight({
    hasHydrated,
    onboardingSeen,
    wallCode,
    legacyPin,
    mode,
  });
  const spotlightOpen = manualTourOpen || autoSpotlightOpen;

  const handleCloseSpotlight = useCallback(() => {
    setManualTourOpen(false);
    markOnboardingSeen();
  }, [markOnboardingSeen]);

  const handleReplaySpotlight = useCallback(() => {
    playSpotlightStep(0);
    setMenuOpen(false);
    setManualTourOpen(true);
  }, []);

  // Prefetch studio neural TTS audio for active guest order so speaker taps play instantly (<20ms)
  useEffect(() => {
    if (mode !== 'orders') return;
    prefetchSpeech(currentOrder.requestNative, currentOrder.lang, 0.94, currentOrder.role);
    prefetchSpeech(currentOrder.viCraftWord, 'vi', 0.94, 'peer');
    const targetOpt = currentOrder.politenessOptions.find((o) => o.tier === currentOrder.targetTier);
    if (targetOpt) {
      prefetchSpeech(targetOpt.native, currentOrder.lang, 0.94, currentOrder.role);
    }
  }, [currentOrder, mode]);

  // Redirect legacy `/?pin=123456` cleanly to `/study?pin=123456`
  useEffect(() => {
    if (!legacyPin || typeof window === 'undefined') return;
    window.location.replace(buildStudyPinUrl(window.location.origin, legacyPin));
  }, [legacyPin]);

  // Preload speech voices, hydrate music preference safely once & reflect global mute in music badge
  useEffect(() => {
    preloadSpeechVoices();
    const pref = hydrateFolkMusicPreference();
    if (pref && !wallCode) {
      stopFolkMusicSession(); // Wait for explicit user click so autoplay policy is respected without erasing preference
    }
    const onSoundChange = (e: Event) => {
      const detail = (e as CustomEvent<{ isMuted: boolean }>).detail;
      if (detail?.isMuted) {
        setMusicLive(false);
      }
    };
    window.addEventListener('tohe_sound_change', onSoundChange);
    return () => {
      window.removeEventListener('tohe_sound_change', onSoundChange);
      clearCelebrationTtsTimer();
      stopFolkMusicSession();
      stopSpeech();
    };
  }, [clearCelebrationTtsTimer, wallCode]);

  // Dismiss corner menu on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  // Phones scanning `/stage` QR (`?wall=CODE`) start with SFX politely muted by default
  useEffect(() => {
    if (wallCode && !wallMutedInitRef.current) {
      wallMutedInitRef.current = true;
      setAudioMuted(true, false);
    }
  }, [wallCode]);

  const handleToggleMusic = () => {
    const next = !musicLive;
    setMusicLive(next);
    setMusicStoreEnabled(next);
    setFolkMusicEnabled(next);
  };

  const handleSelectPigment = useCallback((pigment: PigmentId) => {
    setDna((prev) => {
      const slot = pigmentSlotRef.current;
      pigmentSlotRef.current = slot === 1 ? 2 : 1;
      const nextP1 = slot === 1 ? pigment : prev.p1;
      const nextP2 = slot === 2 ? pigment : prev.p2;
      return {
        ...prev,
        p1: nextP1,
        p2: nextP2,
        mix: mode === 'orders' ? 0 : 100,
      };
    });
    if (mode === 'orders') {
      setResetSimTick((t) => t + 1);
    }
  }, [mode]);

  const handleMixChange = useCallback((mix: number) => {
    setDna((prev) => (prev.mix === mix ? prev : { ...prev, mix }));
  }, []);

  const handleAddGroove = useCallback((stroke: GrooveStroke) => {
    setDna((prev) => ({
      ...prev,
      grooves: [...prev.grooves.slice(-(MAX_GROOVES - 1)), stroke],
    }));
  }, []);

  const handleAutoCarve = useCallback(() => {
    playCombCarve();
    setDna((prev) => {
      const nextPattern =
        PRESET_CARVE_PATTERNS[prev.grooves.length % PRESET_CARVE_PATTERNS.length];
      return {
        ...prev,
        grooves: [...prev.grooves.slice(-(MAX_GROOVES - 1)), nextPattern],
      };
    });
  }, []);

  const handleUndoGroove = useCallback(() => {
    setDna((prev) => ({
      ...prev,
      grooves: prev.grooves.slice(0, -1),
    }));
  }, []);

  const handleAdvanceStep = useCallback(
    (nextStep: 1 | 2 | 3 | 4) => {
      setStep(nextStep);
      setSculptTab('shape');
      if (nextStep === 2) {
        pigmentSlotRef.current = 1;
      }
      if (nextStep === 3) {
        setDna((prev) => ({ ...prev, mix: Math.max(prev.mix, 100) }));
      }
      if (nextStep === 4) {
        setHandoverEval(null);
        setOopsTick(0);
      }
    },
    [],
  );

  const handlePickHandoverTier = useCallback(
    (tier: PolitenessTier) => {
      if (handoverEval?.registerMatched) return;
      const evaluation = evaluateOrderHandover(currentOrder, dna, tier);
      setHandoverEval(evaluation);
      const chosen = currentOrder.politenessOptions.find((o) => o.tier === tier);

      if (evaluation.registerMatched) {
        playCelebrationFanfare();
        clearCelebrationTtsTimer();
        if (chosen && typeof window !== 'undefined') {
          // Unlock Web Audio synchronously inside user gesture & play studio neural voice right after whistle
          speakInLanguage(chosen.native, currentOrder.lang, 0.94, {
            role: currentOrder.role,
            delayMs: 420,
          });
        }
        setCelebrationTick((t) => t + 1);

        const finalDna: FigurineDNA = {
          ...dna,
          mix: 100,
          lang: currentOrder.lang,
          tier,
        };
        setDna(finalDna);

        const baseMeta = getFolkBaseMeta(finalDna.baseId);
        const blend = mixPigments(finalDna.p1, finalDna.p2, 1);

        if (chosen) {
          recordOrderComplete(
            {
              orderId: currentOrder.id,
              lang: currentOrder.lang,
              guestName: currentOrder.guestName,
              native: chosen.native,
              romanization: chosen.romanization,
              glossVi: chosen.glossVi,
              glossEn: chosen.glossEn,
              stars: evaluation.stars,
              unlockedAt: Date.now(),
            },
            finalDna,
            `${baseMeta.nameVi} · ${blend.nameVi}`,
            `${baseMeta.nameEn} · ${blend.nameEn}`,
          );
        }
      } else {
        setOopsTick((t) => t + 1);
        playSoftWarning();
      }
    },
    [clearCelebrationTtsTimer, currentOrder, dna, handoverEval, recordOrderComplete],
  );

  const handleLoadOrder = useCallback((nextIdx: number) => {
    const safeIdx = ((nextIdx % GUEST_ORDERS.length) + GUEST_ORDERS.length) % GUEST_ORDERS.length;
    const nextOrder = GUEST_ORDERS[safeIdx];
    clearCelebrationTtsTimer();
    stopSpeech();
    pigmentSlotRef.current = 1;
    setOrderIndex(safeIdx);
    setStep(1);
    setSculptTab('shape');
    setHandoverEval(null);
    setOopsTick(0);
    setResetSimTick((t) => t + 1);
    setDna(createStarterDnaForOrder(nextOrder, (Date.now() & 0xffffffff) >>> 0));
  }, [clearCelebrationTtsTimer]);

  const handleSwitchMode = (nextMode: AtelierMode) => {
    playTabSwitch();
    setModeOverride(nextMode);
    setSculptTab('shape');
    setStagePlanted(false);
    if (nextMode === 'free' || nextMode === 'stage-express') {
      setDna((prev) => ({
        ...prev,
        mix: 100,
        seed: (Date.now() & 0xffffffff) >>> 0,
      }));
    } else {
      handleLoadOrder(orderIndex);
    }
  };

  const handleRandomizeFree = () => {
    const pick = <T,>(arr: readonly T[]): T =>
      arr[Math.floor(Math.random() * arr.length)];
    const p1 = pick(PIGMENT_IDS);
    const p2 = pick(PIGMENT_IDS);
    const base = pick(FOLK_BASES);
    const face = pick(FACE_LABELS_FALLBACK);
    const acc = pick(CULTURAL_ACCESSORIES);
    const lang = pick(ULIS_LANGUAGES);
    setDna(
      createDefaultDna({
        baseId: base.id,
        p1,
        p2,
        mix: 100,
        squash: Math.round((Math.random() - 0.5) * 28),
        faceId: face,
        accId: acc.id,
        grooves: [PRESET_CARVE_PATTERNS[Math.floor(Math.random() * PRESET_CARVE_PATTERNS.length)]],
        lang: lang.id,
        seed: Math.floor(Math.random() * 0xffffffff),
      }),
    );
    setCelebrationTick((t) => t + 1);
  };

  const buildPostcardForDna = useCallback(
    (
      targetDna: FigurineDNA,
      opts?: { label?: { vi: string; en: string }; useCurrentOrderQuote?: boolean },
    ): PostcardPayload => {
      const baseMeta = getFolkBaseMeta(targetDna.baseId);
      const accMeta = getAccessoryMeta(targetDna.accId);
      const langMeta = getUlisLangMeta(targetDna.lang);
      const matchedOpt =
        opts?.useCurrentOrderQuote && mode === 'orders' && targetDna.lang === currentOrder.lang
          ? currentOrder.politenessOptions.find((o) => o.tier === currentOrder.targetTier)
          : null;
      const savedLangPhrase = !matchedOpt
        ? unlockedPhrases.find((p) => p.lang === targetDna.lang) ?? null
        : null;

      return {
        dna: targetDna,
        titleVi:
          opts?.label?.vi ??
          `${baseMeta.nameVi}${targetDna.accId !== 'none' ? ` · ${accMeta.nameVi}` : ''}`,
        titleEn:
          opts?.label?.en ??
          `${baseMeta.nameEn}${targetDna.accId !== 'none' ? ` · ${accMeta.nameEn}` : ''}`,
        nativeLine: matchedOpt?.native ?? savedLangPhrase?.native ?? langMeta.greetingNative,
        romanization:
          matchedOpt?.romanization ?? savedLangPhrase?.romanization ?? langMeta.greetingRom,
        glossVi: matchedOpt?.glossVi ?? savedLangPhrase?.glossVi ?? langMeta.greetingVi,
        glossEn: matchedOpt?.glossEn ?? savedLangPhrase?.glossEn ?? langMeta.greetingEn,
        locale,
      };
    },
    [currentOrder, locale, mode, unlockedPhrases],
  );

  const handleOpenPostcard = () => {
    const finalDna: FigurineDNA = { ...dna, mix: 100 };
    const baseMeta = getFolkBaseMeta(finalDna.baseId);
    const blend = mixPigments(finalDna.p1, finalDna.p2, 1);
    if (mode !== 'orders') {
      saveFigurine(
        finalDna,
        `${baseMeta.nameVi} · ${blend.nameVi}`,
        `${baseMeta.nameEn} · ${blend.nameEn}`,
      );
    }
    setPostcardPayload(
      buildPostcardForDna(finalDna, { useCurrentOrderQuote: mode === 'orders' }),
    );
  };

  const handleExportSaved = (item: SavedFigurineItem) => {
    setPassportOpen(false);
    setPostcardPayload(
      buildPostcardForDna(item.dna, {
        label: { vi: item.labelVi, en: item.labelEn },
        useCurrentOrderQuote: false,
      }),
    );
  };

  const handlePlantToStage = useCallback(async () => {
    if (!wallCode || stageSubmitting) return;
    setStageSubmitting(true);
    playPlantFlick();
    const finalDna: FigurineDNA = { ...dna, mix: 100 };
    await submitFigurineToWall(wallCode, finalDna);
    const baseMeta = getFolkBaseMeta(finalDna.baseId);
    const blend = mixPigments(finalDna.p1, finalDna.p2, 1);
    saveFigurine(
      finalDna,
      `${baseMeta.nameVi} · ${blend.nameVi}`,
      `${baseMeta.nameEn} · ${blend.nameEn}`,
    );
    setCelebrationTick((t) => t + 1);
    setStagePlanted(true);
    setStageSubmitting(false);
  }, [dna, saveFigurine, stageSubmitting, wallCode]);

  const handleResetStageExpress = () => {
    setStagePlanted(false);
    setResetSimTick((t) => t + 1);
    setDna((prev) => ({
      ...prev,
      grooves: [],
      seed: Math.floor(Math.random() * 0xffffffff),
    }));
  };

  const benchMode: BenchMode =
    mode === 'orders'
      ? step === 1
        ? 'raw-dough'
        : step === 2
          ? 'knead'
          : step === 3
            ? 'sculpt'
            : 'present'
      : 'sculpt';

  // Active botanical ingredients, folk silhouette & cultural accessory for Desktop Folk Heritage Lore Card
  const lorePigment1 = getPigmentMeta(
    mode === 'orders' && step === 1 ? currentOrder.targetP1 : dna.p1,
  );
  const lorePigment2 = getPigmentMeta(
    mode === 'orders' && step === 1 ? currentOrder.targetP2 : dna.p2,
  );
  const loreBlend = mixPigments(lorePigment1.id, lorePigment2.id, 1);
  const loreBase = getFolkBaseMeta(
    mode === 'orders' && step <= 2 ? currentOrder.targetBaseId : dna.baseId,
  );
  const loreAcc = getAccessoryMeta(
    mode === 'orders' && step <= 2 ? currentOrder.targetAccId : dna.accId,
  );

  const handleApplySignatureBlend = (p1: PigmentId, p2: PigmentId) => {
    playTileTap();
    setDna((prev) => ({ ...prev, p1, p2, mix: 100 }));
  };

  const guestPortraitMood: GuestPortraitMood = handoverEval?.registerMatched
    ? 'celebrating'
    : handoverEval && !handoverEval.registerMatched
      ? 'oops'
      : 'listening';

  return (
    <div className="atelier-viewport flex flex-col">
      {/* Pinned Floating Top HUD — airy & readable on 360px+ phones and desktop */}
      <header
        data-tour="top-tools"
        className="sticky top-0 z-30 flex h-13 shrink-0 items-center justify-between gap-1.5 border-b border-[#E2DFD5] bg-white/95 px-2.5 backdrop-blur-xs sm:h-12 sm:gap-2 sm:px-4"
      >
        <div className="flex shrink-0 items-center gap-1.5 sm:min-w-0 sm:gap-2">
          <ToHeStickIcon size={24} className="shrink-0" />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate font-serif text-sm font-bold text-[#0F172A] sm:text-base">
              <span className="sm:hidden">Tò He</span>
              <span className="hidden sm:inline">Tò He Atelier</span>
            </h1>
            <p className="hidden text-[10px] font-semibold text-[#64748B] md:block">
              {copy.brandSub}
            </p>
          </div>
        </div>

        {/* Center Mode Pill */}
        <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-[#E2DFD5] bg-[#F7F5EE] p-0.5 sm:gap-1">
          {wallCode ? (
            <button
              type="button"
              onClick={() => handleSwitchMode('stage-express')}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2 text-[10px] font-bold sm:px-2.5 sm:text-[11px]',
                mode === 'stage-express'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]',
              )}
            >
              <Radio className="size-3 shrink-0 animate-live-beacon" aria-hidden="true" />
              <span className="font-mono">{wallCode}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => handleSwitchMode('orders')}
            aria-label={copy.modeOrders}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors',
              mode === 'orders'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A]',
            )}
          >
            <Store className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{locale === 'vi' ? 'Tiệm' : 'Shop'}</span>
            <span className="hidden sm:inline">{copy.modeOrders}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchMode('free')}
            aria-label={copy.modeFree}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors',
              mode === 'free'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-[#475569] hover:text-[#0F172A]',
            )}
          >
            <Palette className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{locale === 'vi' ? 'Tự do' : 'Free'}</span>
            <span className="hidden sm:inline">{copy.modeFree}</span>
          </button>
        </div>

        {/* Right Utility Controls: VI|EN, Passport (sm+), Music, Sound, Help (sm+), Menu */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Pinned 1-tap VI <-> EN Language Toggle */}
          <button
            type="button"
            onClick={() => {
              playTabSwitch();
              toggleLocale();
            }}
            aria-label={locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
            className="hidden h-9 cursor-pointer items-center gap-1 rounded-full border border-[#1D4ED8]/35 bg-[#EFF6FF] px-2 font-mono text-[11px] font-bold text-[#1D4ED8] hover:bg-[#DBEAFE] sm:inline-flex md:px-2.5"
          >
            <Globe className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">{locale === 'vi' ? 'VI | EN' : 'EN | VI'}</span>
            <span className="md:hidden">{locale === 'vi' ? 'VI' : 'EN'}</span>
          </button>

          {/* Passport button (sm+; accessible inside Menu on <sm phones to avoid header crowding) */}
          <button
            type="button"
            onClick={() => {
              playButtonPress();
              setPassportOpen(true);
            }}
            aria-label={`${copy.passportBtn} (${completedOrderIds.length}/12)`}
            className="hidden h-9 cursor-pointer items-center justify-center gap-1 rounded-full border border-[#E2DFD5] bg-white px-2.5 text-xs font-bold text-[#0F172A] hover:border-[#E11D48] hover:text-[#E11D48] sm:inline-flex"
          >
            <BookOpen className="size-3.5 shrink-0 text-[#E11D48]" aria-hidden="true" />
            <span className="font-mono text-[11px] tabular-nums">
              {completedOrderIds.length}/12
            </span>
          </button>

          {/* Folk Đàn Tranh Music Toggle — 1-tap accessible on all screen sizes */}
          <button
            type="button"
            onClick={handleToggleMusic}
            title={musicLive ? copy.musicOn : copy.musicOff}
            aria-label={musicLive ? copy.musicOn : copy.musicOff}
            aria-pressed={musicLive}
            className={cn(
              'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors',
              musicLive
                ? 'border-[#059669] bg-[#ECFDF5] text-[#059669] ring-2 ring-[#059669]/20'
                : 'border-[#E2DFD5] bg-white text-[#475569] hover:border-[#059669] hover:text-[#059669]',
            )}
          >
            <Music className="size-4" aria-hidden="true" />
          </button>

          <SoundControl compactOnMobile locale={locale} />

          {/* Spotlight Walkthrough Replay Button (sm+; inside Menu on <sm phones) */}
          <button
            type="button"
            onClick={handleReplaySpotlight}
            title={copy.helpTourBtn}
            aria-label={copy.helpTourBtn}
            className="hidden size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E2DFD5] bg-white text-[#475569] transition-colors hover:border-[#E11D48] hover:text-[#E11D48] sm:inline-flex"
          >
            <HelpCircle className="size-4" aria-hidden="true" />
          </button>

          {/* Compact Corner Menu (Mobile Passport + Language + Stage & Study routes) */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                playTileTap();
                setMenuOpen((v) => !v);
              }}
              aria-label={copy.menuLabel}
              aria-expanded={menuOpen}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E2DFD5] bg-white text-[#0F172A] hover:border-[#1D4ED8]"
            >
              {menuOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Menu className="size-4" aria-hidden="true" />
              )}
            </button>

            {menuOpen && (
              <div className="bento-card absolute right-0 top-11 z-40 w-64 space-y-1 p-2 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    playTabSwitch();
                    toggleLocale();
                    setMenuOpen(false);
                  }}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl bg-[#EFF6FF] px-3 text-left text-xs font-bold text-[#1D4ED8] hover:bg-[#DBEAFE] sm:hidden"
                >
                  <span className="inline-flex items-center gap-2">
                    <Globe className="size-4 shrink-0" aria-hidden="true" />
                    <span>{locale === 'vi' ? 'Ngôn ngữ giao diện' : 'Interface Language'}</span>
                  </span>
                  <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    {locale === 'vi' ? 'VI → EN' : 'EN → VI'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playButtonPress();
                    setMenuOpen(false);
                    setPassportOpen(true);
                  }}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-bold text-[#0F172A] hover:bg-[#FFF1F2] hover:text-[#E11D48] sm:hidden"
                >
                  <span className="inline-flex items-center gap-2">
                    <BookOpen className="size-4 shrink-0 text-[#E11D48]" aria-hidden="true" />
                    <span>{copy.passportBtn}</span>
                  </span>
                  <span className="rounded-full bg-[#FFF1F2] px-2 py-0.5 font-mono text-[10px] text-[#E11D48]">
                    {completedOrderIds.length}/12
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleReplaySpotlight}
                  className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-xl px-3 text-left text-xs font-bold text-[#334155] hover:bg-[#FFFBEB] hover:text-[#9A3412]"
                >
                  <HelpCircle className="size-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                  <span>{copy.helpTourBtn}</span>
                </button>
                <Link
                  href={ROUTES.STAGE}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-10 items-center gap-2 rounded-xl bg-[#FFF1F2] px-3 text-xs font-bold text-[#E11D48] hover:bg-[#FFE4E6]"
                >
                  <Presentation className="size-4 shrink-0" aria-hidden="true" />
                  <span>{copy.navStageWall}</span>
                </Link>
                <Link
                  href={ROUTES.STUDY}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold text-[#334155] hover:bg-[#F7F5EE] hover:text-[#1D4ED8]"
                >
                  <BookOpen className="size-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                  <span>{copy.navStudyLab}</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Responsive Atelier Workspace (generous vertical flow on mobile; locked 2-col studio on lg:) */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-7xl flex-1 scroll-mt-16 flex-col gap-2.5 p-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1D4ED8] sm:p-3 lg:min-h-0 lg:grid lg:grid-cols-12 lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-3.5 lg:p-3.5"
      >
        {/* Stepper / Free Mode Top Ribbon (Left Top on lg:, Top on mobile) */}
        <div className="atelier-stepper order-1 shrink-0 space-y-1.5 lg:order-none lg:col-start-1 lg:col-span-7 lg:row-start-1 lg:space-y-0">
          {mode === 'orders' ? (
            <>
              <nav
                aria-label="Atelier Steps"
                className="grid shrink-0 grid-cols-4 gap-1 sm:gap-1.5"
              >
                {([1, 2, 3, 4] as const).map((s) => {
                  const active = step === s;
                  const done = step > s || (s === 4 && handoverEval?.registerMatched);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        playTileTap();
                        handleAdvanceStep(s);
                      }}
                      className={cn(
                        'flex min-h-10 cursor-pointer items-center justify-center gap-1 rounded-xl border px-1.5 text-[11px] font-bold transition-colors sm:text-xs',
                        active
                          ? 'border-[#E11D48] bg-[#FFF1F2] text-[#E11D48] shadow-2xs'
                          : done
                            ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                            : 'border-[#E2DFD5] bg-white text-[#64748B] hover:text-[#0F172A]',
                      )}
                    >
                      {done && !active && (
                        <Check className="size-3 shrink-0 text-[#059669]" aria-hidden="true" />
                      )}
                      <span className="truncate">{copy.steps[s - 1]}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Mobile-only compact 12-guest queue switcher so phone users can browse all 6 languages */}
              <div className="atelier-landscape-hide flex items-center justify-between gap-2 rounded-xl border border-[#E2DFD5] bg-white px-2 py-1 lg:hidden">
                <button
                  type="button"
                  onClick={() => {
                    playTileTap();
                    handleLoadOrder(orderIndex - 1);
                  }}
                  aria-label={locale === 'vi' ? 'Khách trước' : 'Previous guest'}
                  className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E2DFD5] bg-[#FAF8F2] text-[#334155] active:bg-[#EFECE3]"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <div className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <span className="rounded-md bg-[#FFF1F2] px-1.5 py-0.5 font-mono text-[10px] text-[#E11D48]">
                    {orderIndex + 1}/{GUEST_ORDERS.length}
                  </span>
                  <span className="truncate">
                    {currentOrder.guestName} ({currentOrder.lang.toUpperCase()})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playTileTap();
                    handleLoadOrder(orderIndex + 1);
                  }}
                  aria-label={locale === 'vi' ? 'Khách tiếp theo' : 'Next guest'}
                  className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E2DFD5] bg-[#FAF8F2] text-[#334155] active:bg-[#EFECE3]"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <div className="bento-card flex shrink-0 items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="size-4 shrink-0 text-[#E11D48]" aria-hidden="true" />
                  <h2 className="truncate font-serif text-sm font-bold text-[#0F172A] sm:text-base">
                    {mode === 'stage-express'
                      ? `${copy.stageExpressBadge} · #${wallCode}`
                      : copy.freeModeHeader}
                  </h2>
                </div>
                <p className="truncate text-[11px] text-[#475569]">
                  {mode === 'stage-express' ? copy.stageExpressSub : copy.freeModeSub}
                </p>
              </div>
              {mode === 'free' && (
                <Link
                  href={ROUTES.STAGE}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-[#E11D48]/30 bg-[#FFF1F2] px-2.5 text-[11px] font-bold text-[#E11D48] hover:bg-[#FFE4E6]"
                >
                  <Presentation className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">/stage</span>
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Tall Hero 2.5D Folk Clay Craft Workbench Canvas (Generous height on mobile, hero left on lg:) */}
        <div
          data-tour="clay-bench"
          className={cn(
            'atelier-canvas order-3 flex shrink-0 lg:order-none lg:col-start-1 lg:col-span-7 lg:row-start-2 lg:h-auto lg:min-h-0 lg:max-h-none lg:flex-1',
            mode === 'orders' && step === 4
              ? 'h-[26dvh] min-h-[185px] max-h-[240px]'
              : 'h-[38dvh] min-h-[250px] max-h-[360px]',
          )}
        >
          <ClayBenchCanvas
            mode={benchMode}
            dna={dna}
            locale={locale}
            combActive={combActive}
            allowFlickToPlant={mode === 'stage-express' && !stagePlanted}
            showGhostHand={mode === 'orders' && step === 2}
            celebrationTick={celebrationTick}
            resetSimTick={resetSimTick}
            onMixChange={handleMixChange}
            onAddGroove={handleAddGroove}
            onFlickPlant={handlePlantToStage}
          />
        </div>

        {/* Right Balanced Stack on Desktop (`GuestOrderHeader` -> `CraftControlsTray` -> Stall Queue + Botanical Lore) */}
        <div className="atelier-right-col contents lg:col-start-8 lg:col-span-5 lg:row-start-1 lg:row-span-2 lg:flex lg:min-h-0 lg:flex-col lg:gap-2.5 lg:overflow-y-auto">
          {mode === 'orders' && (
            <div data-tour="guest-ticket" className="order-2 shrink-0 lg:order-none">
              <GuestOrderHeader
                order={currentOrder}
                dna={dna}
                locale={locale}
                celebrating={Boolean(handoverEval?.registerMatched)}
                mood={guestPortraitMood}
                oopsTick={oopsTick}
                compact={step === 2 || step === 3}
              />
            </div>
          )}

          <div data-tour="craft-tray" className="order-4 shrink-0 lg:order-none">
            <CraftControlsTray
              mode={mode}
              step={step}
              locale={locale}
              dna={dna}
              order={currentOrder}
              sculptTab={sculptTab}
              handoverEval={handoverEval}
              oopsTick={oopsTick}
              stagePlanted={stagePlanted}
              stageSubmitting={stageSubmitting}
              onSelectPigment={handleSelectPigment}
              onSelectBase={(baseId: FolkBaseId) =>
                setDna((prev) => ({ ...prev, baseId }))
              }
              onSelectFace={(faceId: FaceId) =>
                setDna((prev) => ({ ...prev, faceId }))
              }
              onSelectAccessory={(accId: AccessoryId) =>
                setDna((prev) => ({ ...prev, accId }))
              }
              onSelectLang={(lang: AtelierLangId) =>
                setDna((prev) => ({ ...prev, lang }))
              }
              onChangeSquash={(squash) =>
                setDna((prev) => ({ ...prev, squash }))
              }
              onChangeSculptTab={setSculptTab}
              onAutoCarve={handleAutoCarve}
              onUndoGroove={handleUndoGroove}
              onAdvanceStep={handleAdvanceStep}
              onPickHandoverTier={handlePickHandoverTier}
              onNextGuest={() => handleLoadOrder(orderIndex + 1)}
              onOpenPostcard={handleOpenPostcard}
              onRandomizeFree={handleRandomizeFree}
              onPlantToStage={handlePlantToStage}
              onResetStageExpress={handleResetStageExpress}
            />
          </div>

          {/* Desktop Bottom Anchor: Clean 2-Row Stall Queue (`1/12`) + Rich Bilingual Folk Heritage Craft Notebook */}
          <aside className="atelier-landscape-hide hidden min-h-0 flex-1 flex-col gap-2 lg:flex">
            {mode === 'orders' && (
              <div className="bento-card flex shrink-0 flex-col gap-1.5 px-3 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="shrink-0 font-mono text-[11px] font-bold text-[#0F172A]">
                    {locale === 'vi' ? 'Khách ghé tiệm' : 'Stall Queue'} ({orderIndex + 1}/
                    {GUEST_ORDERS.length})
                  </span>
                  <span className="min-w-0 truncate text-[10px] font-medium text-[#64748B]">
                    {currentOrder.guestName} ·{' '}
                    {locale === 'vi' ? currentOrder.guestRoleVi : currentOrder.guestRoleEn}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  {GUEST_ORDERS.map((ord, idx) => {
                    const done = completedOrderIds.includes(ord.id);
                    const active = idx === orderIndex;
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        title={`${ord.guestName} (${ord.lang.toUpperCase()})`}
                        onClick={() => {
                          playTileTap();
                          handleLoadOrder(idx);
                        }}
                        className={cn(
                          'flex h-6 w-full cursor-pointer items-center justify-center rounded-full font-mono text-[9px] font-bold transition-transform hover:scale-105',
                          active
                            ? 'bg-[#E11D48] text-white ring-2 ring-[#E11D48]/30'
                            : done
                              ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                              : 'border border-[#E2DFD5] bg-[#F7F5EE] text-[#475569]',
                        )}
                      >
                        {ord.lang.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Warm Bilingual Folk Cultural Lore & Botanical Pigment Guide Card (zero hollow voids) */}
            <section
              aria-label={locale === 'vi' ? 'Cẩm nang nghề nặn Tò He' : 'Folk Tò He Craft Guide'}
              className="flex min-h-0 flex-1 flex-col gap-2 rounded-2xl border border-[#DFD8C8] bg-[#FAF7F0] p-3 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="inline-block size-2 shrink-0 rounded-full bg-[#E11D48]" aria-hidden="true" />
                  <h3 className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-[#9F1239]">
                    {locale === 'vi'
                      ? 'Sổ Tay Nghề Nặn Tò He Dân Gian'
                      : 'Vietnamese Folk Tò He Craft Notebook'}
                  </h3>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DFD8C8] bg-white px-2 py-0.5 text-[10px] font-bold text-[#334155]">
                  <span
                    className="size-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: loreBlend.hex }}
                  />
                  <span>{locale === 'vi' ? loreBlend.nameVi : loreBlend.nameEn}</span>
                </span>
              </div>

              {/* Botanical Natural Pigment Pair Breakdown (never duplicates when p1 === p2) */}
              <div className="grid grid-cols-2 gap-2">
                {(lorePigment1.id !== lorePigment2.id
                  ? [lorePigment1, lorePigment2]
                  : [lorePigment1, getPigmentMeta(lorePigment1.id === 'rice' ? 'gac' : 'rice')]
                ).map((pig, idx) => {
                  const isBaseNote = lorePigment1.id === lorePigment2.id && idx === 1;
                  return (
                    <div
                      key={`${pig.id}-${idx}`}
                      className="flex flex-col justify-between rounded-xl border border-[#E7E1D3] bg-white/92 px-2.5 py-2"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="size-4 shrink-0 rounded-full border border-black/15 shadow-inner"
                            style={{
                              background: `radial-gradient(circle at 32% 30%, ${pig.highlightHex}, ${pig.hex} 62%, ${pig.shadowHex})`,
                            }}
                          />
                          <span className="truncate text-xs font-bold text-[#0F172A]">
                            {isBaseNote
                              ? locale === 'vi'
                                ? 'Cốt Bột Nếp Sạch'
                                : 'Steamed Rice Base'
                              : locale === 'vi'
                                ? pig.nameVi
                                : pig.nameEn}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                          {locale === 'vi' ? pig.sourceVi : pig.sourceEn}
                        </p>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#475569]">
                        {locale === 'vi' ? pig.loreVi : pig.loreEn}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Folk Silhouette Symbolism + Cultural Exchange Accessory Duo */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[#E7E1D3] bg-white/88 px-2.5 py-2">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="truncate font-serif text-xs font-bold text-[#0F172A]">
                      {locale === 'vi' ? loreBase.nameVi : loreBase.nameEn}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] font-semibold text-[#9A6327]">
                      {locale === 'vi' ? '300+ năm' : '300+ yrs'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#475569]">
                    {locale === 'vi' ? loreBase.meaningVi : loreBase.meaningEn}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E7E1D3] bg-white/88 px-2.5 py-2">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="truncate font-serif text-xs font-bold text-[#0F172A]">
                      {loreAcc.id === 'none'
                        ? locale === 'vi'
                          ? 'Còi Đất Son “Tò Te”'
                          : 'Crimson “Tò Te” Whistle'
                        : locale === 'vi'
                          ? loreAcc.nameVi
                          : loreAcc.nameEn}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] font-semibold text-[#1D4ED8]">
                      {locale === 'vi' ? loreAcc.cultureVi : loreAcc.cultureEn}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#475569]">
                    {loreAcc.id === 'none'
                      ? locale === 'vi'
                        ? 'Còi tre gắn bột gấc đỏ thổi kêu “tò te” — nguồn gốc tên gọi Tò He dân gian Việt Nam.'
                        : 'Signature red clay reed below each skewer whose “tò te” note named Tò He.'
                      : locale === 'vi'
                        ? `Giao lưu văn hóa ${loreAcc.cultureVi} × nghề nặn Tò He trên từng que bột nếp.`
                        : `Cross-cultural ${loreAcc.cultureEn} × Vietnamese folk Tò He keepsake on a bamboo skewer.`}
                  </p>
                </div>
              </div>

              {/* Signature Botanical Natural Dye Chart (1-tap recipe presets in Free/Stage modes; visual chart in Orders) */}
              <div className="rounded-xl border border-[#E7E1D3] bg-white/85 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#64748B]">
                    {mode === 'orders'
                      ? locale === 'vi'
                        ? 'Bảng Công Thức 5 Sắc Màu Thảo Mộc'
                        : '5 Traditional Botanical Blend Formulas'
                      : locale === 'vi'
                        ? 'Chạm chọn nhanh 5 sắc bột thảo mộc'
                        : '1-Tap Botanical Rice-Dough Recipes'}
                  </span>
                  <span className="text-[9px] font-semibold text-[#9A6327]">
                    {locale === 'vi' ? '100% ăn được' : '100% edible'}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-5 gap-1">
                  {SIGNATURE_FOLK_BLENDS.map(({ p1: p1Id, p2: p2Id, shortVi, shortEn }) => {
                    const b = mixPigments(p1Id, p2Id, 1);
                    const isActive = loreBlend.recipeKey === b.recipeKey;
                    const interactive = mode !== 'orders';
                    return interactive ? (
                      <button
                        key={b.recipeKey}
                        type="button"
                        onClick={() => handleApplySignatureBlend(p1Id, p2Id)}
                        title={`${locale === 'vi' ? b.nameVi : b.nameEn}`}
                        className={cn(
                          'flex cursor-pointer flex-col items-center gap-0.5 rounded-lg border px-1 py-1 text-center transition-colors',
                          isActive
                            ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                            : 'border-[#EAE4D6] bg-[#FAF8F2] hover:border-[#1D4ED8]/50',
                        )}
                      >
                        <span
                          className="size-4 rounded-full border border-black/15 shadow-inner"
                          style={{ backgroundColor: b.hex }}
                        />
                        <span className="w-full truncate text-[9px] font-bold text-[#334155]">
                          {locale === 'vi' ? shortVi : shortEn}
                        </span>
                      </button>
                    ) : (
                      <div
                        key={b.recipeKey}
                        className={cn(
                          'flex flex-col items-center gap-0.5 rounded-lg border px-1 py-1 text-center',
                          isActive
                            ? 'border-[#059669]/50 bg-[#ECFDF5]'
                            : 'border-[#EFECE3] bg-[#FAF8F2]',
                        )}
                      >
                        <span
                          className="size-4 rounded-full border border-black/15 shadow-inner"
                          style={{ backgroundColor: b.hex }}
                        />
                        <span className="w-full truncate text-[9px] font-bold text-[#334155]">
                          {locale === 'vi' ? shortVi : shortEn}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </aside>
        </div>
      </main>

      {/* Modals & Drawers */}
      <PostcardModal
        open={postcardPayload !== null}
        payload={postcardPayload}
        wallCode={wallCode}
        onPlantToWall={wallCode ? handlePlantToStage : undefined}
        onClose={() => setPostcardPayload(null)}
      />

      <PassportDrawer
        open={passportOpen}
        locale={locale}
        onClose={() => setPassportOpen(false)}
        onExportSaved={handleExportSaved}
      />

      <SpotlightTutorial
        open={spotlightOpen}
        locale={locale}
        onComplete={handleCloseSpotlight}
        onSkip={handleCloseSpotlight}
      />
    </div>
  );
}
