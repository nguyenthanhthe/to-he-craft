'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { unlockAndStartBgm } from '@/game/audio/soundEngine';

const noopSubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

/**
 * Four-act illustrated Vietnamese folkloric intro ("Breath of Life").
 *
 * Matches the warm hand-illustrated aesthetic of `docs/showcase/landing-v6.png`
 * (wooden eaves, swaying crimson silk lanterns, apricot sunset clouds, braided
 * `mẹt tre` tray, botanical clay mounds) with zero pixel-art, zero real human
 * hands/photos, and zero WebGL imports.
 */
export const CRAFT_FILM_SHOTS = [
  { id: 'village-clay', ms: 1550, label: 'Act 1: Botanical Clay on Woven Tray' },
  { id: 'artisan-sculpt', ms: 1850, label: 'Act 2: Folk Artisan Shaping the Tò He' },
  { id: 'spirit-stream', ms: 2050, label: 'Act 3: Swirling Golden Light Stream' },
  { id: 'breath-of-life', ms: 2350, label: 'Act 4: Light Enters & Breathes Life' },
] as const;

const SPARK_MOTES = [
  { id: 'm1', cx: 360, cy: 365, r: 4.5, delay: 0.05 },
  { id: 'm2', cx: 615, cy: 330, r: 5.5, delay: 0.25 },
  { id: 'm3', cx: 430, cy: 255, r: 4.0, delay: 0.45 },
  { id: 'm4', cx: 565, cy: 245, r: 5.0, delay: 0.65 },
  { id: 'm5', cx: 485, cy: 205, r: 6.0, delay: 0.85 },
  { id: 'm6', cx: 525, cy: 295, r: 4.2, delay: 0.35 },
] as const;

