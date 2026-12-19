'use client';

/**
 * Step-aware Tactile Craft Controls Tray (`>=48px` touch targets, 0 emojis, WCAG AA+).
 * Supports Guided Guest Orders (Steps 1–4), Free Clay Atelier, and Stage Express mode.
 */
import { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Crown,
  Dices,
  Download,
  Heart,
  MessageCircle,
  Palette,
  Scissors,
  Send,
  Shapes,
  Smile,
  Sparkles,
  Star,
  Undo2,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  CLAY_FACES,
  CULTURAL_ACCESSORIES,
  FOLK_BASES,
  ULIS_LANGUAGES,
} from '@/atelier/data/atelierCatalog';
import type {
  GuestOrder,
  HandoverEvaluation,
  PolitenessOption,
} from '@/atelier/data/guestOrders';
import { getAtelierCopy, type Locale } from '@/atelier/data/i18n';
import type {
  AccessoryId,
  AtelierLangId,
  FaceId,
  FigurineDNA,
  FolkBaseId,
  PolitenessTier,
} from '@/atelier/engine/figurineDna';
import {
  getPigmentMeta,
  mixPigments,
  XUAN_LA_PIGMENTS,
  type PigmentId,
} from '@/atelier/engine/pigmentRecipes';
import { playClaySnap } from '@/atelier/engine/folkAudio';
import { playButtonPress, playTileTap } from '@/lib/audioFeedback';
import { speakInLanguage } from '@/lib/speech';
import { cn } from '@/lib/utils';

export type AtelierMode = 'orders' | 'free' | 'stage-express';
export type SculptTab = 'color' | 'shape' | 'face' | 'acc' | 'comb';

interface CraftControlsTrayProps {
  mode: AtelierMode;
  step: 1 | 2 | 3 | 4;
  locale: Locale;
  dna: FigurineDNA;
  order: GuestOrder;
  sculptTab: SculptTab;
  handoverEval: HandoverEvaluation | null;
  oopsTick?: number;
  stagePlanted: boolean;
  stageSubmitting: boolean;
  onSelectPigment: (pigment: PigmentId) => void;
  onSelectBase: (baseId: FolkBaseId) => void;
  onSelectFace: (faceId: FaceId) => void;
  onSelectAccessory: (accId: AccessoryId) => void;
  onSelectLang: (lang: AtelierLangId) => void;
  onChangeSquash: (squash: number) => void;
  onChangeSculptTab: (tab: SculptTab) => void;
  onAutoCarve: () => void;
  onUndoGroove: () => void;
  onAdvanceStep: (nextStep: 1 | 2 | 3 | 4) => void;
  onPickHandoverTier: (tier: PolitenessTier) => void;
  onNextGuest: () => void;
  onOpenPostcard: () => void;
  onRandomizeFree: () => void;
  onPlantToStage: () => void;
  onResetStageExpress: () => void;
}

/** Deterministic per-order shuffle so the right politeness bubble isn't always in the same slot. */
function orderedPolitenessOptions(order: GuestOrder): PolitenessOption[] {
  const hash = order.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const opts = [...order.politenessOptions];
  const shift = hash % 3;
  return [opts[shift], opts[(shift + 1) % 3], opts[(shift + 2) % 3]];
}

