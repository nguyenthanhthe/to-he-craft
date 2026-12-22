'use client';

/**
 * Multilingual Guest Order Header with zero-emoji custom vector Guest Portraits
 * (authentic country-inspired attire collars/accents across all 6 Festival languages +
 * 3 reactive gameplay moods: listening, oops, celebrating), Peer/Elder role badge,
 * native TTS + Romanization + VI/EN gloss, and Pinned Mini Visual Order Ticket.
 */
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Smile,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { GuestOrder } from '@/atelier/data/guestOrders';
import {
  getAccessoryMeta,
  getFolkBaseMeta,
  getUlisLangMeta,
} from '@/atelier/data/atelierCatalog';
import { getAtelierCopy, type Locale } from '@/atelier/data/i18n';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { getRecipeKey, mixPigments } from '@/atelier/engine/pigmentRecipes';
import { speakInLanguage } from '@/lib/speech';
import { cn } from '@/lib/utils';

export type GuestPortraitMood = 'listening' | 'oops' | 'celebrating';

interface GuestOrderHeaderProps {
  order: GuestOrder;
  dna: FigurineDNA;
  locale: Locale;
  celebrating: boolean;
  mood?: GuestPortraitMood;
  oopsTick?: number;
  compact?: boolean;
}

/**
 * Expressive custom vector guest portrait (0 emojis) featuring authentic attire collars
 * across all 6 Festival languages (EN collegiate scarf, KR Hanbok jeogori bow, JP Haori/Kimono lapel,
 * FR Parisian beret/scarf, CN Tang-suit mandarin collar, RU fur collar/ushanka)
 * plus distinct elder silver buns & round glasses and 3 reactive moods.
 */