export function CraftFilm({
  onFinish,
  skipLabel,
}: {
  onFinish: () => void;
  skipLabel: string;
}) {
  const reducedMotionPref = useReducedMotion();
  // Keep SSR & initial client hydration deterministic before honoring prefers-reduced-motion.
  const hydrated = useSyncExternalStore(noopSubscribe, getClientHydrated, getServerHydrated);
  const reduced = hydrated && Boolean(reducedMotionPref);
  const [actIndex, setActIndex] = useState(0);
  const finishedRef = useRef(false);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  }, [onFinish]);

  const handleUserSkip = useCallback(() => {
    // Unlock mobile Web Audio inside the user's tap/keypress gesture before transitioning.
    unlockAndStartBgm();
    finishOnce();
  }, [finishOnce]);

  useEffect(() => {
    function skip(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (['Escape', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        handleUserSkip();
      }
    }
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [handleUserSkip]);

  useEffect(() => {
    const shot = CRAFT_FILM_SHOTS[actIndex];
    if (!shot) {
      finishOnce();
      return;
    }
    const timer = window.setTimeout(() => {
      if (actIndex + 1 >= CRAFT_FILM_SHOTS.length) {
        finishOnce();
      } else {
        setActIndex((prev) => prev + 1);
      }
    }, shot.ms);
    return () => window.clearTimeout(timer);
  }, [actIndex, finishOnce]);

  const isSculpting = actIndex >= 1;
  const isSpiritSwirling = actIndex >= 2;
  const isAlive = actIndex >= 3;

  return (
    <button
      type="button"
      className="stitch-film stitch-film-illustrated"
      data-act={CRAFT_FILM_SHOTS[actIndex]?.id ?? 'breath-of-life'}
      aria-label={skipLabel}
      aria-keyshortcuts="Escape Enter Space"
      onClick={handleUserSkip}
    >
      <span className="stitch-film-stage" aria-hidden="true">
        <svg
          className="stitch-film-svg"
          viewBox="0 0 960 600"
          preserveAspectRatio="xMidYMid slice"
          role="presentation"
        >
          <defs>
            {/* Warm Vietnamese folk village sunset sky gradient matching landing-v6.png */}
            <linearGradient id="toheSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E98A4D" />
              <stop offset="38%" stopColor="#F8BE74" />
              <stop offset="72%" stopColor="#FDE2AE" />
              <stop offset="100%" stopColor="#E6B272" />
            </linearGradient>

            {/* Warm afternoon sun disc */}
            <radialGradient id="toheSunGlow" cx="50%" cy="46%" r="48%">
              <stop offset="0%" stopColor="#FFFCE8" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#FFD98E" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#F39B4E" stopOpacity="0" />
            </radialGradient>

            {/* Crimson silk lantern gradient */}
            <radialGradient id="toheLanternGrad" cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#FFD884" />
              <stop offset="42%" stopColor="#E34B2B" />
              <stop offset="100%" stopColor="#8E1F13" />
            </radialGradient>

            {/* Weathered wooden craft table */}
            <linearGradient id="toheWoodGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9C5E31" />
              <stop offset="32%" stopColor="#7C4521" />
              <stop offset="100%" stopColor="#4A2712" />
            </linearGradient>

            {/* Woven bamboo tray ("mẹt tre") */}
            <radialGradient id="toheTrayGrad" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#F1CE8E" />
              <stop offset="72%" stopColor="#D8A35A" />
              <stop offset="100%" stopColor="#A66D2E" />
            </radialGradient>

            {/* Luminous golden-vermilion spirit stream */}
            <linearGradient id="toheSpiritGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF7A2F" />
              <stop offset="50%" stopColor="#FFE17D" />
              <stop offset="100%" stopColor="#FFFDF2" />
            </linearGradient>

            {/* Breath-of-life bloom halo */}
            <radialGradient id="toheLifeHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFDF0" stopOpacity="0.95" />
              <stop offset="42%" stopColor="#FFD166" stopOpacity="0.55" />
              <stop offset="78%" stopColor="#E95D2C" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#E95D2C" stopOpacity="0" />
            </radialGradient>

            {/* Figurine vermilion clay shading */}
            <radialGradient id="toheClayRed" cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#F06A42" />
              <stop offset="58%" stopColor="#C93B2B" />
              <stop offset="100%" stopColor="#872115" />
            </radialGradient>

            {/* Figurine warm cream belly */}
            <radialGradient id="toheClayCream" cx="42%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#FFFDF4" />
              <stop offset="72%" stopColor="#F7E4BD" />
              <stop offset="100%" stopColor="#D7B278" />
            </radialGradient>

            {/* Soft glow filter for lanterns & spirit stream */}
            <filter id="toheSoftGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 1. Warm Sunset Sky & Sun Halo */}
          <rect width="960" height="600" fill="url(#toheSkyGrad)" />
          <circle cx="480" cy="245" r="240" fill="url(#toheSunGlow)" />

          {/* Soft folkloric drifting clouds */}
          <motion.g
            opacity={0.58}
            animate={reduced ? undefined : { x: [0, 14, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M110 185 Q148 158 192 178 Q226 156 266 184 Q286 196 254 206 L124 206 Q92 200 110 185 Z"
              fill="#FFF4D8"
            />
            <path
              d="M685 162 Q728 136 772 156 Q812 134 854 162 Q876 176 842 184 L698 184 Q666 176 685 162 Z"
              fill="#FFF2D2"
            />
          </motion.g>

          {/* 2. Distant Misty Village Rooftops & Bamboo Groves */}
          <path
            d="M0 370 Q150 318 310 356 Q480 326 655 352 Q815 316 960 364 L960 440 L0 440 Z"
            fill="#C77B4A"
            opacity="0.46"
          />
          {/* Traditional curved village roof silhouettes */}
          <g fill="#6E3921" opacity="0.56">
            <path d="M98 345 Q150 320 202 345 L188 378 L112 378 Z" />
            <path d="M88 346 Q150 312 212 346 Q150 336 88 346 Z" />
            <path d="M744 338 Q800 310 858 338 L842 374 L760 374 Z" />
            <path d="M732 339 Q800 302 870 339 Q800 328 732 339 Z" />
          </g>
          {/* Misty bamboo stalks framing both sides */}
          <g stroke="#5D6E42" strokeWidth="4" strokeLinecap="round" opacity="0.45">
            <line x1="62" y1="420" x2="52" y2="170" />
            <line x1="84" y1="420" x2="95" y2="195" />
            <line x1="882" y1="420" x2="894" y2="165" />
            <line x1="908" y1="420" x2="896" y2="205" />
          </g>

          {/* 3. Handcrafted Timber Village Eaves & Swaying Silk Lanterns */}
          <path d="M0 0 L960 0 L960 66 Q480 94 0 66 Z" fill="#462413" />
          <path d="M0 58 Q480 86 960 58 L960 72 Q480 100 0 72 Z" fill="#7D4120" />
          <g fill="#5C2E17">
            <rect x="70" y="0" width="22" height="72" rx="4" />
            <rect x="285" y="0" width="22" height="78" rx="4" />
            <rect x="653" y="0" width="22" height="78" rx="4" />
            <rect x="868" y="0" width="22" height="72" rx="4" />
          </g>

          {/* Left Silk Lantern */}
          <motion.g
            style={{ transformOrigin: '175px 68px' }}
            animate={reduced ? undefined : { rotate: [-3.2, 3.2, -3.2] }}
            transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <line x1="175" y1="68" x2="175" y2="108" stroke="#D79E4C" strokeWidth="3" />
            <ellipse cx="175" cy="144" rx="34" ry="38" fill="url(#toheLanternGrad)" filter="url(#toheSoftGlow)" />
            <ellipse cx="175" cy="144" rx="18" ry="37" fill="none" stroke="#8C1E12" strokeWidth="1.8" opacity="0.55" />
            <rect x="160" y="103" width="30" height="8" rx="3" fill="#4B2512" />
            <rect x="162" y="179" width="26" height="8" rx="3" fill="#4B2512" />
            <line x1="175" y1="187" x2="175" y2="216" stroke="#EAB254" strokeWidth="4" strokeLinecap="round" />
          </motion.g>

          {/* Right Silk Lantern */}
          <motion.g
            style={{ transformOrigin: '785px 68px' }}
            animate={reduced ? undefined : { rotate: [3.2, -3.2, 3.2] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <line x1="785" y1="68" x2="785" y2="104" stroke="#D79E4C" strokeWidth="3" />
            <ellipse cx="785" cy="140" rx="34" ry="38" fill="url(#toheLanternGrad)" filter="url(#toheSoftGlow)" />
            <ellipse cx="785" cy="140" rx="18" ry="37" fill="none" stroke="#8C1E12" strokeWidth="1.8" opacity="0.55" />
            <rect x="770" y="99" width="30" height="8" rx="3" fill="#4B2512" />
            <rect x="772" y="175" width="26" height="8" rx="3" fill="#4B2512" />
            <line x1="785" y1="183" x2="785" y2="212" stroke="#EAB254" strokeWidth="4" strokeLinecap="round" />
          </motion.g>

          {/* 4. Weathered Wooden Workbench & Braided Bamboo Tray ("Mẹt Tre") */}
          <rect x="0" y="424" width="960" height="176" fill="url(#toheWoodGrad)" />
          <line x1="0" y1="428" x2="960" y2="428" stroke="#C68449" strokeWidth="3" opacity="0.55" />

          {/* Woven Mẹt Tre shadow & disc */}
          <ellipse cx="480" cy="496" rx="324" ry="74" fill="#2A1308" opacity="0.46" />
          <ellipse cx="480" cy="484" rx="318" ry="68" fill="#8C5824" />
          <ellipse cx="480" cy="480" rx="304" ry="60" fill="url(#toheTrayGrad)" />
          <ellipse cx="480" cy="480" rx="288" ry="52" fill="none" stroke="#B67B37" strokeWidth="2.5" strokeDasharray="10 8" opacity="0.7" />
          <ellipse cx="480" cy="480" rx="240" ry="40" fill="none" stroke="#BA813E" strokeWidth="1.8" strokeDasharray="8 10" opacity="0.55" />

          {/* Five Botanical Clay Dough Mounds arranged on the woven tray */}
          <g>
            {/* Gấc Crimson */}
            <ellipse cx="286" cy="484" rx="36" ry="22" fill="#C93B2B" />
            <ellipse cx="278" cy="476" rx="14" ry="7" fill="#F07C5B" opacity="0.55" />
            {/* Turmeric Gold */}
            <ellipse cx="352" cy="508" rx="32" ry="19" fill="#E8A22D" />
            <ellipse cx="345" cy="501" rx="12" ry="6" fill="#FFE08C" opacity="0.6" />
            {/* Steamed Rice Cream */}
            <ellipse cx="606" cy="508" rx="34" ry="20" fill="#F7EBD1" />
            <ellipse cx="598" cy="501" rx="13" ry="6" fill="#FFFFFF" opacity="0.75" />
            {/* Pandan Jade */}
            <ellipse cx="674" cy="484" rx="34" ry="21" fill="#2E7D5B" />
            <ellipse cx="666" cy="477" rx="13" ry="6" fill="#6BB692" opacity="0.55" />
            {/* Bamboo Shaping Comb resting on tray */}
            <g transform="translate(658 438) rotate(14)">
              <rect x="0" y="0" width="76" height="16" rx="5" fill="#D59A4B" stroke="#6E411A" strokeWidth="2" />
              <line x1="12" y1="16" x2="12" y2="27" stroke="#6E411A" strokeWidth="2.5" />
              <line x1="24" y1="16" x2="24" y2="27" stroke="#6E411A" strokeWidth="2.5" />
              <line x1="36" y1="16" x2="36" y2="27" stroke="#6E411A" strokeWidth="2.5" />
              <line x1="48" y1="16" x2="48" y2="27" stroke="#6E411A" strokeWidth="2.5" />
              <line x1="60" y1="16" x2="60" y2="27" stroke="#6E411A" strokeWidth="2.5" />
            </g>
          </g>

          {/* 5. Act 2: Stylized Folk Artisan Silhouette (Warm Illustrated Outline, No Real Hands) */}
          <motion.g
            initial={{ opacity: 0, x: -34 }}
            animate={{
              opacity: actIndex === 1 ? 0.88 : actIndex === 2 ? 0.34 : 0,
              x: actIndex === 1 ? 0 : actIndex === 2 ? -18 : -34,
            }}
            transition={{ duration: reduced ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Conical hat ("nón lá") + warm folk tunic silhouette behind the bench */}
            <path d="M210 250 L292 184 L374 250 Q292 264 210 250 Z" fill="#C98D46" stroke="#5E3116" strokeWidth="3" />
            <path d="M242 254 Q292 246 340 254 L356 392 Q292 404 226 392 Z" fill="#74341C" />
            {/* Stylized bamboo shaping tool gliding gently toward the figurine */}
            <motion.g
              animate={
                reduced || actIndex !== 1
                  ? undefined
                  : { x: [0, 18, 4, 14], y: [0, -10, 6, -4], rotate: [-4, 5, -2, 3] }
              }
              transition={{ duration: 1.7, ease: 'easeInOut' }}
              style={{ transformOrigin: '370px 330px' }}
            >
              <line x1="322" y1="336" x2="416" y2="306" stroke="#E5B263" strokeWidth="7" strokeLinecap="round" />
              <circle cx="419" cy="305" r="7" fill="#FFF3C8" opacity="0.85" />
            </motion.g>
          </motion.g>

          {/* 6. Central Sculpted Tò He Figurine on Bamboo Skewer */}
          <motion.g
            style={{ transformOrigin: '480px 440px' }}
            initial={{ opacity: 0.4, scale: 0.82, y: 18 }}
            animate={{
              opacity: isSculpting ? 1 : 0.45,
              scale: isAlive ? [1, 1.07, 1] : isSculpting ? 1 : 0.82,
              y: isAlive ? [0, -14, 0] : isSculpting ? 0 : 18,
            }}
            transition={{
              duration: reduced ? 0 : isAlive ? 0.85 : 0.75,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {/* Act 4 Breath-of-Life Radiant Aura behind figurine */}
            <motion.circle
              cx="480"
              cy="300"
              r="146"
              fill="url(#toheLifeHalo)"
              initial={{ opacity: 0, scale: 0.55 }}
              animate={{
                opacity: isAlive ? 0.96 : isSpiritSwirling ? 0.42 : 0,
                scale: isAlive ? 1.16 : isSpiritSwirling ? 0.86 : 0.55,
              }}
              transition={{ duration: reduced ? 0 : 0.9, ease: 'easeOut' }}
            />

            {/* Continuous Bamboo Skewer + Traditional Red Clay Whistle */}
            <rect x="475" y="346" width="10" height="134" rx="5" fill="#D59A4B" stroke="#7A491C" strokeWidth="2" />
            <ellipse cx="480" cy="434" rx="14" ry="18" fill="#C93B2B" stroke="#7D1E12" strokeWidth="2" />
            <rect x="470" y="427" width="20" height="5" rx="2.5" fill="#F5B95B" />

            {/* Sculpted Folk Rooster / Guardian Tò He Silhouette */}
            {/* Golden flared tail plumage */}
            <path d="M514 338 Q566 300 554 256 Q526 276 508 312 Z" fill="#E8A22D" stroke="#7C4415" strokeWidth="2.5" />
            <path d="M518 350 Q576 334 574 292 Q542 308 514 332 Z" fill="#2E7D5B" stroke="#1B4F39" strokeWidth="2.5" />

            {/* Plump vermilion clay body & warm cream belly */}
            <ellipse cx="480" cy="336" rx="54" ry="58" fill="url(#toheClayRed)" stroke="#761C12" strokeWidth="2.5" />
            <ellipse cx="474" cy="348" rx="34" ry="38" fill="url(#toheClayCream)" />
            {/* Folded gold clay wing */}
            <path d="M492 316 Q532 326 520 364 Q492 368 484 342 Z" fill="#F2B84B" stroke="#8C5318" strokeWidth="2" />

            {/* Sculpted Folk Head & Vermilion Crown Comb */}
            <circle cx="480" cy="258" r="44" fill="url(#toheClayRed)" stroke="#761C12" strokeWidth="2.5" />
            <path
              d="M454 222 Q462 196 476 212 Q486 190 498 212 Q512 198 512 224 Q484 232 454 222 Z"
              fill="#E34B2B"
              stroke="#7A1D12"
              strokeWidth="2.2"
            />
            {/* Golden beak */}
            <path d="M472 266 L488 266 L480 280 Z" fill="#F6C149" stroke="#8A5216" strokeWidth="2" />

            {/* Rosy clay cheeks */}
            <ellipse cx="452" cy="272" rx="10" ry="6.5" fill="#F58B7A" opacity={isAlive ? 0.92 : 0.55} />
            <ellipse cx="508" cy="272" rx="10" ry="6.5" fill="#F58B7A" opacity={isAlive ? 0.92 : 0.55} />

            {/* Eyes: gently closed while sculpted, then sparkling open with dual catchlights in Act 4! */}
            {isAlive ? (
              <motion.g
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: reduced ? 0 : 0.45, ease: 'easeOut' }}
              >
                {/* Left Soulful Eye */}
                <ellipse cx="462" cy="256" rx="8.5" ry="9.5" fill="#1E120C" />
                <circle cx="459" cy="252" r="3" fill="#FFFDF8" />
                <circle cx="465" cy="259" r="1.4" fill="#FFFDF8" />
                {/* Right Soulful Eye */}
                <ellipse cx="498" cy="256" rx="8.5" ry="9.5" fill="#1E120C" />
                <circle cx="495" cy="252" r="3" fill="#FFFDF8" />
                <circle cx="501" cy="259" r="1.4" fill="#FFFDF8" />
                {/* Joyful smile */}
                <path d="M470 282 Q480 292 490 282" fill="none" stroke="#451D10" strokeWidth="2.8" strokeLinecap="round" />
              </motion.g>
            ) : (
              <g stroke="#3E1A0E" strokeWidth="3" strokeLinecap="round" fill="none">
                <path d="M454 258 Q462 252 470 258" />
                <path d="M490 258 Q498 252 506 258" />
              </g>
            )}
          </motion.g>

          {/* 7. Act 3 & 4: Glowing Stream of Light Swirling Around & Entering the Tò He */}
          <AnimatePresence>
            {isSpiritSwirling && (
              <motion.g
                key="spirit-stream-layer"
                filter="url(#toheSoftGlow)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.4 }}
              >
                {/* Outer swirling ribbon spiraling from the village lanterns into the figurine's heart */}
                <motion.path
                  d="M190 230 C275 180, 355 375, 480 375 C605 375, 650 245, 560 205 C475 168, 395 245, 428 312 C448 352, 496 346, 480 296"
                  fill="none"
                  stroke="url(#toheSpiritGrad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.25 }}
                  animate={{
                    pathLength: isAlive ? 1 : 0.78,
                    opacity: isAlive ? [0.95, 0.45] : 0.95,
                  }}
                  transition={{ duration: reduced ? 0 : 1.75, ease: [0.22, 1, 0.36, 1] }}
                />
                {/* Inner crisp golden core filament */}
                <motion.path
                  d="M190 230 C275 180, 355 375, 480 375 C605 375, 650 245, 560 205 C475 168, 395 245, 428 312 C448 352, 496 346, 480 296"
                  fill="none"
                  stroke="#FFFDF2"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{
                    pathLength: isAlive ? 1 : 0.78,
                    opacity: isAlive ? [1, 0.2] : 1,
                  }}
                  transition={{ duration: reduced ? 0 : 1.75, ease: [0.22, 1, 0.36, 1] }}
                />

                {/* Orbiting firefly sparks trailing the light stream */}
                {SPARK_MOTES.map((mote) => (
                  <motion.circle
                    key={mote.id}
                    cx={mote.cx}
                    cy={mote.cy}
                    r={mote.r}
                    fill="#FFF8D2"
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={
                      reduced
                        ? { opacity: 0.85, scale: 1 }
                        : {
                            opacity: [0, 1, 0.3, 0.95, 0],
                            scale: [0.4, 1.35, 0.8, 1.2, 0.4],
                            cy: [mote.cy + 14, mote.cy - 18],
                          }
                    }
                    transition={{
                      duration: 1.9,
                      delay: mote.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </motion.g>
            )}
          </AnimatePresence>
        </svg>
      </span>

      {/* Subtle tactile progress dots + unobtrusive skip hint */}
      <span className="stitch-film-hud" aria-hidden="true">
        <span className="stitch-film-dots">
          {CRAFT_FILM_SHOTS.map((shot, idx) => (
            <span
              key={shot.id}
              className={idx === actIndex ? 'stitch-film-dot is-active' : 'stitch-film-dot'}
            />
          ))}
        </span>
        <span className="stitch-film-skip-pill">{skipLabel}</span>
      </span>
    </button>
  );
}
