/**
 * Pure In-Game Coin Economy & Unlockable Studio Shop Engine.
 *
 * Framework-free and SSR-safe — manages Studio coins, challenge streaks,
 * deterministic Daily Mystery order selection, and unlockable World Figurines,
 * Cultural Headwear, and Special Studio Finishes persisted in localStorage.
 */
import {
  STUDIO_ACCESSORIES,
  STUDIO_FIGURINES,
  type StudioAccessoryId,
  type StudioBaseId,
} from './worldCatalog';

export const STUDIO_ECONOMY_STORAGE_KEY = 'tohe_studio_economy_v1';
export const STARTER_COINS = 120;
export const KEEPSAKE_REWARD_COINS = 15;
export const DAILY_MYSTERY_BONUS_COINS = 35;

export const STUDIO_FINISH_IDS = [
  'lotus_glaze',
  'festival_gold',
  'celadon_porcelain',
  'lacquer_vermilion',
] as const;
export type StudioFinishId = (typeof STUDIO_FINISH_IDS)[number];

export interface StudioFinishMeta {
  id: StudioFinishId;
  nameVi: string;
  nameEn: string;
  cultureVi: string;
  cultureEn: string;
  descVi: string;
  descEn: string;
  price: number;
}

export const STUDIO_FINISHES: readonly StudioFinishMeta[] = [
  {
    id: 'lotus_glaze',
    nameVi: 'Men Gốm Hoa Sen',
    nameEn: 'Lotus Ceramic Glaze',
    cultureVi: 'Bát Tràng · Việt Nam',
    cultureEn: 'Bát Tràng · Vietnam',
    descVi: 'Lớp men bóng thanh khiết giúp tượng Tò He bắt sáng lung linh dưới ánh đèn.',
    descEn: 'Lustrous translucent ceramic sheen that catches studio highlights cleanly.',
    price: 40,
  },
  {
    id: 'festival_gold',
    nameVi: 'Ánh Vàng Đêm Hội',
    nameEn: 'Golden Festival Sheen',
    cultureVi: 'Lễ Hội · Việt Nam',
    cultureEn: 'Folk Festival · Vietnam',
    descVi: 'Kết hợp ánh sáng giờ vàng rực rỡ và lớp phủ bóng lễ hội truyền thống.',
    descEn: 'Combines warm golden-hour studio lighting with festive glossy clay sheen.',
    price: 60,
  },
  {
    id: 'celadon_porcelain',
    nameVi: 'Men Ngọc Lý–Trần',
    nameEn: 'Celadon Jade Porcelain',
    cultureVi: 'Gốm Men Ngọc · Việt Nam',
    cultureEn: 'Lý–Trần Celadon · Vietnam',
    descVi: 'Sắc men ngọc trong trẻo mô phỏng gốm Lý–Trần, tôn rõ từng đường nặn tinh xảo.',
    descEn: 'Translucent jade-celadon porcelain coat inspired by Lý–Trần ceramics.',
    price: 50,
  },
  {
    id: 'lacquer_vermilion',
    nameVi: 'Sơn Mài Son Thếp',
    nameEn: 'Vermilion Lacquer Gloss',
    cultureVi: 'Sơn Mài Hạ Thái · Việt Nam',
    cultureEn: 'Hạ Thái Lacquer · Vietnam',
    descVi: 'Độ bóng gương sâu thẳm ánh son vàng truyền thống, tạo chiều sâu trưng bày bảo tàng.',
    descEn: 'Deep mirror-gloss vermilion lacquer sheen with warm gilded studio reflections.',
    price: 75,
  },
] as const;

export type ShopItemKind = 'base' | 'accessory' | 'finish';

