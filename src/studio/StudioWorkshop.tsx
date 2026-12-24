'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  Coins,
  Flame,
  FlaskConical,
  Hand,
  Palette,
  Play,
  RotateCcw,
  Shapes,
  Share2,
  ShoppingBag,
  Sparkles,
  Sun,
  Target,
  Timer,
  Trash2,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { GameBenchCanvas } from '@/game/components/GameBenchCanvas';
import type { BenchRendererState } from '@/game/engine/benchRenderer';
import {
  CLAY_PART_CHANNELS,
  type ClayPartChannel,
  type ClayPartColors,
} from '@/game/engine/tohe3d/clayMaterials';
import {
  BRUSH_MAX_RADIUS,
  BRUSH_MAX_STRENGTH,
  BRUSH_MIN_RADIUS,
  BRUSH_MIN_STRENGTH,
  CLAY_BRUSH_TOOLS,
  MAX_SCULPT_OPS,
  type ClayBrushTool,
  type ClaySculptOp,
} from '@/game/engine/tohe3d/clayBrushEngine';
import { createDefaultDna, MAX_GROOVES, type FigurineDNA, type PolitenessTier } from '@/atelier/engine/figurineDna';
import { FOLK_PIGMENTS, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import {
  createInitialKneadMetrics, createSculptChallenge, evaluateKneadQuality, FESTIVAL_ORDERS,
  KNEAD_READY_THRESHOLD, recordSculptStroke, SCULPT_TAP_ASSIST_ACCURACY,
  type CraftPhase, type FestivalOrderSpec, type FestivalTimeOfDay,
} from '@/game/engine/craftLoopEngine';
import {
  advanceCraftSession, applyCraftRendererState, countdownMs, createChallengeSession, createFreeSession,
  editCraftGrooves, prepareCraftChallenge, retryCraftPhase, type CraftSession,
} from '@/game/engine/craftSession';
import {
  playGameSfx,
  playNativeVoice,
  startTactileDrag,
  stopTactileDrag,
  unlockAndStartBgm,
  updateTactileDrag,
} from '@/game/audio/soundEngine';
import { STUDIO_COPY, type StudioLang } from './copy';
import { getStudioUi } from './studioI18n';
import { StudioWardrobe, type WardrobeTab } from './StudioWardrobe';
import { getSculptBrushCopy } from './sculptBrushCopy';
import {
  getCodexUi,
  getStudioFestivalMeta,
  type StudioFestivalId,
} from './culturalCodex';
import { OrderTargetPreview } from './OrderTargetPreview';
import { StudioAudioToggle } from './StudioAudioToggle';
import { StudioCodexModal } from './StudioCodexModal';
import { StudioLangToggle } from './StudioLangToggle';
import { StudioShopModal } from './StudioShopModal';
import {
  CHALLENGE_MODES,
  calculateChallengeModeBonus,
  getChallengeModeMeta,
  getChallengeModeUi,
  type ChallengeModeBonusResult,
  type ChallengeModeId,
} from './challengeModes';
import {
  applyBonusCoins,
  getDailyMysteryOrderIndex,
  getTodayIsoDate,
  isDailyMysteryAvailable,
  KEEPSAKE_REWARD_COINS,
  loadStudioEconomy,
  purchaseShopItem,
  recordKeepsakeReward,
  recordOrderCompletion,
  saveStudioEconomy,
  STUDIO_FINISHES,
  type OrderRewardBreakdown,
  type ShopItemKind,
  type StudioEconomyState,
  type StudioFinishId,
} from './studioEconomy';
import {
  buildStudioShareUrl,
  deleteStudioKeepsake,
  loadStudioKeepsakes,
  saveStudioKeepsakeWithStatus,
  snapshotFromKeepsake,
  type KeepsakeStorageError,
  type StudioKeepsake,
  type StudioKeepsakeSnapshot,
} from './studioKeepsakes';
import {
  getLocalizedAccessory,
  getLocalizedFigurine,
  getStudioAccessoryMeta,
  getStudioFigurineMeta,
  isWorldAccessoryId,
  isWorldBaseId,
  type StudioAccessoryId,
  type StudioBaseId,
} from './worldCatalog';

type StudioDockTab = 'wardrobe' | 'sculpt' | 'paint' | 'light' | 'save';

const STUDIO_SOUNDS = {
  playGameSfx,
  unlockAndStartBgm,
  startTactileDrag,
  updateTactileDrag,
  stopTactileDrag,
};

type Props = {
  mode: CraftSession['mode'];
  onBack: () => void;
  lang: StudioLang;
  onLangChange: (lang: StudioLang) => void;
  festival?: StudioFestivalId;
  onFestivalChange?: (id: StudioFestivalId) => void;
  initialSnapshot?: StudioKeepsakeSnapshot | null;
  readOnlyViewer?: boolean;
  startInShop?: boolean;
  onRemixSnapshot?: (snapshot: StudioKeepsakeSnapshot) => void;
};

function getOrderAtCursor(cursor: number): FestivalOrderSpec {
  return FESTIVAL_ORDERS[cursor % FESTIVAL_ORDERS.length];
}

function createOrderSession(
  orderSpec: FestivalOrderSpec,
  modeId: ChallengeModeId = 'classic',
): CraftSession {
  const durationMs = getChallengeModeMeta(modeId).durationMs;
  return createChallengeSession(
    orderSpec,
    createDefaultDna({ p1: 'rice', p2: 'rice' }),
    durationMs,
  );
}

export default function StudioWorkshop({
  mode,
  onBack,
  lang,
  onLangChange,
  festival = 'default',
  onFestivalChange,
  initialSnapshot = null,
  readOnlyViewer = false,
  startInShop = false,
  onRemixSnapshot,
}: Props) {
  const copy = STUDIO_COPY[lang];
  const ui = getStudioUi(lang).workshop;
  const wardrobeUi = getStudioUi(lang).wardrobe;
  const brushCopy = getSculptBrushCopy(lang);
  const codexUi = getCodexUi(lang);
  const challengeUi = getChallengeModeUi(lang);
  const rewardedKeepsakesRef = useRef<Set<string>>(new Set());
  const flashTimerRef = useRef<number | null>(null);
  const whistleTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    if (whistleTimerRef.current !== null) window.clearTimeout(whistleTimerRef.current);
  }, []);
  const [economy, setEconomy] = useState<StudioEconomyState>(() => loadStudioEconomy());
  const [challengeMode, setChallengeMode] = useState<ChallengeModeId>('classic');
  const [isDailyMystery, setIsDailyMystery] = useState(false);
  const [activeOrder, setActiveOrder] = useState<FestivalOrderSpec>(() =>
    getOrderAtCursor(loadStudioEconomy().orderCursor),
  );
  const [lastReward, setLastReward] = useState<OrderRewardBreakdown | null>(null);
  const [lastModeBonus, setLastModeBonus] = useState<ChallengeModeBonusResult | null>(null);
  const [shopOpen, setShopOpen] = useState(startInShop);
  const [codexOpen, setCodexOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopItemKind>('base');
  const [activeFinish, setActiveFinish] = useState<StudioFinishId | null>(
    () => initialSnapshot?.activeFinish ?? null,
  );
  const [session, setSession] = useState<CraftSession>(() => {
    if (initialSnapshot) {
      return createFreeSession(initialSnapshot.dna);
    }
    return mode === 'orders'
      ? createOrderSession(getOrderAtCursor(loadStudioEconomy().orderCursor), 'classic')
      : createFreeSession(createDefaultDna({ mix: 100 }));
  });
  const [phase, setPhase] = useState<CraftPhase>(
    initialSnapshot || mode === 'free' ? 'style' : 'dye',
  );
  const [metrics, setMetrics] = useState(createInitialKneadMetrics);
  const [sculpt, setSculpt] = useState(() => createSculptChallenge(session.dna.baseId));
  const [carving, setCarving] = useState(false);
  const [brushMode, setBrushMode] = useState(false);
  const [brushTool, setBrushTool] = useState<ClayBrushTool>('push');
  const [brushRadius, setBrushRadius] = useState(0.28);
  const [brushStrength, setBrushStrength] = useState(0.08);
  const [brushSymmetry, setBrushSymmetry] = useState(true);
  const [sculptHistory, setSculptHistory] = useState<ClaySculptOp[][]>(() =>
    initialSnapshot?.sculptOps?.length ? [initialSnapshot.sculptOps.slice(0, MAX_SCULPT_OPS)] : [],
  );
  const [paintMode, setPaintMode] = useState(false);
  const [activePaintPigment, setActivePaintPigment] = useState<PigmentId>('gac');
  const [solidPrimary, setSolidPrimary] = useState(initialSnapshot?.solidPrimary ?? false);
  const [glaze, setGlaze] = useState(() => initialSnapshot?.glaze ?? false);
  const [swirlAngle, setSwirlAngle] = useState(initialSnapshot?.swirlAngle ?? 0);
  const [light, setLight] = useState<FestivalTimeOfDay>(() =>
    initialSnapshot
      ? initialSnapshot.light
      : mode === 'orders'
        ? getOrderAtCursor(loadStudioEconomy().orderCursor).timeOfDay
        : 'morning',
  );
  const [partColors, setPartColors] = useState<ClayPartColors>(
    () => initialSnapshot?.partColors ?? {},
  );
  const [activePartChannel, setActivePartChannel] = useState<ClayPartChannel>('primary');
  const [studioBaseId, setStudioBaseId] = useState<StudioBaseId>(
    () => initialSnapshot?.studioBaseId ?? session.dna.baseId,
  );
  const [studioAccId, setStudioAccId] = useState<StudioAccessoryId>(
    () => initialSnapshot?.studioAccId ?? session.dna.accId,
  );
  const [keepsakes, setKeepsakes] = useState<StudioKeepsake[]>(() => loadStudioKeepsakes());
  const [keepsakeFlash, setKeepsakeFlash] = useState(false);
  const [keepsakeNotice, setKeepsakeNotice] = useState<string | null>(null);
  const [keepsakeStorageError, setKeepsakeStorageError] = useState<KeepsakeStorageError | null>(null);
  const [activeDock, setActiveDock] = useState<StudioDockTab | null>(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 760) return null;
    return mode === 'orders' ? 'paint' : 'wardrobe';
  });
  const [wardrobeTab, setWardrobeTab] = useState<WardrobeTab>('shapes');
  const [resetTick, setResetTick] = useState(0);
  const [retryGreeting, setRetryGreeting] = useState(false);
  const [rendererState, setRendererState] = useState<BenchRendererState>('initializing');
  const [rendererRetryTick, setRendererRetryTick] = useState(0);
  const snapshotFnRef = useRef<(() => string | null) | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const running = session.mode === 'orders' && session.status === 'running';
  const rendererReady = rendererState === 'active';
  const rendererFailed = rendererState === 'unavailable' || rendererState === 'context-lost';
  const clockRunning = running && rendererReady;
  const { dna } = session;
  const activeBaseId: StudioBaseId = session.mode === 'free' ? studioBaseId : dna.baseId;

  const showNotice = useCallback((message: string, durationMs = 2600) => {
    setKeepsakeNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setKeepsakeNotice(null);
      noticeTimerRef.current = null;
    }, durationMs);
  }, []);

  const sessionStatus = session.mode === 'orders' ? session.status : 'free';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [sessionStatus]);

  useEffect(() => () => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
  }, []);

  const persistEconomy = useCallback((next: StudioEconomyState) => {
    setEconomy(saveStudioEconomy(next));
  }, []);

  const handleRegisterSnapshot = useCallback((capture: (() => string | null) | null) => {
    snapshotFnRef.current = capture;
  }, []);

  // A lost or unavailable 3D context pauses the Challenge clock (never silently
  // expires or keeps counting) and resumes it once Three.js is live again.
  const handleRendererState = useCallback((next: BenchRendererState) => {
    setRendererState(next);
    const nowMs = performance.now();
    if (document.hidden || !document.hasFocus()) {
      setSession((s) => advanceCraftSession(s, { type: 'pause', nowMs }));
      return;
    }
    setSession((s) => applyCraftRendererState(s, next, nowMs));
  }, [setSession]);

  const orderStatus = session.mode === 'orders' ? session.status : null;
  useEffect(() => {
    if (mode !== 'orders' || !orderStatus) return;
    queueMicrotask(() => {
      const modalOpen = shopOpen || codexOpen;
      if (modalOpen && orderStatus === 'running') {
        setSession((s) => advanceCraftSession(s, { type: 'pause', nowMs: performance.now() }));
      } else if (!modalOpen && orderStatus === 'paused' && rendererReady && !document.hidden && document.hasFocus()) {
        setSession((s) => advanceCraftSession(s, { type: 'resume', nowMs: performance.now() }));
      }
      if (orderStatus === 'expired' || orderStatus === 'delivered') {
        if (codexOpen) setCodexOpen(false);
        if (shopOpen) setShopOpen(false);
      }
    });
  }, [codexOpen, mode, orderStatus, rendererReady, shopOpen]);

  useEffect(() => {
    if (mode !== 'orders') return;
    const onVisibility = () => {
      const nowMs = performance.now();
      const type = document.hidden || !document.hasFocus() ? 'pause' : 'resume';
      if (type === 'resume' && (!rendererReady || shopOpen || codexOpen)) return;
      setSession((s) => advanceCraftSession(s, { type, nowMs }));
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onVisibility);
    window.addEventListener('focus', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [codexOpen, mode, rendererReady, shopOpen]);

  useEffect(() => {
    if (!clockRunning) return;
    const timer = window.setInterval(() => {
      const nowMs = performance.now();
      setSession((s) => advanceCraftSession(s, { type: 'tick', nowMs }));
    }, 200);
    return () => window.clearInterval(timer);
  }, [clockRunning]);

  const nameOfBase = (id: StudioBaseId) => {
    const meta = getStudioFigurineMeta(id);
    if (lang === 'id' && id === 'carp') return 'Ikan mas pembawa keberuntungan';
    return getLocalizedFigurine(meta, lang).name;
  };
  const nameOfAccessory = (id: StudioAccessoryId) => {
    const meta = getStudioAccessoryMeta(id);
    if (lang === 'id' && id === 'nonla') return 'Topi nón lá';
    return getLocalizedAccessory(meta, lang).name;
  };
  const recipe = [
    nameOfBase(activeOrder.targetBase),
    nameOfAccessory(activeOrder.targetAcc),
  ].join(' · ');

  function edit(change: Partial<FigurineDNA>) {
    setSession((s) => ({ ...s, dna: { ...s.dna, ...change } }));
  }

  function stroke(accuracy: number) {
    const result = recordSculptStroke(sculpt, accuracy);
    setSculpt(result.next);
    if (result.stepJustCompleted) playGameSfx(result.finishedNow ? 'sfx-sculpt-pop' : 'sfx-clay-pop', .42);
    if (result.finishedNow) {
      setPhase('style');
      setActiveDock('wardrobe');
    }
  }

  function startOrder() {
    const nowMs = performance.now();
    setSession((s) => prepareCraftChallenge(s, nowMs));
  }

  function resetBenchForOrder(
    nextOrderSpec: FestivalOrderSpec,
    dailyFlag: boolean,
    modeOverride: ChallengeModeId = challengeMode,
  ) {
    setActiveOrder(nextOrderSpec);
    setChallengeMode(modeOverride);
    setIsDailyMystery(dailyFlag);
    setLastReward(null);
    setLastModeBonus(null);
    setSession(createOrderSession(nextOrderSpec, modeOverride));
    setPhase('dye');
    setMetrics(createInitialKneadMetrics());
    setSculpt(createSculptChallenge(nextOrderSpec.targetBase));
    setCarving(false);
    setBrushMode(false);
    setSculptHistory([]);
    setPaintMode(false);
    setSolidPrimary(false);
    setGlaze(false);
    setActiveFinish(null);
    setSwirlAngle(0);
    setPartColors({});
    setStudioBaseId('carp');
    setStudioAccId('none');
    setLight(nextOrderSpec.timeOfDay);
    setRendererState('initializing');
    setResetTick((n) => n + 1);
    setRetryGreeting(false);
    setActiveDock(typeof window !== 'undefined' && window.innerWidth <= 760 ? null : 'paint');
  }

  function deliver(pickedTier: PolitenessTier, nowMs: number) {
    // Prevent paused-session delivery deadlock if window focus glitched during play.
    const activeSession =
      session.mode === 'orders' && session.status === 'paused' && !shopOpen && !codexOpen
        ? advanceCraftSession(session, { type: 'resume', nowMs })
        : session;
    const nextSession = advanceCraftSession(activeSession, {
      type: 'deliver',
      nowMs,
      delivery: {
        pickedTier,
        voiceBadge: false,
        currentCoins: economy.coins,
        currentStreak: economy.streak,
        completedOrderCount: economy.completedOrders,
        kneadQuality: evaluateKneadQuality(metrics, activeSession.dna.mix).quality,
        sculptQuality: sculpt.quality,
      },
    });
    setSession(nextSession);
    if (nextSession.mode === 'orders' && nextSession.status === 'delivered' && nextSession.result) {
      const outcome = recordOrderCompletion(
        economy,
        nextSession.result.stars,
        isDailyMystery,
        getTodayIsoDate(),
      );
      const pigmentMatched =
        (nextSession.dna.p1 === activeOrder.targetP1 && nextSession.dna.p2 === activeOrder.targetP2) ||
        (nextSession.dna.p1 === activeOrder.targetP2 && nextSession.dna.p2 === activeOrder.targetP1);
      const sculptPrecision =
        sculpt.quality === 'masterpiece' ? 0.95 : sculpt.quality === 'great' ? 0.85 : 0.65;
      const modeBonus = calculateChallengeModeBonus({
        modeId: challengeMode,
        stars: nextSession.result.stars,
        baseRewardTotal: outcome.reward.total,
        sculptQuality: sculptPrecision,
        grooveCount: nextSession.dna.grooves.length,
        elapsedSec: nextSession.elapsedMs / 1000,
        pigmentMatched,
      });
      const finalEconomy = applyBonusCoins(outcome.state, modeBonus.extraCoins);
      persistEconomy(finalEconomy);
      setLastReward(outcome.reward);
      setLastModeBonus(modeBonus);
      playGameSfx('sfx-coin-chime');
      if (whistleTimerRef.current !== null) window.clearTimeout(whistleTimerRef.current);
      whistleTimerRef.current = window.setTimeout(() => playGameSfx('sfx-whistle-tote', 0.34, 400), 420);
      try {
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          void confetti({ particleCount: 48, spread: 64, origin: { y: 0.72 } });
        }
      } catch {}
    }
    setRetryGreeting(pickedTier !== activeOrder.targetTier);
  }

  function handleEquipBase(nextBase: StudioBaseId) {
    playGameSfx('sfx-sculpt-pop', .32);
    setStudioBaseId(nextBase);
    setSculptHistory([]);
    if (isWorldBaseId(nextBase)) {
      const meta = getStudioFigurineMeta(nextBase);
      edit({ p1: meta.defaultP1, p2: meta.defaultP2, mix: 100, grooves: [], carpForm: undefined });
    } else {
      edit({ baseId: nextBase, grooves: [], carpForm: undefined });
      if (session.mode !== 'free') {
        setSculpt(createSculptChallenge(nextBase));
        setPhase('sculpt');
      }
    }
  }

  function handleEquipAccessory(nextAcc: StudioAccessoryId) {
    playGameSfx('sfx-acc-snap', .33);
    setStudioAccId(nextAcc);
    if (!isWorldAccessoryId(nextAcc)) {
      edit({ accId: nextAcc });
    }
  }

  function handleEquipFinish(finishId: StudioFinishId) {
    setActiveFinish(finishId);
    setGlaze(true);
    if (finishId === 'festival_gold') {
      setLight('golden');
    }
    playGameSfx('sfx-glaze', .55, 900, activeBaseId);
  }

  function handleUnlockShopItem(kind: ShopItemKind, id: string, price: number) {
    const result = purchaseShopItem(economy, kind, id, price);
    if (!result.ok) return;
    persistEconomy(result.state);
    playGameSfx('sfx-coin-chime');
    if (session.mode === 'free') {
      if (kind === 'base') handleEquipBase(id as StudioBaseId);
      else if (kind === 'accessory') handleEquipAccessory(id as StudioAccessoryId);
      else handleEquipFinish(id as StudioFinishId);
    } else if (kind === 'finish') {
      handleEquipFinish(id as StudioFinishId);
    }
  }

  const openShopToTab = (tab: ShopItemKind) => {
    setShopTab(tab);
    setShopOpen(true);
  };

  const todayIso = getTodayIsoDate();
  const dailyAvailable = isDailyMysteryAvailable(economy, todayIso);

  const economyHud = (
    <div className="stitch-econ-hud">
      <span className="stitch-coin-pill" aria-label={copy.coinsLabel}>
        <Coins size={15} aria-hidden="true" />
        <strong>{economy.coins}</strong>
      </span>
      {economy.streak > 0 && (
        <span className="stitch-streak-pill" title={copy.streakLabel(economy.streak)}>
          <Flame size={14} aria-hidden="true" />
          <span>{economy.streak}</span>
        </span>
      )}
      <button
        type="button"
        className="stitch-shop-trigger"
        onClick={() => openShopToTab('base')}
      >
        <ShoppingBag size={15} aria-hidden="true" />
        <span>{copy.shopButton}</span>
      </button>
    </div>
  );

  const shopModal = (
    <StudioShopModal
      open={shopOpen}
      lang={lang}
      activeTab={shopTab}
      onTabChange={setShopTab}
      economy={economy}
      ordersMode={session.mode === 'orders'}
      equippedBaseId={session.mode === 'free' ? studioBaseId : dna.baseId}
      equippedAccId={session.mode === 'free' ? studioAccId : dna.accId}
      equippedFinishId={activeFinish}
      onUnlock={handleUnlockShopItem}
      onEquipBase={(id) => {
        if (session.mode === 'free') handleEquipBase(id);
        else showNotice(ui.ordersOnlyNotice);
        setShopOpen(false);
      }}
      onEquipAccessory={(id) => {
        if (session.mode === 'free') handleEquipAccessory(id);
        else showNotice(ui.ordersOnlyNotice);
        setShopOpen(false);
      }}
      onEquipFinish={(id) => {
        handleEquipFinish(id);
        setShopOpen(false);
      }}
      onClose={() => setShopOpen(false)}
    />
  );

  const back = (
    <button type="button" className="stitch-back" onClick={onBack}>
      <ArrowLeft size={18} aria-hidden="true" /> {copy.backToModes}
    </button>
  );

  if (
    session.mode === 'orders' &&
    session.status !== 'running' &&
    session.status !== 'paused'
  ) {
    const { hint, result, status } = session;
    const indonesianCarp = lang === 'id' && session.order.id === 'ord-carp-sunset';
    const parts = {
      first: indonesianCarp ? 'Merah gac' : lang === 'vi' ? hint.first.shortVi : hint.first.shortEn,
      second: indonesianCarp ? 'Kuning emas' : lang === 'vi' ? hint.second.shortVi : hint.second.shortEn,
      blend: indonesianCarp ? 'Jingga senja' : lang === 'vi' ? hint.blend.nameVi : hint.blend.nameEn,
      base: nameOfBase(session.order.targetBase),
      acc: nameOfAccessory(session.order.targetAcc),
    };
    const dailyIndex = getDailyMysteryOrderIndex(todayIso, FESTIVAL_ORDERS.length);
    const modeIconFor = (id: ChallengeModeId) => {
      switch (id) {
        case 'festival_rush':
          return <Zap size={16} aria-hidden="true" />;
        case 'precision_trial':
          return <Target size={16} aria-hidden="true" />;
        case 'alchemy_sprint':
          return <FlaskConical size={16} aria-hidden="true" />;
        default:
          return <Timer size={16} aria-hidden="true" />;
      }
    };
    const stripDurationPrefix = (tagline: string) =>
      tagline.replace(/^\d+\s*(?:s|giây)\s*·\s*/i, '');
    const stripDurationSuffix = (name: string) =>
      name.replace(/\s*·\s*\d+\s*(?:s|giây|d|秒|초)$/i, '');

    return (
      <section className="stitch-ticket studio-ticket-screen" aria-label={copy.briefingTitle}>
        <div className="stitch-ticket-top">
          <div className="stitch-ticket-nav">{back}</div>
          <div className="stitch-head-right">
            {economyHud}
            <div className="stitch-utility-group">
              <StudioAudioToggle lang={lang} />
              <StudioLangToggle lang={lang} onChange={onLangChange} />
            </div>
          </div>
        </div>
        {status === 'briefing' ? (
          <div className="stitch-ticket-body">
              <div className="stitch-ticket-header">
              <span className="stitch-order-pill">
                {isDailyMystery
                  ? copy.dailyMysteryBadge
                  : copy.orderNumber((activeOrder.index % FESTIVAL_ORDERS.length) + 1, FESTIVAL_ORDERS.length)}
              </span>
              <h1>{copy.briefingTitle}</h1>
              <p className="stitch-role-cue" role="note">
                {session.order.targetTier === 'respectful' ? ui.elderBriefing : ui.peerBriefing}
              </p>
            </div>

            <OrderTargetPreview
              baseId={session.order.targetBase}
              accId={session.order.targetAcc}
              recipeTitle={recipe}
              firstPigment={{ label: parts.first, hex: hint.first.hex }}
              secondPigment={{ label: parts.second, hex: hint.second.hex }}
              blendPigment={{ label: parts.blend, hex: hint.blend.hex }}
              instructions={copy.briefingInstructions(parts)}
            />

            <div className="stitch-mode-section">
              <div className="stitch-mode-section-head">
                <span className="stitch-mode-section-label">{challengeUi.selectorLabel}</span>
                <span className="stitch-duration-chip">
                  <Timer size={13} aria-hidden="true" />
                  <span>{copy.briefingDuration(session.durationMs / 1000)}</span>
                </span>
              </div>
              <div
                className="stitch-challenge-modes"
                role="radiogroup"
                aria-label={challengeUi.selectorLabel}
              >
                {CHALLENGE_MODES.map((m) => {
                  const active = challengeMode === m.id;
                  const seconds = Math.round(m.durationMs / 1000);
                  const rawTagline = lang === 'id' ? {
                    classic: 'Santai seperti di pasar desa',
                    festival_rush: 'Koin ×1,5 dan bonus 10 koin jika mendapat 3 bintang',
                    precision_trial: 'Bonus 20 koin untuk akurasi ≥85% dan minimal 2 ukiran',
                    alchemy_sprint: 'Bonus 15 koin jika warna tepat dalam 25 detik',
                  }[m.id] : lang === 'vi' ? m.taglineVi : m.taglineEn;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={active ? 'stitch-challenge-pill is-active' : 'stitch-challenge-pill'}
                      onClick={() => resetBenchForOrder(activeOrder, isDailyMystery, m.id)}
                    >
                      <span className="stitch-challenge-pill-top">
                        <span className="stitch-challenge-icon">{modeIconFor(m.id)}</span>
                        <span className="stitch-challenge-badges">
                          <span className="stitch-challenge-time">{seconds}{lang === 'id' ? ' detik' : 's'}</span>
                          {active && (
                            <span className="stitch-challenge-check" aria-hidden="true">
                              <Check size={12} strokeWidth={3} />
                            </span>
                          )}
                        </span>
                      </span>
                      <strong>{stripDurationSuffix(challengeUi.modeNames[m.id])}</strong>
                      <small>{stripDurationPrefix(rawTagline)}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="stitch-ticket-actions">
              <button
                type="button"
                className="stitch-action stitch-action-cta"
                onClick={() => {
                  unlockAndStartBgm();
                  startOrder();
                }}
              >
                <Play size={17} aria-hidden="true" fill="currentColor" />
                <span>{copy.ready}</span>
              </button>
              {!isDailyMystery && (
                <button
                  type="button"
                  className="stitch-daily-btn"
                  disabled={!dailyAvailable}
                  onClick={() => resetBenchForOrder(FESTIVAL_ORDERS[dailyIndex], true, challengeMode)}
                >
                  <span className="stitch-daily-icon" aria-hidden="true">
                    <Sparkles size={16} />
                  </span>
                  <span className="stitch-daily-text">
                    <strong>{dailyAvailable ? copy.dailyMysteryStart : copy.dailyMysteryDone}</strong>
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="stitch-ticket-body">
            <h1>{result ? copy.deliveredTitle : copy.expiredTitle}</h1>
            {result && (
              <>
                <strong>{copy.stars(result.stars)}</strong>
                {lastReward && (
                  <div className="stitch-reward-box">
                    <span className="stitch-reward-total">
                      <Coins size={16} aria-hidden="true" />{' '}
                      {copy.rewardEarned(lastReward.total + (lastModeBonus?.extraCoins ?? 0))}
                    </span>
                    {lastReward.streakBonus > 0 && (
                      <small>{copy.rewardStreakBonus(lastReward.streakBonus)}</small>
                    )}
                    {lastReward.dailyBonus > 0 && (
                      <small>{copy.rewardDailyBonus(lastReward.dailyBonus)}</small>
                    )}
                    {lastModeBonus && lastModeBonus.extraCoins > 0 && (
                      <small>{challengeUi.modeBonusLabel(lastModeBonus.extraCoins)}</small>
                    )}
                  </div>
                )}
                <p>{result.stars === 3 ? copy.perfectMatch : copy.partialMatch(recipe, parts.blend)}</p>
              </>
            )}
            <button
              type="button"
              className="stitch-action stitch-action-cta"
              onClick={() => {
                unlockAndStartBgm();
                if (status === 'expired') {
                  setRendererState('initializing');
                  setSession((s) => advanceCraftSession(s, { type: 'retry' }));
                  setPhase(retryCraftPhase);
                  setRetryGreeting(false);
                } else {
                  const nextSpec = getOrderAtCursor(economy.orderCursor);
                  resetBenchForOrder(nextSpec, false, challengeMode);
                }
              }}
            >
              {status === 'expired' ? copy.tryAgain : copy.nextOrder}
            </button>
          </div>
        )}
        {shopModal}
      </section>
    );
  }

  const remaining = countdownMs(session);
  const free = session.mode === 'free';
  const hasPartOverrides = Object.keys(partColors).length > 0;
  const activeAccId: StudioAccessoryId = free ? studioAccId : dna.accId;
  const activeBaseMeta = getStudioFigurineMeta(activeBaseId);
  const activeAccMeta = getStudioAccessoryMeta(activeAccId);
  const sculptOps: ClaySculptOp[] = sculptHistory.flat().slice(-MAX_SCULPT_OPS);

  function handleAddSculptOps(strokeOps: ClaySculptOp[]) {
    if (strokeOps.length === 0) return;
    setSculptHistory((prev) => {
      const next = [...prev, strokeOps];
      let total = next.reduce((acc, batch) => acc + batch.length, 0);
      while (total > MAX_SCULPT_OPS && next.length > 1) {
        const removed = next.shift();
        total -= removed ? removed.length : 0;
      }
      if (total > MAX_SCULPT_OPS && next.length === 1) {
        next[0] = next[0].slice(-MAX_SCULPT_OPS);
      }
      return next;
    });
  }

  function buildCurrentSnapshot(): StudioKeepsakeSnapshot {
    // History is authoritative, including after undoing every stroke on a reopened piece.
    const currentDna = { ...dna, lang };
    delete currentDna.ops;
    return {
      v: 1,
      dna: sculptOps.length > 0 ? { ...currentDna, v: 2, ops: sculptOps } : currentDna,
      studioBaseId: activeBaseId,
      studioAccId: activeAccId,
      partColors: { ...partColors },
      solidPrimary,
      swirlAngle,
      glaze,
      light,
      activeFinish,
      ...(sculptOps.length > 0 ? { sculptOps } : {}),
    };
  }

  function handleSaveKeepsake() {
    const dataUrl = snapshotFnRef.current?.();
    if (!dataUrl) {
      showNotice(ui.saveKeepsakeError, 3200);
      return;
    }
    const snap = buildCurrentSnapshot();
    const dedupKey = `${snap.studioBaseId}|${snap.studioAccId}|${snap.dna.p1}|${snap.dna.p2}|${snap.dna.mix}|${snap.dna.faceId}|${snap.activeFinish ?? ''}`;
    const item: StudioKeepsake = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      baseId: activeBaseId,
      createdAt: Date.now(),
      dataUrl,
      snapshot: snap,
    };
    const result = saveStudioKeepsakeWithStatus(item);
    setKeepsakes(result.keepsakes);
    if (!result.persisted) {
      const err = result.storageError ?? 'unavailable';
      setKeepsakeStorageError(err);
      showNotice(
        err === 'quota'
          ? copy.keepsakeStorageQuotaError
          : copy.keepsakeStorageUnavailableError,
        4000,
      );
      return;
    }
    setKeepsakeStorageError(null);
    if (!rewardedKeepsakesRef.current.has(dedupKey)) {
      rewardedKeepsakesRef.current.add(dedupKey);
      const reward = recordKeepsakeReward(economy);
      persistEconomy(reward.state);
      showNotice(ui.saveKeepsakeCoinOnce, 2200);
      setKeepsakeFlash(true);
      playGameSfx('sfx-coin-chime');
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setKeepsakeFlash(false), 1800);
    } else {
      showNotice(ui.saveKeepsakeDuplicate, 2200);
      playGameSfx('sfx-bamboo-tap', 0.3);
    }
  }

  function handleReopenKeepsake(item: StudioKeepsake) {
    const snap = snapshotFromKeepsake(item);
    setSession(createFreeSession(snap.dna));
    setPhase('style');
    setStudioBaseId(snap.studioBaseId);
    setStudioAccId(snap.studioAccId);
    setPartColors(snap.partColors);
    setGlaze(snap.glaze);
    setLight(snap.light);
    setActiveFinish(snap.activeFinish);
    setCarving(false);
    setBrushMode(false);
    setSculptHistory(snap.sculptOps?.length ? [snap.sculptOps.slice(0, MAX_SCULPT_OPS)] : []);
    setPaintMode(false);
    setSolidPrimary(snap.solidPrimary ?? false);
    setSwirlAngle(snap.swirlAngle ?? 0);
    playGameSfx('sfx-clay-pop');
    showNotice(copy.keepsakeReopenedToast);
  }

  async function handleShareSnapshot(snapshot: StudioKeepsakeSnapshot) {
    try {
      const url = buildStudioShareUrl(snapshot, window.location.href);
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('textarea');
        input.value = url;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        try {
          if (!document.execCommand('copy')) throw new Error('Copy unavailable');
        } finally {
          input.remove();
        }
      }
      playGameSfx('sfx-coin-chime');
      showNotice(copy.shareLinkCopied);
    } catch {
      showNotice(copy.shareLinkFailed, 3200);
    }
  }

  if (readOnlyViewer) {
    return (
      <section className="stitch-bench stitch-viewer studio-fullscreen">
        <div className="stitch-tray studio-viewport">
          <GameBenchCanvas
            className="studio-bench-canvas"
            sounds={STUDIO_SOUNDS}
            normalizedFolds
            phase="style"
            dyeReady
            dna={dna}
            partColors={partColors}
            studioBaseId={activeBaseId}
            studioAccId={activeAccId}
            lang={lang}
            timeOfDay={light}
            glaze={glaze}
            activeFinish={activeFinish}
            solidPrimary={solidPrimary}
            swirlAngle={swirlAngle}
            combActive={false}
            sculptOps={sculptOps}
            sculptChallenge={null}
            onSculptStroke={() => {}}
            onKneadMetrics={() => {}}
            celebrationTick={0}
            resetSimTick={0}
            onMixChange={() => {}}
            onAddGroove={() => {}}
            onRegisterSnapshot={handleRegisterSnapshot}
            require3D
            rendererRetryTick={rendererRetryTick}
            onRendererStateChange={handleRendererState}
          />
        </div>
        <header className="studio-hud-top">
          <div className="studio-hud-left">
            {back}
            <h1 className="studio-hud-title">{copy.sharedViewerTitle}</h1>
          </div>
          <div className="studio-hud-right">
            <StudioAudioToggle lang={lang} />
            <StudioLangToggle lang={lang} onChange={onLangChange} />
          </div>
        </header>
        {rendererFailed && (
          <div
            className="stitch-renderer-state studio-renderer-banner"
            role={rendererState === 'unavailable' ? 'alert' : 'status'}
            data-renderer-state={rendererState}
          >
            <strong>
              {rendererState === 'unavailable' ? copy.webglUnavailableTitle : copy.webglLostTitle}
            </strong>
            <p>
              {rendererState === 'unavailable' ? copy.webglUnavailableBody : copy.webglLostBody}
            </p>
            <button type="button" onClick={() => setRendererRetryTick((n) => n + 1)}>
              {copy.webglRetry}
            </button>
          </div>
        )}
        <aside className="stitch-tools stitch-viewer-card studio-viewer-card">
          <span className="stitch-order-pill">{copy.sharedViewerBadge}</span>
          <h2>{nameOfBase(activeBaseId)}</h2>
          <p className="stitch-heritage-note">
            <strong>
              {getLocalizedFigurine(activeBaseMeta, lang).country}:
            </strong>{' '}
            {getLocalizedFigurine(activeBaseMeta, lang).meaning}
          </p>
          {activeAccId !== 'none' && (
            <p className="stitch-heritage-note">
              <strong>
                {getLocalizedAccessory(activeAccMeta, lang).name} (
                {getLocalizedAccessory(activeAccMeta, lang).culture}):
              </strong>{' '}
              {getLocalizedAccessory(activeAccMeta, lang).heritage}
            </p>
          )}
          <p>{copy.sharedViewerHint}</p>
          <div className="wardrobe-light-pills" role="group" aria-label={copy.lightLabel}>
            {(['morning', 'golden', 'lantern'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={light === preset}
                onClick={() => setLight(preset)}
              >
                {copy.lights[preset]}
              </button>
            ))}
          </div>
          <div className="studio-viewer-actions">
            <button
              type="button"
              className="stitch-action"
              onClick={() => {
                unlockAndStartBgm();
                if (onRemixSnapshot) {
                  onRemixSnapshot(buildCurrentSnapshot());
                } else {
                  onBack();
                }
              }}
            >
              {copy.remixInStudio}
            </button>
            <button type="button" onClick={onBack}>
              {copy.craftYourOwn}
            </button>
          </div>
        </aside>
      </section>
    );
  }

  function handleSelectFestival(nextId: StudioFestivalId) {
    onFestivalChange?.(nextId);
    const meta = getStudioFestivalMeta(nextId);
    setLight(meta.recommendedLight);
    showNotice(codexUi.festivalAppliedToast(lang === 'vi' ? meta.nameVi : meta.nameEn));
  }

  function handleApplyDyeRecipe(p1: PigmentId, p2: PigmentId, blendName: string) {
    setPartColors((prev) => {
      const next = { ...prev };
      delete next.primary;
      return next;
    });
    setSolidPrimary(false);
    edit({ p1, p2, mix: 100 });
    setCodexOpen(false);
    showNotice(codexUi.blendAppliedToast(blendName));
  }

  const activeFinishMeta = activeFinish ? STUDIO_FINISHES.find((f) => f.id === activeFinish) ?? null : null;
  const activeFinishLabel = activeFinishMeta
    ? lang === 'vi'
      ? activeFinishMeta.nameVi
      : activeFinishMeta.nameEn
    : wardrobeUi.finishDefault;

  const dockItems: Array<{ id: StudioDockTab; label: string; icon: typeof Shapes }> = [
    { id: 'wardrobe', label: wardrobeUi.tabs.shapes, icon: Shapes },
    { id: 'sculpt', label: brushCopy.toggleOn, icon: Hand },
    { id: 'paint', label: wardrobeUi.tabs.dyes, icon: Palette },
    { id: 'light', label: wardrobeUi.tabs.lighting, icon: Sun },
    { id: 'save', label: !free && phase === 'serve' ? copy.handOver : copy.saveKeepsake, icon: Camera },
  ];

  const activeDockMeta = activeDock ? dockItems.find((d) => d.id === activeDock) ?? null : null;

  function toggleDock(id: StudioDockTab) {
    setActiveDock((cur) => (cur === id ? null : id));
    playGameSfx('sfx-bamboo-tap', 0.2, 70);
  }

  const heritageCard = (
    <div className="studio-heritage-stack">
      <p className="stitch-heritage-note">
        <strong>{getLocalizedFigurine(activeBaseMeta, lang).country}:</strong>{' '}
        {getLocalizedFigurine(activeBaseMeta, lang).meaning}
        <span className="studio-pronounce-row">
          <button
            type="button"
            className="stitch-pronounce"
            aria-label={`${ui.hearName}: ${nameOfBase(activeBaseId)}`}
            onClick={() =>
              playNativeVoice(
                lang,
                isWorldBaseId(activeBaseId) ? '' : `base_${activeBaseId}`,
                nameOfBase(activeBaseId),
                { forceUnmute: true },
              )
            }
          >
            <Volume2 size={15} aria-hidden="true" />
            <span>{nameOfBase(activeBaseId)}</span>
          </button>
          {lang !== 'vi' && (
            <button
              type="button"
              className="stitch-pronounce stitch-pronounce-vi"
              aria-label={`${ui.hearInVi}: ${activeBaseMeta.nameVi}`}
              onClick={() =>
                playNativeVoice(
                  'vi',
                  isWorldBaseId(activeBaseId) ? '' : `base_${activeBaseId}`,
                  activeBaseMeta.nameVi,
                  { forceUnmute: true },
                )
              }
            >
              <Volume2 size={14} aria-hidden="true" />
              <span lang="vi">{ui.hearInVi}</span>
            </button>
          )}
        </span>
      </p>
      {activeAccId !== 'none' && (
        <p className="stitch-heritage-note">
          <strong>
            {getLocalizedAccessory(activeAccMeta, lang).name} (
            {getLocalizedAccessory(activeAccMeta, lang).culture}):
          </strong>{' '}
          {getLocalizedAccessory(activeAccMeta, lang).heritage}
        </p>
      )}
    </div>
  );

  return (
    <section className="stitch-bench studio-fullscreen" data-dock-open={activeDock !== null}>
      <div className="stitch-tray studio-viewport">
        <GameBenchCanvas
          className="studio-bench-canvas"
          sounds={STUDIO_SOUNDS}
          normalizedFolds
          phase={phase}
          dyeReady
          dna={dna}
          partColors={partColors}
          studioBaseId={activeBaseId}
          studioAccId={activeAccId}
          lang={lang}
          timeOfDay={light}
          glaze={glaze}
          activeFinish={activeFinish}
          swirlAngle={free && phase === 'style' ? swirlAngle : undefined}
          combActive={phase === 'style' && carving}
          brushActive={free && phase === 'style' && brushMode && !carving && !paintMode}
          brushTool={brushTool}
          brushRadius={brushRadius}
          brushStrength={brushStrength}
          brushSymmetry={brushSymmetry}
          sculptOps={sculptOps}
          onAddSculptOps={handleAddSculptOps}
          paintActive={phase === 'style' && paintMode && !carving && !brushMode}
          paintSwatchHex={FOLK_PIGMENTS.find((p) => p.id === activePaintPigment)?.hex}
          solidPrimary={solidPrimary}
          onPickClayChannel={(channel) => {
            setActivePartChannel(channel);
            setPartColors((prev) => ({ ...prev, [channel]: activePaintPigment }));
            playGameSfx('sfx-clay-pop');
          }}
          sculptChallenge={free ? null : sculpt}
          onSculptStroke={stroke}
          onKneadMetrics={setMetrics}
          celebrationTick={0}
          resetSimTick={resetTick}
          onMixChange={(mix) => edit({ mix })}
          onAddGroove={(stroke) => setSession((s) => editCraftGrooves(s, { type: 'add', stroke }))}
          onRegisterSnapshot={handleRegisterSnapshot}
          require3D
          rendererRetryTick={rendererRetryTick}
          onRendererStateChange={handleRendererState}
        />
      </div>

      <header className="studio-hud-top">
        <div className="studio-hud-left">
          {back}
          <div className="studio-mode-pill">
            <h1>{free ? copy.freeBenchTitle : copy.challengeBenchTitle}</h1>
            {remaining !== null && (
              <span role="timer" aria-label={copy.timerLabel}>{Math.ceil(remaining / 1000)}s</span>
            )}
          </div>
        </div>
        <div className="studio-hud-right">
          {economyHud}
          <button
            type="button"
            className="stitch-shop-trigger stitch-codex-trigger"
            onClick={() => setCodexOpen(true)}
            aria-label={codexUi.buttonLabel}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>{codexUi.buttonLabel}</span>
          </button>
          <StudioAudioToggle lang={lang} />
          <StudioLangToggle lang={lang} onChange={onLangChange} />
        </div>
      </header>

      {session.mode === 'orders' && (
        <div className="studio-order-pill" role="status">
          <span>
            {recipe} · {lang === 'vi' ? session.hint.first.shortVi : session.hint.first.shortEn} +{' '}
            {lang === 'vi' ? session.hint.second.shortVi : session.hint.second.shortEn}
          </span>
          {phase === 'style' && (
            <button
              type="button"
              className="studio-order-serve-chip"
              onClick={() => {
                setPhase('serve');
                setActiveDock('save');
              }}
            >
              {copy.handOver}
            </button>
          )}
        </div>
      )}

      {rendererFailed && (
        <div
          className="stitch-renderer-state studio-renderer-banner"
          role={rendererState === 'unavailable' ? 'alert' : 'status'}
          data-renderer-state={rendererState}
        >
          <strong>
            {rendererState === 'unavailable' ? copy.webglUnavailableTitle : copy.webglLostTitle}
          </strong>
          <p>
            {rendererState === 'unavailable' ? copy.webglUnavailableBody : copy.webglLostBody}
          </p>
          <button type="button" onClick={() => setRendererRetryTick((n) => n + 1)}>
            {copy.webglRetry}
          </button>
        </div>
      )}

      {activeDock && activeDockMeta && (
        <div className="studio-drawer-shell" data-tab={activeDock}>
          <div className="studio-drawer-handle" aria-hidden="true" />
          <div className="studio-drawer-head">
            <span className="studio-drawer-title">
              <activeDockMeta.icon size={16} aria-hidden="true" />
              <strong>{activeDockMeta.label}</strong>
            </span>
            <button
              type="button"
              className="studio-drawer-close"
              aria-label={copy.shopClose}
              onClick={() => setActiveDock(null)}
            >
              <ChevronDown size={17} className="studio-close-mobile-icon" aria-hidden="true" />
              <X size={17} className="studio-close-desktop-icon" aria-hidden="true" />
            </button>
          </div>

          <fieldset className="stitch-tools studio-drawer-body" disabled={!rendererReady}>
            {activeDock === 'wardrobe' && (
              <>
                <StudioWardrobe
                  lang={lang}
                  free={free}
                  economy={economy}
                  activeBaseId={activeBaseId}
                  activeFaceId={dna.faceId}
                  activeAccId={activeAccId}
                  activeP1={dna.p1}
                  activeP2={dna.p2}
                  activeLight={light}
                  activeFinish={activeFinish}
                  visibleTabs={free ? ['shapes', 'faces', 'accessories', 'finishes'] : ['shapes', 'faces', 'accessories']}
                  activeTab={wardrobeTab}
                  onTabChange={setWardrobeTab}
                  onSelectBase={(nextBase) => handleEquipBase(nextBase)}
                  onSelectFace={(faceId) => edit({ faceId })}
                  onSelectPigment={(slot, pigment) => {
                    const mix = free ? dna.mix : 0;
                    edit(slot === 'p1' ? { p1: pigment, mix } : { p2: pigment, mix });
                    if (!free) {
                      setMetrics(createInitialKneadMetrics());
                      setResetTick((n) => n + 1);
                    }
                  }}
                  onSelectAccessory={(nextAcc) => handleEquipAccessory(nextAcc)}
                  onSelectLight={(nextLight) => setLight(nextLight)}
                  onSelectFinish={(finId) => {
                    if (finId === null) {
                      setActiveFinish(null);
                      setGlaze(false);
                    } else {
                      handleEquipFinish(finId);
                    }
                  }}
                  onRequestUnlock={(kind) => openShopToTab(kind)}
                />
                {(phase === 'sculpt' || phase === 'style') && heritageCard}
              </>
            )}

            {activeDock === 'sculpt' && (
              <div className="studio-panel-stack">
                {phase === 'sculpt' && (
                  <div className="studio-section-card">
                    <p>{copy.traceHint}</p>
                    <button
                      type="button"
                      className="stitch-action"
                      onClick={() => stroke(SCULPT_TAP_ASSIST_ACCURACY)}
                    >
                      {copy.strokeButton(sculpt.stepIndex + 1)}
                    </button>
                  </div>
                )}

                {phase === 'style' && (
                  <>
                    <div className="studio-section-card">
                      <label>
                        {copy.plumpnessLabel} ({dna.squash > 0 ? `+${dna.squash}` : dna.squash})
                        <input
                          type="range"
                          min="-30"
                          max="30"
                          value={dna.squash}
                          onChange={(e) => edit({ squash: e.target.valueAsNumber })}
                        />
                      </label>
                      <div className="stitch-row">
                        {free && (
                          <button
                            type="button"
                            className="stitch-brush-toggle"
                            aria-pressed={brushMode}
                            onClick={() => {
                              const nextBrush = !brushMode;
                              setBrushMode(nextBrush);
                              if (nextBrush) {
                                setCarving(false);
                                setPaintMode(false);
                              }
                            }}
                          >
                            {brushMode ? brushCopy.toggleOff : brushCopy.toggleOn}
                          </button>
                        )}
                        <button
                          type="button"
                          aria-pressed={carving}
                          onClick={() => {
                            const nextCarving = !carving;
                            setCarving(nextCarving);
                            if (nextCarving) {
                              setPaintMode(false);
                              setBrushMode(false);
                            }
                          }}
                        >
                          {carving ? copy.rotate : copy.carve}
                        </button>
                      </div>
                      <p className="studio-hint-copy">
                        {carving
                          ? copy.carveHint(dna.grooves.length, MAX_GROOVES)
                          : free && brushMode
                            ? brushCopy.hint(sculptOps.length, MAX_SCULPT_OPS)
                            : copy.rotateHint}
                      </p>
                      {dna.grooves.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSession((s) => editCraftGrooves(s, { type: 'undo' }))}
                        >
                          {copy.undoCarve}
                        </button>
                      )}
                    </div>

                    {free && brushMode && (
                      <div className="stitch-part-palette" aria-label={brushCopy.panelTitle}>
                        <div className="stitch-part-palette-head">
                          <span>{brushCopy.panelTitle}</span>
                          <button
                            type="button"
                            className="stitch-link-btn"
                            aria-pressed={brushSymmetry}
                            onClick={() => setBrushSymmetry((v) => !v)}
                          >
                            {brushSymmetry ? brushCopy.symmetryOn : brushCopy.symmetryOff}
                          </button>
                        </div>
                        <div className="stitch-part-tabs" role="group" aria-label={brushCopy.panelTitle}>
                          {CLAY_BRUSH_TOOLS.map((tool) => (
                            <button
                              key={tool}
                              type="button"
                              aria-pressed={brushTool === tool}
                              onClick={() => setBrushTool(tool)}
                            >
                              {brushCopy.tools[tool]}
                            </button>
                          ))}
                        </div>
                        <div className="stitch-row studio-slider-pair">
                          <label>
                            {brushCopy.sizeLabel} ({Math.round(brushRadius * 100)}%)
                            <input
                              type="range"
                              min={BRUSH_MIN_RADIUS}
                              max={BRUSH_MAX_RADIUS}
                              step="0.02"
                              value={brushRadius}
                              onChange={(e) => setBrushRadius(e.target.valueAsNumber)}
                            />
                          </label>
                          <label>
                            {brushCopy.strengthLabel} ({Math.round((brushStrength / BRUSH_MAX_STRENGTH) * 100)}%)
                            <input
                              type="range"
                              min={BRUSH_MIN_STRENGTH}
                              max={BRUSH_MAX_STRENGTH}
                              step="0.01"
                              value={brushStrength}
                              onChange={(e) => setBrushStrength(e.target.valueAsNumber)}
                            />
                          </label>
                        </div>
                        {sculptHistory.length > 0 && (
                          <div className="stitch-row">
                            <button
                              type="button"
                              onClick={() => setSculptHistory((prev) => prev.slice(0, -1))}
                            >
                              {brushCopy.undoStroke}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSculptHistory([])}
                            >
                              {brushCopy.resetSculpt}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {phase === 'dye' && !free && (
                  <div className="studio-section-card">
                    <p>{copy.pickPigments(KNEAD_READY_THRESHOLD)}</p>
                    <button
                      type="button"
                      className="stitch-action"
                      disabled={dna.mix < KNEAD_READY_THRESHOLD}
                      onClick={() => setPhase('sculpt')}
                    >
                      {copy.shapeDough}
                    </button>
                  </div>
                )}

                {phase === 'serve' && (
                  <div className="studio-section-card">
                    <button
                      type="button"
                      className="stitch-action"
                      onClick={() => setActiveDock('save')}
                    >
                      {copy.handOver}
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeDock === 'paint' && (
              <div className="studio-panel-stack">
                <StudioWardrobe
                  lang={lang}
                  free={free}
                  economy={economy}
                  activeBaseId={activeBaseId}
                  activeFaceId={dna.faceId}
                  activeAccId={activeAccId}
                  activeP1={dna.p1}
                  activeP2={dna.p2}
                  activeLight={light}
                  activeFinish={activeFinish}
                  visibleTabs={['dyes']}
                  hideTabsWhenSingle
                  onSelectBase={(nextBase) => handleEquipBase(nextBase)}
                  onSelectFace={(faceId) => edit({ faceId })}
                  onSelectPigment={(slot, pigment) => {
                    const mix = free ? dna.mix : 0;
                    edit(slot === 'p1' ? { p1: pigment, mix } : { p2: pigment, mix });
                    if (!free) {
                      setMetrics(createInitialKneadMetrics());
                      setResetTick((n) => n + 1);
                    }
                  }}
                  onSelectAccessory={(nextAcc) => handleEquipAccessory(nextAcc)}
                  onSelectLight={(nextLight) => setLight(nextLight)}
                  onSelectFinish={(finId) => {
                    if (finId === null) {
                      setActiveFinish(null);
                      setGlaze(false);
                    } else {
                      handleEquipFinish(finId);
                    }
                  }}
                  onRequestUnlock={(kind) => openShopToTab(kind)}
                />

                {(free || phase === 'dye') && (
                  <div className="studio-section-card">
                    {!free && <p className="studio-hint-copy">{copy.pickPigments(KNEAD_READY_THRESHOLD)}</p>}
                    {free && (
                      <>
                        <div className="stitch-row studio-slider-pair">
                          <label>
                            {`${ui.marblingLabel} (${dna.mix}%)`}
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={dna.mix}
                              onChange={(e) => edit({ mix: e.target.valueAsNumber })}
                            />
                          </label>
                          <label>
                            {`${ui.swirlLabel} (${Math.round((swirlAngle / (Math.PI * 2)) * 360)}°)`}
                            <input
                              type="range"
                              min="0"
                              max="6.28"
                              step="0.05"
                              value={swirlAngle}
                              onChange={(e) => setSwirlAngle(e.target.valueAsNumber)}
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          aria-pressed={phase === 'dye'}
                          onClick={() => {
                            if (phase !== 'dye' && dna.mix >= 95) edit({ mix: 35 });
                            setPhase(phase === 'dye' ? 'style' : 'dye');
                          }}
                        >
                          {phase === 'dye' ? copy.shapeDough : ui.kneadAction}
                        </button>
                      </>
                    )}
                    {phase === 'dye' && !free && (
                      <button
                        type="button"
                        className="stitch-action"
                        disabled={dna.mix < KNEAD_READY_THRESHOLD}
                        onClick={() => {
                          setPhase('sculpt');
                          setActiveDock('sculpt');
                        }}
                      >
                        {copy.shapeDough}
                      </button>
                    )}
                  </div>
                )}

                {phase === 'style' && (
                  <div className="stitch-part-palette">
                    <div className="stitch-part-palette-head">
                      <span>{copy.paintPartsTitle}</span>
                      <div className="studio-inline-chips">
                        {Boolean(partColors.primary) && (
                          <button
                            type="button"
                            className="stitch-link-btn"
                            aria-pressed={solidPrimary}
                            onClick={() => setSolidPrimary((v) => !v)}
                          >
                            {solidPrimary ? copy.paintSolid : copy.paintMarbled}
                          </button>
                        )}
                        {hasPartOverrides && (
                          <button
                            type="button"
                            className="stitch-link-btn"
                            onClick={() => {
                              setPartColors({});
                              setSolidPrimary(false);
                            }}
                          >
                            {copy.paintReset}
                          </button>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-pressed={paintMode}
                      onClick={() => {
                        const nextPaint = !paintMode;
                        setPaintMode(nextPaint);
                        if (nextPaint) {
                          setCarving(false);
                          setBrushMode(false);
                        }
                      }}
                    >
                      {paintMode ? copy.rotate : copy.paint}
                    </button>
                    <div className="stitch-part-tabs" role="group" aria-label={copy.paintPartsTitle}>
                      {CLAY_PART_CHANNELS.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          aria-pressed={activePartChannel === ch}
                          onClick={() => setActivePartChannel(ch)}
                        >
                          {copy.paintPartChannels[ch]}
                        </button>
                      ))}
                    </div>
                    <div className="stitch-swatches">
                      {FOLK_PIGMENTS.map((p) => {
                        const active = paintMode
                          ? activePaintPigment === p.id
                          : partColors[activePartChannel] === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            className="stitch-swatch"
                            style={{ backgroundColor: p.hex }}
                            aria-label={`${copy.paintPartChannels[activePartChannel]}: ${lang === 'vi' ? p.shortVi : p.shortEn}`}
                            aria-pressed={active}
                            title={lang === 'vi' ? p.shortVi : p.shortEn}
                            onClick={() => {
                              setActivePaintPigment(p.id);
                              if (!paintMode) {
                                setPartColors((prev) => ({ ...prev, [activePartChannel]: p.id }));
                              }
                              playGameSfx('sfx-clay-pop');
                            }}
                          />
                        );
                      })}
                    </div>
                    <p className="studio-hint-copy">{paintMode ? copy.paintHint : copy.rotateHint}</p>
                  </div>
                )}
              </div>
            )}

            {activeDock === 'light' && (
              <div className="studio-panel-stack">
                <StudioWardrobe
                  lang={lang}
                  free={free}
                  economy={economy}
                  activeBaseId={activeBaseId}
                  activeFaceId={dna.faceId}
                  activeAccId={activeAccId}
                  activeP1={dna.p1}
                  activeP2={dna.p2}
                  activeLight={light}
                  activeFinish={activeFinish}
                  visibleTabs={['lighting']}
                  hideTabsWhenSingle
                  onSelectBase={(nextBase) => handleEquipBase(nextBase)}
                  onSelectFace={(faceId) => edit({ faceId })}
                  onSelectPigment={(slot, pigment) => {
                    const mix = free ? dna.mix : 0;
                    edit(slot === 'p1' ? { p1: pigment, mix } : { p2: pigment, mix });
                    if (!free) {
                      setMetrics(createInitialKneadMetrics());
                      setResetTick((n) => n + 1);
                    }
                  }}
                  onSelectAccessory={(nextAcc) => handleEquipAccessory(nextAcc)}
                  onSelectLight={(nextLight) => setLight(nextLight)}
                  onSelectFinish={(finId) => {
                    if (finId === null) {
                      setActiveFinish(null);
                      setGlaze(false);
                    } else {
                      handleEquipFinish(finId);
                    }
                  }}
                  onRequestUnlock={(kind) => openShopToTab(kind)}
                />

                <div className="studio-section-card">
                  <button
                    type="button"
                    className="stitch-glaze studio-glaze-btn"
                    disabled={!rendererReady}
                    aria-pressed={glaze}
                    onClick={() => {
                      setGlaze(!glaze);
                      if (glaze) {
                        setActiveFinish(null);
                        playGameSfx('sfx-bamboo-tap', .25);
                      } else {
                        playGameSfx('sfx-glaze', .55, 900, activeBaseId);
                      }
                    }}
                  >
                    <Sparkles size={16} aria-hidden="true" />
                    <span>{copy.glaze}</span>
                  </button>

                  {free && (
                    <button
                      type="button"
                      className="studio-finish-badge"
                      onClick={() => {
                        setWardrobeTab('finishes');
                        setActiveDock('wardrobe');
                      }}
                    >
                      <span>{wardrobeUi.tabs.finishes}</span>
                      <strong>{activeFinishLabel}</strong>
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeDock === 'save' && (
              <div className="studio-panel-stack">
                {!free && phase === 'style' && (
                  <div className="studio-section-card">
                    <button
                      type="button"
                      className="stitch-action"
                      onClick={() => setPhase('serve')}
                    >
                      {copy.handOver}
                    </button>
                  </div>
                )}

                {phase === 'serve' && (
                  <div className="studio-section-card studio-serve-stack">
                    <p role="status">
                      {retryGreeting
                        ? activeOrder.targetTier === 'respectful' ? ui.elderRetryHint : ui.peerRetryHint
                        : activeOrder.targetTier === 'respectful' ? ui.elderServePrompt : ui.peerServePrompt}
                    </p>
                    {copy.greetingCards.map((card) => (
                      <button type="button" key={card.tier} onClick={() => deliver(card.tier, performance.now())}>
                        {card.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="stitch-keepsake-panel">
                  <div className="stitch-row">
                    <button type="button" className="stitch-action stitch-keepsake-btn" onClick={handleSaveKeepsake}>
                      <Camera size={16} aria-hidden="true" />
                      <span>{keepsakeFlash ? copy.keepsakeRewardToast(KEEPSAKE_REWARD_COINS) : copy.saveKeepsake}</span>
                    </button>
                    <button
                      type="button"
                      className="stitch-keepsake-share-btn"
                      onClick={() => void handleShareSnapshot(buildCurrentSnapshot())}
                    >
                      <Share2 size={15} aria-hidden="true" />
                      <span>{copy.shareKeepsake}</span>
                    </button>
                  </div>
                  {keepsakeNotice && (
                    <p
                      className={`stitch-keepsake-notice${keepsakeStorageError ? ' is-error' : ''}`}
                      role={keepsakeStorageError ? 'alert' : 'status'}
                    >
                      {keepsakeNotice}
                    </p>
                  )}
                  {free && keepsakes.length > 0 && (
                    <div className="stitch-keepsakes">
                      <span className="stitch-keepsakes-label">{copy.keepsakesTitle} ({keepsakes.length})</span>
                      <div className="stitch-keepsake-grid">
                        {keepsakes.map((item) => (
                          <div key={item.id} className="stitch-keepsake-card">
                            <button
                              type="button"
                              className="stitch-keepsake-open"
                              aria-label={`${copy.reopenKeepsake}: ${nameOfBase(item.baseId)}`}
                              title={copy.reopenKeepsake}
                              onClick={() => handleReopenKeepsake(item)}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={item.dataUrl} alt={nameOfBase(item.baseId)} />
                              <span className="stitch-keepsake-reopen-badge" aria-hidden="true">
                                <RotateCcw size={11} />
                              </span>
                            </button>
                            <button
                              type="button"
                              className="stitch-keepsake-share-mini"
                              aria-label={`${copy.shareKeepsake}: ${nameOfBase(item.baseId)}`}
                              title={copy.shareKeepsake}
                              onClick={() => void handleShareSnapshot(snapshotFromKeepsake(item))}
                            >
                              <Share2 size={11} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="stitch-keepsake-del"
                              aria-label={`${copy.deleteKeepsake}: ${nameOfBase(item.baseId)}`}
                              onClick={() => setKeepsakes(deleteStudioKeepsake(item.id))}
                            >
                              <Trash2 size={12} aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {heritageCard}
              </div>
            )}
          </fieldset>
        </div>
      )}

      <nav className="studio-dock" aria-label={wardrobeUi.heading}>
        {dockItems.map(({ id, label, icon: Icon }) => {
          const active = activeDock === id;
          return (
            <button
              key={id}
              type="button"
              className={`studio-dock-btn${active ? ' is-active' : ''}`}
              aria-pressed={active}
              data-dock={id}
              onClick={() => toggleDock(id)}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {shopModal}
      <StudioCodexModal
        open={codexOpen}
        lang={lang}
        activeFestival={festival}
        onSelectFestival={handleSelectFestival}
        onApplyDyeRecipe={free ? handleApplyDyeRecipe : undefined}
        onClose={() => setCodexOpen(false)}
      />
    </section>
  );
}