export function CraftControlsTray({
  mode,
  step,
  locale,
  dna,
  order,
  sculptTab,
  handoverEval,
  oopsTick = 0,
  stagePlanted,
  stageSubmitting,
  onSelectPigment,
  onSelectBase,
  onSelectFace,
  onSelectAccessory,
  onSelectLang,
  onChangeSquash,
  onChangeSculptTab,
  onAutoCarve,
  onUndoGroove,
  onAdvanceStep,
  onPickHandoverTier,
  onNextGuest,
  onOpenPostcard,
  onRandomizeFree,
  onPlantToStage,
  onResetStageExpress,
}: CraftControlsTrayProps) {
  const copy = getAtelierCopy(locale);
  const blend = mixPigments(dna.p1, dna.p2, 1);
  const p1Meta = getPigmentMeta(dna.p1);
  const p2Meta = getPigmentMeta(dna.p2);

  const shuffledOptions = useMemo(() => orderedPolitenessOptions(order), [order]);

  const handleTabSwitch = (nextTab: SculptTab) => {
    playTileTap();
    onChangeSculptTab(nextTab);
  };

  /* -------------------- STAGE EXPRESS PLANTED CONFIRMATION -------------------- */
  if (mode === 'stage-express' && stagePlanted) {
    return (
      <div className="bento-card flex flex-col justify-between gap-3 p-3.5 sm:p-4">
        <div className="space-y-2 text-center">
          <div className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669]">
            <Award className="size-6" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-lg font-bold text-[#0F172A]">
            {copy.stagePlantedTitle}
          </h2>
          <p className="text-xs text-[#475569]">{copy.stagePlantedSub}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              playButtonPress();
              onOpenPostcard();
            }}
            className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#1D4ED8] border-b-[#1E40AF] bg-white px-3 text-xs font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
          >
            <Download className="size-4 shrink-0" aria-hidden="true" />
            <span>{copy.freeSavePostcard}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playButtonPress();
              onResetStageExpress();
            }}
            className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-[#E11D48] px-3 text-xs font-bold text-white hover:bg-[#BE123C]"
          >
            <Sparkles className="size-4 shrink-0" aria-hidden="true" />
            <span>{copy.stagePlantAnother}</span>
          </button>
        </div>
      </div>
    );
  }

  /* --------------------------- STEP 1: MEET GUEST --------------------------- */
  if (mode === 'orders' && step === 1) {
    return (
      <div className="bento-card flex flex-col justify-between gap-3 p-3.5 sm:p-4">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E11D48]/25 bg-[#FFF1F2] px-2.5 py-0.5 text-[11px] font-bold text-[#E11D48]">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>{copy.step1Title}</span>
          </div>

          <div className="rounded-xl border border-[#E2DFD5] bg-[#FAF8F2] p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  {locale === 'vi' ? 'Từ vựng làng nghề Folk Clay' : 'Vietnamese Craft Vocabulary'}
                </p>
                <p className="mt-0.5 font-serif text-base font-bold text-[#0F172A]">
                  {order.viCraftWord}
                </p>
                <p className="text-xs text-[#475569]">{order.viCraftMeaningEn}</p>
              </div>
              <button
                type="button"
                onClick={() => speakInLanguage(order.viCraftWord, 'vi', 0.94, { role: 'peer' })}
                title={copy.listenViBtn}
                aria-label={copy.listenViBtn}
                className="tactile-btn min-h-12 min-w-12 shrink-0 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-white text-[#E11D48] hover:border-[#E11D48]"
              >
                <Volume2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playButtonPress();
            onAdvanceStep(2);
          }}
          className="tactile-btn min-h-12 w-full gap-2 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-[#E11D48] px-4 text-sm font-bold text-white hover:bg-[#BE123C]"
        >
          <Palette className="size-4" aria-hidden="true" />
          <span>{copy.step1Cta}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  /* ------------------------- STEP 2: PIGMENT MIXING ------------------------- */
  if (mode === 'orders' && step === 2) {
    const canContinue = dna.mix >= 55;
    return (
      <div className="bento-card flex flex-col justify-between gap-2.5 p-3 sm:p-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#0F172A]">{copy.pigmentPick2}</p>
            <div className="inline-flex items-center gap-1 rounded-full border border-[#E2DFD5] bg-[#FAF8F2] px-2 py-0.5 text-[11px] font-semibold">
              <span
                className="size-3 rounded-full border border-black/15"
                style={{ backgroundColor: p1Meta.hex }}
              />
              <span className="text-[#64748B]">+</span>
              <span
                className="size-3 rounded-full border border-black/15"
                style={{ backgroundColor: p2Meta.hex }}
              />
              <span className="text-[#64748B]">→</span>
              <span
                className="size-3 rounded-full border border-black/15"
                style={{ backgroundColor: blend.hex }}
              />
            </div>
          </div>

          {/* 5 Authentic Folk Clay Natural Pigment Orbs (>= 48px touch targets) */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {XUAN_LA_PIGMENTS.map((pig) => {
              const isP1 = dna.p1 === pig.id;
              const isP2 = dna.p2 === pig.id;
              const isSelected = isP1 || isP2;
              const isTarget =
                order.targetP1 === pig.id || order.targetP2 === pig.id;
              return (
                <button
                  key={pig.id}
                  type="button"
                  onClick={() => {
                    playTileTap();
                    onSelectPigment(pig.id);
                  }}
                  aria-pressed={isSelected}
                  className={cn(
                    'tactile-tile relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl p-1.5 text-center',
                    isSelected
                      ? 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#EFF6FF]'
                      : 'border-[#E2DFD5] border-b-[#CBD5E1]',
                  )}
                >
                  {isTarget && (
                    <span
                      title={copy.ticketLabel}
                      className="absolute right-1 top-1 size-2 rounded-full bg-[#E11D48]"
                    />
                  )}
                  <span
                    className="size-7 rounded-full border border-black/15 shadow-inner sm:size-8"
                    style={{
                      background: `radial-gradient(circle at 32% 30%, ${pig.highlightHex}, ${pig.hex} 62%, ${pig.shadowHex})`,
                    }}
                  />
                  <span className="line-clamp-1 text-[10px] font-bold text-[#0F172A]">
                    {locale === 'vi' ? pig.shortVi : pig.shortEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playButtonPress();
            onAdvanceStep(3);
          }}
          className={cn(
            'tactile-btn min-h-12 w-full gap-2 rounded-xl px-4 text-sm font-bold text-white',
            canContinue
              ? 'border-[#059669] border-b-[#065F46] bg-[#059669] hover:bg-[#047857]'
              : 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#1D4ED8] hover:bg-[#1E40AF]',
          )}
        >
          <span>{copy.step2NextCta}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  /* ---------------------- STEP 4: POLITENESS HANDOVER ----------------------- */
  if (mode === 'orders' && step === 4) {
    const succeeded = handoverEval?.registerMatched === true;
    return (
      <div className="bento-card flex min-h-0 flex-col justify-between gap-2.5 overflow-y-auto p-3 sm:p-4">
        {succeeded && handoverEval ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3">
              <div>
                <p className="font-serif text-base font-bold text-[#065F46]">
                  {copy.step4SuccessTitle}
                </p>
                <p className="mt-0.5 text-xs text-[#047857]">
                  {locale === 'vi' ? handoverEval.hintVi : handoverEval.hintEn}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-0.5" aria-label={`${handoverEval.stars}/3 stars`}>
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={cn(
                      'size-5',
                      idx <= handoverEval.stars
                        ? 'fill-[#EAB308] text-[#CA8A04]'
                        : 'text-[#CBD5E1]',
                    )}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>

            {/* Cultural insight card */}
            <div className="rounded-xl border border-[#E2DFD5] bg-[#FAF8F2] p-2.5 text-xs text-[#334155]">
              <p className="font-bold text-[#1D4ED8]">
                {locale === 'vi' ? 'Góc Văn Hóa Festival' : 'Festival Cultural Note'}
              </p>
              <p className="mt-0.5 leading-relaxed">
                {locale === 'vi' ? order.culturalTipVi : order.culturalTipEn}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  playButtonPress();
                  onOpenPostcard();
                }}
                className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#1D4ED8] border-b-[#1E40AF] bg-white px-3 text-xs font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
              >
                <Download className="size-4 shrink-0" aria-hidden="true" />
                <span>{copy.step4SavePostcard}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playButtonPress();
                  onNextGuest();
                }}
                className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-[#E11D48] px-3 text-xs font-bold text-white hover:bg-[#BE123C]"
              >
                <span>{copy.step4NextGuest}</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div>
              <p className="text-xs font-bold text-[#0F172A]">{copy.step4Title}</p>
              <p className="text-[11px] text-[#475569]">{copy.step4Hint}</p>
            </div>

            {handoverEval && !handoverEval.registerMatched && (
              <div
                key={`retry-${oopsTick}`}
                role="status"
                className="animate-shake rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]"
              >
                <span className="font-bold">{copy.step4RetryBanner} </span>
                <span>{locale === 'vi' ? handoverEval.hintVi : handoverEval.hintEn}</span>
              </div>
            )}

            <div className="space-y-1.5">
              {shuffledOptions.map((opt) => (
                <div
                  key={opt.tier}
                  className="flex items-stretch gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onPickHandoverTier(opt.tier)}
                    className="tactile-tile flex min-h-12 flex-1 flex-col items-start justify-center rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] px-3 py-2 text-left hover:border-[#1D4ED8]"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F172A] sm:text-sm">
                        {opt.native}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F7F5EE] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                        {opt.tier === 'blunt' && <Zap className="size-3 text-[#D97706]" />}
                        {opt.tier === 'friendly' && <Heart className="size-3 text-[#059669]" />}
                        {opt.tier === 'respectful' && <Crown className="size-3 text-[#1D4ED8]" />}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#1D4ED8]">
                      {opt.romanization}
                    </span>
                    <span className="text-[11px] text-[#475569]">
                      {locale === 'vi' ? opt.glossVi : opt.glossEn}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      speakInLanguage(opt.native, order.lang, 0.94, { role: order.role })
                    }
                    aria-label={`${copy.listenBtn}: ${opt.native}`}
                    className="tactile-btn min-h-12 min-w-11 shrink-0 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-[#FAF8F2] text-[#1D4ED8] hover:border-[#1D4ED8]"
                  >
                    <Volume2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ----------- STEP 3 / FREE CLAY ATELIER / STAGE EXPRESS SCULPTING ----------- */
  const tabs: Array<{ id: SculptTab; label: string; icon: typeof Shapes }> =
    mode === 'orders'
      ? [
          { id: 'shape', label: copy.step3TabShape, icon: Shapes },
          { id: 'face', label: copy.step3TabFace, icon: Smile },
          { id: 'acc', label: copy.step3TabAcc, icon: Crown },
          { id: 'comb', label: copy.step3TabComb, icon: Scissors },
        ]
      : [
          { id: 'color', label: locale === 'vi' ? 'Màu' : 'Dye', icon: Palette },
          { id: 'shape', label: copy.step3TabShape, icon: Shapes },
          { id: 'face', label: copy.step3TabFace, icon: Smile },
          { id: 'acc', label: copy.step3TabAcc, icon: Crown },
          { id: 'comb', label: copy.step3TabComb, icon: Scissors },
        ];

  const activeSculptTab: SculptTab =
    mode === 'orders' && sculptTab === 'color' ? 'shape' : sculptTab;

  return (
    <div className="bento-card flex min-h-0 flex-col justify-between gap-2.5 p-3 sm:p-4">
      <div className="space-y-2.5">
        {/* Language sector selector in Free Atelier & Stage Express (clean 3x2 grid — zero clipped labels) */}
        {mode !== 'orders' && (
          <div className="grid grid-cols-3 gap-1">
            {ULIS_LANGUAGES.map((l) => {
              const active = dna.lang === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    playTileTap();
                    onSelectLang(l.id);
                  }}
                  className={cn(
                    'flex min-h-8 cursor-pointer items-center justify-center rounded-xl border px-1.5 text-[11px] font-bold transition-colors',
                    active
                      ? 'border-transparent text-white shadow-xs'
                      : 'border-[#E2DFD5] bg-[#FAF8F2] text-[#475569] hover:border-[#94A3B8]',
                  )}
                  style={active ? { backgroundColor: l.accentHex } : undefined}
                >
                  <span className="truncate">
                    {l.code} · {l.nativeName}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Tool category tabs (stacked icon+label on tight <sm phones when 5 tabs so zero labels truncate) */}
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = activeSculptTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleTabSwitch(id)}
                className={cn(
                  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-1 font-bold transition-colors',
                  tabs.length >= 5
                    ? 'flex-col gap-0.5 py-1 text-[10px] leading-tight sm:flex-row sm:gap-1 sm:px-1.5 sm:text-xs'
                    : 'gap-1 text-xs',
                  active
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-[#E2DFD5] bg-[#FAF8F2] text-[#475569] hover:text-[#0F172A]',
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tool Panel */}
        {activeSculptTab === 'color' && (
          <div className="grid grid-cols-5 gap-1.5">
            {XUAN_LA_PIGMENTS.map((pig) => {
              const active = dna.p1 === pig.id || dna.p2 === pig.id;
              return (
                <button
                  key={pig.id}
                  type="button"
                  onClick={() => {
                    playTileTap();
                    onSelectPigment(pig.id);
                  }}
                  className={cn(
                    'tactile-tile flex min-h-13 flex-col items-center justify-center gap-1 rounded-xl p-1.5',
                    active
                      ? 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#EFF6FF]'
                      : 'border-[#E2DFD5] border-b-[#CBD5E1]',
                  )}
                >
                  <span
                    className="size-7 rounded-full border border-black/15"
                    style={{
                      background: `radial-gradient(circle at 32% 30%, ${pig.highlightHex}, ${pig.hex} 62%, ${pig.shadowHex})`,
                    }}
                  />
                  <span className="line-clamp-1 text-[10px] font-bold text-[#0F172A]">
                    {locale === 'vi' ? pig.shortVi : pig.shortEn}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {activeSculptTab === 'shape' && (
          <div className="grid grid-cols-3 gap-1.5">
            {FOLK_BASES.map((base) => {
              const active = dna.baseId === base.id;
              const isTarget = mode === 'orders' && order.targetBaseId === base.id;
              return (
                <button
                  key={base.id}
                  type="button"
                  onClick={() => {
                    playClaySnap();
                    onSelectBase(base.id);
                  }}
                  className={cn(
                    'tactile-tile relative flex min-h-12 items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold',
                    active
                      ? 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#E2DFD5] border-b-[#CBD5E1] text-[#0F172A]',
                  )}
                >
                  {isTarget && (
                    <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#E11D48]" />
                  )}
                  <span className="truncate">
                    {locale === 'vi' ? base.nameVi : base.nameEn}
                  </span>
                  {active && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        {activeSculptTab === 'face' && (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {CLAY_FACES.map((face) => {
              const active = dna.faceId === face.id;
              return (
                <button
                  key={face.id}
                  type="button"
                  onClick={() => {
                    playClaySnap();
                    onSelectFace(face.id);
                  }}
                  className={cn(
                    'tactile-tile flex min-h-12 items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold',
                    active
                      ? 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#E2DFD5] border-b-[#CBD5E1] text-[#0F172A]',
                  )}
                >
                  <span>{locale === 'vi' ? face.nameVi : face.nameEn}</span>
                </button>
              );
            })}
          </div>
        )}

        {activeSculptTab === 'acc' && (
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {CULTURAL_ACCESSORIES.map((acc) => {
              const active = dna.accId === acc.id;
              const isTarget = mode === 'orders' && order.targetAccId === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    playClaySnap();
                    onSelectAccessory(acc.id);
                  }}
                  className={cn(
                    'tactile-tile relative flex min-h-12 flex-col items-center justify-center rounded-xl px-1.5 py-1 text-center',
                    active
                      ? 'border-[#1D4ED8] border-b-[#1E40AF] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#E2DFD5] border-b-[#CBD5E1] text-[#0F172A]',
                  )}
                >
                  {isTarget && (
                    <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#E11D48]" />
                  )}
                  <span className="line-clamp-1 text-[11px] font-bold">
                    {locale === 'vi' ? acc.nameVi : acc.nameEn}
                  </span>
                  <span className="text-[9px] text-[#64748B]">
                    {locale === 'vi' ? acc.cultureVi : acc.cultureEn}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {activeSculptTab === 'comb' && (
          <div className="space-y-2.5 rounded-xl border border-[#E2DFD5] bg-[#FAF8F2] p-2.5">
            <label className="flex items-center justify-between gap-3 text-xs font-bold text-[#0F172A]">
              <span>{copy.step3WidthLabel}</span>
              <input
                type="range"
                min={-30}
                max={30}
                step={2}
                value={dna.squash}
                onChange={(e) => onChangeSquash(Number(e.target.value))}
                className="eq-volume-range h-2 w-36 accent-[#1D4ED8]"
              />
            </label>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onAutoCarve}
                className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#1D4ED8] border-b-[#1E40AF] bg-white px-2.5 text-xs font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
              >
                <Wand2 className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.step3AutoCarve}</span>
              </button>
              <button
                type="button"
                disabled={dna.grooves.length === 0}
                onClick={() => {
                  playTileTap();
                  onUndoGroove();
                }}
                className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-2.5 text-xs font-bold text-[#475569] hover:text-[#0F172A]"
              >
                <Undo2 className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {copy.step3UndoGroove} ({dna.grooves.length}/6)
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Primary Action Row */}
      {mode === 'orders' && (
        <button
          type="button"
          onClick={() => {
            playButtonPress();
            onAdvanceStep(4);
          }}
          className="tactile-btn min-h-12 w-full gap-2 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-[#E11D48] px-4 text-sm font-bold text-white hover:bg-[#BE123C]"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          <span>{copy.step3NextCta}</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      )}

      {mode === 'free' && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              playButtonPress();
              onRandomizeFree();
            }}
            className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
          >
            <Dices className="size-4 shrink-0" aria-hidden="true" />
            <span>{copy.freeRandomize}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playButtonPress();
              onOpenPostcard();
            }}
            className="tactile-btn min-h-12 gap-1.5 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-[#E11D48] px-3 text-xs font-bold text-white hover:bg-[#BE123C]"
          >
            <Download className="size-4 shrink-0" aria-hidden="true" />
            <span>{copy.freeSavePostcard}</span>
          </button>
        </div>
      )}

      {mode === 'stage-express' && (
        <button
          type="button"
          disabled={stageSubmitting}
          onClick={() => {
            playButtonPress();
            onPlantToStage();
          }}
          className="tactile-btn min-h-12 w-full gap-2 rounded-xl border-[#E11D48] border-b-[#9F1239] bg-[#E11D48] px-4 text-sm font-bold text-white hover:bg-[#BE123C]"
        >
          <Send className="size-4" aria-hidden="true" />
          <span>{copy.stagePlantBtn}</span>
        </button>
      )}
    </div>
  );
}