export function GuestPortraitSvg({
  order,
  mood = 'listening',
  sizeClassName = 'size-12 sm:size-14',
}: {
  order: GuestOrder;
  mood?: GuestPortraitMood;
  sizeClassName?: string;
}) {
  const { skinHex, hairHex, shirtHex, glasses, hatKind } = order.portrait;
  const langMeta = getUlisLangMeta(order.lang);
  const isElder = order.role === 'elder';
  const isCelebrating = mood === 'celebrating';
  const isOops = mood === 'oops';

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn(
        'shrink-0 rounded-2xl border border-[#DFD8C8] shadow-2xs',
        isOops && 'animate-shake',
        sizeClassName,
      )}
      style={{ backgroundColor: langMeta.softBgHex }}
      aria-hidden="true"
    >
      {/* Subtle warm heritage backdrop circle */}
      <circle cx="32" cy="34" r="24" fill="#FFFDF8" opacity="0.72" />

      {/* Back hair / elder silver chignon bun + Japanese kanzashi pin */}
      {hatKind === 'bun' && (
        <g>
          <circle cx="32" cy="11.5" r="7.5" fill={hairHex} />
          <path
            d="M27 10.5 Q32 7.5 37 10.5"
            fill="none"
            stroke="rgba(255,255,255,0.38)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {order.lang === 'jp' && (
            <g>
              <line x1="23.5" y1="12.5" x2="40.5" y2="9.5" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="40.8" cy="9.4" r="2.2" fill="#E11D48" />
            </g>
          )}
          {order.lang === 'fr' && (
            <path d="M26 15.5 Q32 13 38 15.5" fill="none" stroke="#E11D48" strokeWidth="1.8" strokeLinecap="round" />
          )}
        </g>
      )}

      {/* Long side hair for female peer/elder silhouettes */}
      {(order.id === 'kr-peer-minji' || order.id === 'fr-peer-chloe') && (
        <path
          d="M16 30 C15 44 17 52 21 54 L43 54 C47 52 49 44 48 30 Z"
          fill={hairHex}
        />
      )}

      {/* Base hair volume */}
      <circle cx="32" cy="28.5" r="15.2" fill={hairHex} />

      {/* Neck & soft chin shadow */}
      <rect x="27.5" y="42" width="9" height="8" rx="3" fill={skinHex} />
      <path d="M27.5 44.5 Q32 47.5 36.5 44.5" fill="rgba(120, 62, 24, 0.16)" />

      {/* Shoulders & Base Tunic */}
      <path d="M10 64 C12 47.5 52 47.5 54 64 Z" fill={shirtHex} />

      {/* -------- Country-Inspired Cultural Attire Collars & Accents (All 6 Festival Languages) -------- */}
      {order.lang === 'en' && (
        <g>
          {/* British/Collegiate wool scarf with heritage varsity stripes */}
          <path
            d="M21 49.5 Q32 54.5 43 49.5 L45 55.5 Q32 60 19 55.5 Z"
            fill={isElder ? '#FEF3C7' : '#B91C1C'}
          />
          <path
            d="M22.5 52.5 Q32 56.5 41.5 52.5"
            fill="none"
            stroke={isElder ? '#0F766E' : '#FACC15'}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Draping collegiate scarf end */}
          <path
            d="M35 54.5 L40.5 54.5 L42 64 L35.5 64 Z"
            fill={isElder ? '#FDE68A' : '#991B1B'}
          />
          <line x1="36" y1="59.5" x2="41.2" y2="59.5" stroke={isElder ? '#0F766E' : '#FACC15'} strokeWidth="1.4" />
          {isElder && (
            <circle cx="32" cy="54.5" r="2.2" fill="#FFFDF8" stroke="#D97706" strokeWidth="1" />
          )}
        </g>
      )}

      {order.lang === 'kr' && (
        <g>
          {/* Traditional Korean Hanbok jeogori crossover collar (white dongjeong) + silk goreum bow */}
          <path
            d="M22 49 L33 59 L42 49"
            fill="none"
            stroke="#FFFDF8"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 49 L33 58 L40 49"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Festive Hanbok ribbon bow (goreum) */}
          <g transform="translate(36.5 56.5)">
            <ellipse cx="-2.4" cy="0" rx="2.6" ry="1.5" fill={isElder ? '#EAB308' : '#FB7185'} />
            <ellipse cx="2.4" cy="0" rx="2.6" ry="1.5" fill={isElder ? '#EAB308' : '#FB7185'} />
            <path
              d="M0 0.8 L-2.5 6.8 M0.8 0.8 L3 7"
              stroke={isElder ? '#CA8A04' : '#BE123C'}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="1.4" fill="#FFFDF8" />
          </g>
        </g>
      )}

      {order.lang === 'jp' && (
        <g>
          {/* Japanese Haori / Kimono overlapping Y-shaped eri lapel (left over right) */}
          <path d="M22 49 L37 64 L31 64 L18 51 Z" fill="#FFFDF8" />
          <path d="M42 49 L27 64 L32 64 L46 51 Z" fill={isElder ? '#D1FAE5' : '#FEF3C7'} />
          <path d="M22 49 L36 63" stroke={isElder ? '#047857' : '#92400E'} strokeWidth="1.2" />
          <path d="M42 49 L31.5 59.5" stroke={isElder ? '#047857' : '#92400E'} strokeWidth="1.2" />
          {/* Subtle woven haori cord clasp */}
          <line x1="25" y1="60.5" x2="39" y2="60.5" stroke="#EAB308" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="32" cy="60.5" r="1.6" fill="#E11D48" />
        </g>
      )}

      {order.lang === 'fr' && (
        <g>
          {/* Parisian knotted silk neckerchief / draped scarf */}
          {isElder ? (
            <g>
              <path
                d="M20 49.5 Q32 56.5 44 49.5 Q42 57.5 32 59 Q22 57.5 20 49.5 Z"
                fill="#E0E7FF"
                stroke="#6366F1"
                strokeWidth="1"
              />
              <path d="M25 53.5 Q32 56.5 39 53.5" fill="none" stroke="#E11D48" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              {/* Classic Breton shirt horizontal stripes peeking on shoulders */}
              <line x1="14" y1="57" x2="50" y2="57" stroke="#FFFDF8" strokeWidth="1.6" opacity="0.7" />
              <line x1="12" y1="61.5" x2="52" y2="61.5" stroke="#FFFDF8" strokeWidth="1.6" opacity="0.7" />
              {/* Chic crimson Parisian neckerchief knot */}
              <path d="M23 49.5 Q32 54.5 41 49.5 L38 54 Q32 56.5 26 54 Z" fill="#E11D48" />
              <path d="M36 53.5 L42 56.5 L39 59.5 L34 55 Z" fill="#BE123C" />
            </g>
          )}
        </g>
      )}

      {order.lang === 'cn' && (
        <g>
          {/* Traditional Chinese Tang-suit mandarin stand collar + golden pankou frog buttons */}
          <path
            d="M25 47.5 L39 47.5 L40 53 Q32 55 24 53 Z"
            fill={shirtHex}
            stroke="#FACC15"
            strokeWidth="1.4"
          />
          <line x1="32" y1="53" x2="32" y2="64" stroke="#FACC15" strokeWidth="1.3" />
          {/* Golden pankou frog-button clasps */}
          <line x1="27.5" y1="56.5" x2="36.5" y2="56.5" stroke="#FACC15" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="32" cy="56.5" r="1.4" fill="#FEF08A" />
          <line x1="27.5" y1="61" x2="36.5" y2="61" stroke="#FACC15" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="32" cy="61" r="1.4" fill="#FEF08A" />
        </g>
      )}

      {order.lang === 'ru' && (
        <g>
          {/* Plush Russian winter cream-fur collar trim + golden folk embroidery */}
          <path
            d="M17 51.5 Q24 56 32 55.5 Q40 56 47 51.5 Q49 55 46 57.5 Q39 60.5 32 59.5 Q25 60.5 18 57.5 Q15 55 17 51.5 Z"
            fill="#F8F4EA"
            stroke="#CBD5E1"
            strokeWidth="1.1"
          />
          <path
            d="M21 55.5 Q32 58.2 43 55.5"
            fill="none"
            stroke={isElder ? '#EAB308' : '#E11D48'}
            strokeWidth="1.3"
            strokeDasharray="2.5 2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Subtle ears */}
      <circle cx="18.6" cy="31.5" r="2.7" fill={skinHex} />
      <circle cx="45.4" cy="31.5" r="2.7" fill={skinHex} />

      {/* Face */}
      <circle cx="32" cy="31" r="13.2" fill={skinHex} />

      {/* Bangs / hair silhouette tailored cleanly per peer vs elder */}
      {isElder ? (
        <path
          d="M18.6 29 C19.8 17.8 44.2 17.8 45.4 29 C41.5 22.8 36.2 21 32 23.6 C27.8 21 22.5 22.8 18.6 29 Z"
          fill={hairHex}
        />
      ) : (
        <path
          d="M18.6 29.2 C20 17.8 44 17.8 45.4 29.2 C41 23 36.5 22 32 23 C27.5 22 23 23 18.6 29.2 Z"
          fill={hairHex}
        />
      )}
      {/* Soft specular hair sheen */}
      <path
        d="M24 20.5 Q30 18.2 36 19.6"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Cultural Headwear Accents */}
      {hatKind === 'cap' && (
        <g>
          <path
            d="M18.2 22.8 C20.2 12.6 43.8 12.6 45.8 22.8 Z"
            fill={order.lang === 'cn' ? '#DC2626' : '#1D4ED8'}
          />
          <path
            d="M17.2 22.8 Q32 20.5 50.5 23.6 Q44 25.4 17.2 24 Z"
            fill={order.lang === 'cn' ? '#991B1B' : '#1E3A8A'}
          />
          <circle cx="32" cy="18.6" r="1.8" fill="#FACC15" />
        </g>
      )}
      {hatKind === 'beret' && (
        <g>
          <path d="M29 12.5 Q30 9.5 32.5 10" fill="none" stroke="#4C1D95" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="30.5" cy="17" rx="14.5" ry="5.8" transform="rotate(-11 30.5 17)" fill="#7C3AED" />
          <path
            d="M19.5 20.5 Q31 18.2 42.5 19.8"
            fill="none"
            stroke="#5B21B6"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      )}
      {/* Russian peer cozy winter ushanka fur hat */}
      {order.lang === 'ru' && !isElder && (
        <g>
          {/* Cozy side ear flaps */}
          <rect x="15.5" y="21" width="4.4" height="12.5" rx="2.2" fill="#065F46" />
          <rect x="44.1" y="21" width="4.4" height="12.5" rx="2.2" fill="#065F46" />
          {/* Crown */}
          <path d="M18 22.5 C19.5 12.2 44.5 12.2 46 22.5 Z" fill="#047857" />
          {/* Plush front fur cuff */}
          <rect x="19" y="16.5" width="26" height="6.8" rx="3.4" fill="#F8F4EA" stroke="#CBD5E1" strokeWidth="0.9" />
          <circle cx="32" cy="19.9" r="1.7" fill="#EAB308" />
        </g>
      )}
      {/* Korean peer cute flower hairpin */}
      {order.id === 'kr-peer-minji' && (
        <g transform="translate(41.5 21)">
          <circle cx="0" cy="0" r="2.7" fill="#FB7185" />
          <circle cx="0" cy="0" r="1.1" fill="#FEF08A" />
        </g>
      )}

      {/* Eyebrows reflecting mood */}
      {isOops ? (
        <g stroke="#334155" strokeWidth="1.4" strokeLinecap="round" fill="none">
          <path d="M24 27.6 Q27 25.8 29.8 27" />
          <path d="M34.2 27 Q37 25.8 40 27.6" />
        </g>
      ) : (
        <g stroke={isElder ? '#475569' : '#334155'} strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.72">
          <path d="M24.2 27.6 Q27 26.6 29.6 27.4" />
          <path d="M34.4 27.4 Q37 26.6 39.8 27.6" />
        </g>
      )}

      {/* Eyes: joyful curved laughing eyes neatly centered inside lenses when celebrating */}
      {isCelebrating ? (
        <g stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M24.6 32.1 Q27 29.3 29.4 32.1" />
          <path d="M34.6 32.1 Q37 29.3 39.4 32.1" />
        </g>
      ) : (
        <g>
          <circle cx="27" cy="31.5" r="2" fill="#0F172A" />
          <circle cx="37" cy="31.5" r="2" fill="#0F172A" />
          <circle cx="26.3" cy="30.8" r="0.65" fill="#FFFFFF" />
          <circle cx="36.3" cy="30.8" r="0.65" fill="#FFFFFF" />
        </g>
      )}

      {/* Elder / mentor round glasses */}
      {glasses && (
        <g stroke="#334155" strokeWidth="1.35" fill="rgba(255,255,255,0.22)">
          <circle cx="27" cy="31.5" r="4.3" />
          <circle cx="37" cy="31.5" r="4.3" />
          <line x1="31.3" y1="31.5" x2="32.7" y2="31.5" />
          <line x1="22.7" y1="31.2" x2="19.8" y2="30.6" />
          <line x1="41.3" y1="31.2" x2="44.2" y2="30.6" />
        </g>
      )}

      {/* Rosy cheeks */}
      <ellipse
        cx="23.2"
        cy="35.6"
        rx="2.6"
        ry="1.4"
        fill="#E11D48"
        opacity={isCelebrating ? 0.36 : 0.24}
      />
      <ellipse
        cx="40.8"
        cy="35.6"
        rx="2.6"
        ry="1.4"
        fill="#E11D48"
        opacity={isCelebrating ? 0.36 : 0.24}
      />

      {/* Mouth expression driven by live gameplay mood */}
      {isCelebrating ? (
        <g>
          <path
            d="M26.5 36.2 Q32 42.6 37.5 36.2 Z"
            fill="#E11D48"
            stroke="#0F172A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M28.5 37.2 Q32 38.6 35.5 37.2" fill="none" stroke="#FFFDF8" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ) : isOops ? (
        <g>
          {/* Gentle surprised 'o' mouth + playful cartoon sweat-drop cue positioned cleanly clear of hats/ear-flaps */}
          <ellipse cx="32" cy="37.8" rx="2.3" ry="2.6" fill="#BE123C" stroke="#0F172A" strokeWidth="1.4" />
          <path
            d="M52.2 16.5 C52.2 16.5 55.1 20.1 55.1 21.9 A2.9 2.9 0 0 1 49.3 21.9 C49.3 20.1 52.2 16.5 52.2 16.5 Z"
            fill="#60A5FA"
            stroke="#1D4ED8"
            strokeWidth="1"
          />
          <circle cx="51.3" cy="21.2" r="0.75" fill="#EFF6FF" />
        </g>
      ) : (
        <path
          d="M28 36.8 Q32 40.3 36 36.8"
          fill="none"
          stroke="#0F172A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}

      {/* Golden twinkling 4-point celebration sparkles */}
      {isCelebrating && (
        <g className="portrait-sparkle-pop">
          <path
            d="M53.5 6.5 L55 10.5 L59 12 L55 13.5 L53.5 17.5 L52 13.5 L48 12 L52 10.5 Z"
            fill="#EAB308"
            stroke="#FFFDF8"
            strokeWidth="0.7"
          />
          <path
            d="M11 11 L12 13.5 L14.5 14.5 L12 15.5 L11 18 L10 15.5 L7.5 14.5 L10 13.5 Z"
            fill="#F59E0B"
          />
          <circle cx="55.5" cy="22" r="1.8" fill="#E11D48" />
        </g>
      )}
    </svg>
  );
}

export function GuestOrderHeader({
  order,
  dna,
  locale,
  celebrating,
  mood,
  oopsTick = 0,
  compact = false,
}: GuestOrderHeaderProps) {
  const copy = getAtelierCopy(locale);
  const [speaking, setSpeaking] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const speakingTimerRef = useRef<number | null>(null);
  const currentExpandKey = `${order.id}:${compact ? '1' : '0'}`;
  const mobileExpanded = expandedKey === currentExpandKey;

  useEffect(() => {
    return () => {
      if (speakingTimerRef.current !== null) {
        window.clearTimeout(speakingTimerRef.current);
      }
    };
  }, []);

  const resolvedMood: GuestPortraitMood =
    mood ?? (celebrating ? 'celebrating' : 'listening');

  const langMeta = getUlisLangMeta(order.lang);
  const targetBlend = mixPigments(order.targetP1, order.targetP2, 1);
  const targetBase = getFolkBaseMeta(order.targetBaseId);
  const targetAcc = getAccessoryMeta(order.targetAccId);

  const colorMatched =
    getRecipeKey(dna.p1, dna.p2) === getRecipeKey(order.targetP1, order.targetP2);
  const baseMatched = dna.baseId === order.targetBaseId;
  const accMatched = dna.accId === order.targetAccId;

  const handlePlayVoice = () => {
    setSpeaking(true);
    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
    }
    // Safety cap in case audio never fires onend
    speakingTimerRef.current = window.setTimeout(() => {
      setSpeaking(false);
      speakingTimerRef.current = null;
    }, 8000);
    speakInLanguage(order.requestNative, order.lang, 0.94, {
      role: order.role,
      onStart: () => setSpeaking(true),
      onEnd: () => {
        if (speakingTimerRef.current !== null) {
          window.clearTimeout(speakingTimerRef.current);
          speakingTimerRef.current = null;
        }
        setSpeaking(false);
      },
    });
  };

  const hideQuoteOnCompactMobile = compact && !mobileExpanded;

  return (
    <section
      aria-label={copy.ticketLabel}
      className="bento-card atelier-landscape-tight shrink-0 p-2.5 sm:p-3"
    >
      <div className="flex items-start gap-2.5">
        <div
          key={resolvedMood === 'oops' ? `oops-${oopsTick}` : 'steady'}
          className="atelier-landscape-hide"
        >
          <GuestPortraitSvg
            order={order}
            mood={resolvedMood}
            sizeClassName={hideQuoteOnCompactMobile ? 'size-10 lg:size-14' : 'size-12 sm:size-14'}
          />
        </div>

        <div className="min-w-0 flex-1">
          {/* Guest Name + Language + Peer/Elder Role Cue + Compact Mobile Quick Actions */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="truncate font-serif text-sm font-bold text-[#0F172A] sm:text-base">
                {order.guestName}
              </span>
              <span
                className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold"
                style={{
                  backgroundColor: langMeta.softBgHex,
                  color: langMeta.accentHex,
                }}
              >
                {langMeta.code} · {langMeta.nativeName}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                  order.role === 'elder'
                    ? 'border border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border border-[#059669]/25 bg-[#ECFDF5] text-[#059669]',
                )}
              >
                {order.role === 'elder' ? (
                  <GraduationCap className="size-3" aria-hidden="true" />
                ) : (
                  <Smile className="size-3" aria-hidden="true" />
                )}
                <span>{order.role === 'elder' ? copy.roleElder : copy.rolePeer}</span>
              </span>
            </div>

            {compact && (
              <div className="flex shrink-0 items-center gap-1 lg:hidden">
                <button
                  type="button"
                  onClick={handlePlayVoice}
                  title={copy.listenBtn}
                  aria-label={copy.listenBtn}
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#E2DFD5] bg-[#F7F5EE] text-[#1D4ED8] active:bg-[#EFF6FF]"
                >
                  {speaking ? (
                    <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
                      {[0, 1, 2].map((bar) => (
                        <span
                          key={bar}
                          className="animate-wave-bar h-3 w-[2.5px] rounded-full bg-[#1D4ED8]"
                          style={{ animationDelay: `${bar * 120}ms` }}
                        />
                      ))}
                    </span>
                  ) : (
                    <Volume2 className="size-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedKey((prev) =>
                      prev === currentExpandKey ? null : currentExpandKey,
                    )
                  }
                  aria-expanded={mobileExpanded}
                  aria-label={
                    mobileExpanded ? copy.collapseGuestQuoteAria : copy.expandGuestQuoteAria
                  }
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#E2DFD5] bg-white text-[#475569]"
                >
                  {mobileExpanded ? (
                    <ChevronUp className="size-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Native Script + Romanization + Replay Voice Button */}
          <div
            className={cn(
              'atelier-landscape-hide mt-1 items-start justify-between gap-2',
              hideQuoteOnCompactMobile ? 'hidden lg:flex' : 'flex',
            )}
          >
            <div className="min-w-0">
              <p className="text-xs font-bold leading-snug text-[#0F172A] sm:text-sm">
                “{order.requestNative}”
              </p>
              <p className="truncate font-mono text-[11px] font-medium text-[#1D4ED8]">
                {order.requestRom}
              </p>
              <p className="text-[11px] leading-snug text-[#475569]">
                {locale === 'vi' ? order.requestVi : order.requestEn}
              </p>
            </div>

            <button
              type="button"
              onClick={handlePlayVoice}
              title={copy.listenBtn}
              aria-label={copy.listenBtn}
              className="tactile-btn min-h-11 min-w-11 shrink-0 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-[#F7F5EE] px-2.5 text-[#1D4ED8] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
            >
              {speaking ? (
                <span className="flex h-4 items-end gap-[2px]" aria-hidden="true">
                  {[0, 1, 2].map((bar) => (
                    <span
                      key={bar}
                      className="animate-wave-bar h-3.5 w-[3px] rounded-full bg-[#1D4ED8]"
                      style={{ animationDelay: `${bar * 120}ms` }}
                    />
                  ))}
                </span>
              ) : (
                <Volume2 className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Pinned Mini Visual Order Ticket (visible across Steps 1–4) */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#EFECE3] pt-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
          <Sparkles className="size-3 text-[#E11D48]" aria-hidden="true" />
          {copy.ticketLabel}:
        </span>

        {/* 1. Target Pigment Blend */}
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
            colorMatched
              ? 'border-[#059669]/40 bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#E2DFD5] bg-[#FAF8F2] text-[#0F172A]',
          )}
        >
          <span
            className="size-3 rounded-full border border-black/15"
            style={{ backgroundColor: targetBlend.hex }}
          />
          <span>{locale === 'vi' ? targetBlend.nameVi : targetBlend.nameEn}</span>
          {colorMatched && <Check className="size-3 text-[#059669]" aria-hidden="true" />}
        </span>

        {/* 2. Target Folk Figurine */}
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
            baseMatched
              ? 'border-[#059669]/40 bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#E2DFD5] bg-[#FAF8F2] text-[#0F172A]',
          )}
        >
          <span>{locale === 'vi' ? targetBase.nameVi : targetBase.nameEn}</span>
          {baseMatched && <Check className="size-3 text-[#059669]" aria-hidden="true" />}
        </span>

        {/* 3. Target Cultural Accessory */}
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
            accMatched
              ? 'border-[#059669]/40 bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#E2DFD5] bg-[#FAF8F2] text-[#0F172A]',
          )}
        >
          <span>{locale === 'vi' ? targetAcc.nameVi : targetAcc.nameEn}</span>
          {accMatched && <Check className="size-3 text-[#059669]" aria-hidden="true" />}
        </span>
      </div>
    </section>
  );
}