export interface StudioEconomyState {
  coins: number;
  streak: number;
  bestStreak: number;
  completedOrders: number;
  orderCursor: number;
  unlockedBases: string[];
  unlockedAccessories: string[];
  unlockedFinishes: string[];
  dailyMysteryClaimedDate: string | null;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface OrderRewardBreakdown {
  base: number;
  streakBonus: number;
  dailyBonus: number;
  total: number;
}

export interface PurchaseResult {
  ok: boolean;
  reason?: 'already_owned' | 'insufficient_coins' | 'invalid_item';
  spent: number;
  state: StudioEconomyState;
}

export function createDefaultStudioEconomy(): StudioEconomyState {
  return {
    coins: STARTER_COINS,
    streak: 0,
    bestStreak: 0,
    completedOrders: 0,
    orderCursor: 0,
    unlockedBases: [],
    unlockedAccessories: [],
    unlockedFinishes: [],
    dailyMysteryClaimedDate: null,
  };
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();
  for (const entry of value) {
    if (typeof entry === 'string' && entry.trim().length > 0) {
      unique.add(entry);
    }
  }
  return Array.from(unique);
}

function sanitizeNonNegInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return Math.floor(value);
}

export function loadStudioEconomy(storage: StorageLike | null = getDefaultStorage()): StudioEconomyState {
  if (!storage) return createDefaultStudioEconomy();
  try {
    const raw = storage.getItem(STUDIO_ECONOMY_STORAGE_KEY);
    if (!raw) return createDefaultStudioEconomy();
    const parsed = JSON.parse(raw) as Partial<StudioEconomyState> | null;
    if (!parsed || typeof parsed !== 'object') return createDefaultStudioEconomy();
    return {
      coins: sanitizeNonNegInt(parsed.coins, STARTER_COINS),
      streak: sanitizeNonNegInt(parsed.streak, 0),
      bestStreak: sanitizeNonNegInt(parsed.bestStreak, 0),
      completedOrders: sanitizeNonNegInt(parsed.completedOrders, 0),
      orderCursor: sanitizeNonNegInt(parsed.orderCursor, 0),
      unlockedBases: sanitizeStringArray(parsed.unlockedBases),
      unlockedAccessories: sanitizeStringArray(parsed.unlockedAccessories),
      unlockedFinishes: sanitizeStringArray(parsed.unlockedFinishes),
      dailyMysteryClaimedDate:
        typeof parsed.dailyMysteryClaimedDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.dailyMysteryClaimedDate)
          ? parsed.dailyMysteryClaimedDate
          : null,
    };
  } catch {
    return createDefaultStudioEconomy();
  }
}

export function saveStudioEconomy(
  state: StudioEconomyState,
  storage: StorageLike | null = getDefaultStorage(),
): StudioEconomyState {
  if (storage) {
    try {
      storage.setItem(STUDIO_ECONOMY_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private-mode errors gracefully.
    }
  }
  return state;
}

export function getShopItemPrice(kind: ShopItemKind, id: string): number | null {
  if (kind === 'base') {
    const item = STUDIO_FIGURINES.find((f) => f.id === (id as StudioBaseId));
    return item ? item.price : null;
  }
  if (kind === 'accessory') {
    const item = STUDIO_ACCESSORIES.find((a) => a.id === (id as StudioAccessoryId));
    return item ? item.price : null;
  }
  const finish = STUDIO_FINISHES.find((f) => f.id === (id as StudioFinishId));
  return finish ? finish.price : null;
}

export function isItemUnlocked(
  state: StudioEconomyState,
  kind: ShopItemKind,
  id: string,
): boolean {
  const price = getShopItemPrice(kind, id);
  if (price === 0) return true;
  if (price === null) return false;
  if (kind === 'base') return state.unlockedBases.includes(id);
  if (kind === 'accessory') return state.unlockedAccessories.includes(id);
  return state.unlockedFinishes.includes(id);
}

export function purchaseShopItem(
  state: StudioEconomyState,
  kind: ShopItemKind,
  id: string,
  priceOverride?: number,
): PurchaseResult {
  const catalogPrice = getShopItemPrice(kind, id);
  const price = priceOverride ?? catalogPrice;
  if (price === null || !Number.isFinite(price) || price < 0) {
    return { ok: false, reason: 'invalid_item', spent: 0, state };
  }
  if (isItemUnlocked(state, kind, id)) {
    return { ok: false, reason: 'already_owned', spent: 0, state };
  }
  if (state.coins < price) {
    return { ok: false, reason: 'insufficient_coins', spent: 0, state };
  }
  const next: StudioEconomyState = {
    ...state,
    coins: state.coins - price,
    unlockedBases: kind === 'base' ? [...state.unlockedBases, id] : state.unlockedBases,
    unlockedAccessories:
      kind === 'accessory' ? [...state.unlockedAccessories, id] : state.unlockedAccessories,
    unlockedFinishes: kind === 'finish' ? [...state.unlockedFinishes, id] : state.unlockedFinishes,
  };
  return { ok: true, spent: price, state: next };
}

export function getTodayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isDailyMysteryAvailable(
  state: StudioEconomyState,
  todayIso: string = getTodayIsoDate(),
): boolean {
  return state.dailyMysteryClaimedDate !== todayIso;
}

export function getDailyMysteryOrderIndex(todayIso: string, totalOrders: number): number {
  if (totalOrders <= 0) return 0;
  let hash = 0;
  for (let i = 0; i < todayIso.length; i += 1) {
    hash = (hash * 31 + todayIso.charCodeAt(i)) >>> 0;
  }
  return hash % totalOrders;
}

export function calculateOrderReward(input: {
  stars: number;
  streak: number;
  isDailyMystery: boolean;
}): OrderRewardBreakdown {
  const base = input.stars >= 3 ? 55 : input.stars === 2 ? 35 : input.stars === 1 ? 20 : 5;
  const streakBonus =
    input.stars >= 2 ? Math.min(40, Math.max(0, Math.floor(input.streak)) * 10) : 0;
  const dailyBonus = input.isDailyMystery && input.stars >= 1 ? DAILY_MYSTERY_BONUS_COINS : 0;
  return {
    base,
    streakBonus,
    dailyBonus,
    total: base + streakBonus + dailyBonus,
  };
}

export function calculateKeepsakeReward(): number {
  return KEEPSAKE_REWARD_COINS;
}

export function recordOrderCompletion(
  state: StudioEconomyState,
  stars: number,
  isDailyMystery: boolean,
  todayIso: string = getTodayIsoDate(),
): { state: StudioEconomyState; reward: OrderRewardBreakdown } {
  const canClaimDaily = isDailyMystery && isDailyMysteryAvailable(state, todayIso);
  const reward = calculateOrderReward({
    stars,
    streak: state.streak,
    isDailyMystery: canClaimDaily,
  });
  const nextStreak = stars >= 2 ? state.streak + 1 : 0;
  const nextState: StudioEconomyState = {
    ...state,
    coins: state.coins + reward.total,
    streak: nextStreak,
    bestStreak: Math.max(state.bestStreak, nextStreak),
    completedOrders: state.completedOrders + 1,
    orderCursor: isDailyMystery ? state.orderCursor : state.orderCursor + 1,
    dailyMysteryClaimedDate: canClaimDaily ? todayIso : state.dailyMysteryClaimedDate,
  };
  return { state: nextState, reward };
}

export function recordKeepsakeReward(
  state: StudioEconomyState,
): { state: StudioEconomyState; earned: number } {
  const earned = calculateKeepsakeReward();
  return {
    earned,
    state: {
      ...state,
      coins: state.coins + earned,
    },
  };
}

export function applyBonusCoins(
  state: StudioEconomyState,
  bonusCoins: number,
): StudioEconomyState {
  if (!Number.isFinite(bonusCoins) || bonusCoins <= 0) return state;
  return {
    ...state,
    coins: state.coins + Math.floor(bonusCoins),
  };
}
