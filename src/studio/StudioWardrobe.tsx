'use client';

import { useMemo, useState } from 'react';
import { Check, Lock, Sparkles, Sun, Sunset, Moon, Volume2 } from 'lucide-react';
import { CLAY_FACES } from '@/atelier/data/atelierCatalog';
import type { FigurineDNA } from '@/atelier/engine/figurineDna';
import { FOLK_PIGMENTS, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { FestivalTimeOfDay } from '@/game/engine/craftLoopEngine';
import { playGameSfx, playNativeVoice } from '@/game/audio/soundEngine';
import type { StudioLang } from './copy';
import { isItemUnlocked, STUDIO_FINISHES, type StudioEconomyState, type StudioFinishId } from './studioEconomy';
import { getLocalizedFaceName, getLocalizedFinish, getLocalizedPigmentShort } from './studioCatalogExtraI18n';
import { getStudioUi } from './studioI18n';
import {
  getLocalizedAccessory,
  getLocalizedFigurine,
  STUDIO_ACCESSORIES,
  STUDIO_FIGURINES,
  type StudioAccessoryId,
  type StudioBaseId,
} from './worldCatalog';

export type WardrobeTab = 'shapes' | 'faces' | 'dyes' | 'accessories' | 'lighting' | 'finishes';
export type WardrobeFilter = 'all' | 'vietnam' | 'world' | 'unlocked';

function baseThumbUrl(id: StudioBaseId): string {
  // All 22 figurines use 1:1 live 3D renders under /game-art/thumbs/.
  return `/game-art/thumbs/base-${id}.webp`;
}

function accThumbUrl(id: StudioAccessoryId): string | null {
  if (id === 'none') return null;
  return `/game-art/thumbs/acc-${id}.webp`;
}

export interface StudioWardrobeProps {
  lang: StudioLang;
  free: boolean;
  economy: StudioEconomyState;
  activeBaseId: StudioBaseId;
  activeFaceId: FigurineDNA['faceId'];
  activeAccId: StudioAccessoryId;
  activeP1: PigmentId;
  activeP2: PigmentId;
  activeLight: FestivalTimeOfDay;
  activeFinish: StudioFinishId | null;
  visibleTabs?: WardrobeTab[];
  activeTab?: WardrobeTab;
  onTabChange?: (tab: WardrobeTab) => void;
  hideTabsWhenSingle?: boolean;
  onSelectBase: (id: StudioBaseId) => void;
  onSelectFace: (id: FigurineDNA['faceId']) => void;
  onSelectPigment: (slot: 'p1' | 'p2', id: PigmentId) => void;
  onSelectAccessory: (id: StudioAccessoryId) => void;
  onSelectLight: (light: FestivalTimeOfDay) => void;
  onSelectFinish: (id: StudioFinishId | null) => void;
  onRequestUnlock: (kind: 'base' | 'accessory' | 'finish') => void;
}

export function StudioWardrobe({
  lang,
  free,
  economy,
  activeBaseId,
  activeFaceId,
  activeAccId,
  activeP1,
  activeP2,
  activeLight,
  activeFinish,
  visibleTabs,
  activeTab,
  onTabChange,
  hideTabsWhenSingle = false,
  onSelectBase,
  onSelectFace,
  onSelectPigment,
  onSelectAccessory,
  onSelectLight,
  onSelectFinish,
  onRequestUnlock,
}: StudioWardrobeProps) {
  const ui = getStudioUi(lang).wardrobe;
  const wsUi = getStudioUi(lang).workshop;
  const defaultTabs: WardrobeTab[] = free
    ? ['shapes', 'faces', 'dyes', 'accessories', 'lighting', 'finishes']
    : ['dyes', 'shapes', 'faces', 'accessories', 'lighting'];
  const tabOrder = visibleTabs && visibleTabs.length > 0 ? visibleTabs : defaultTabs;
  const [internalTab, setInternalTab] = useState<WardrobeTab>(tabOrder[0]);
  const [filter, setFilter] = useState<WardrobeFilter>('all');
  const [dyeSlot, setDyeSlot] = useState<'p1' | 'p2'>('p1');
  const [brokenImgs, setBrokenImgs] = useState<Record<string, boolean>>({});

  const requestedTab = activeTab ?? internalTab;
  const tab: WardrobeTab = tabOrder.includes(requestedTab) ? requestedTab : tabOrder[0];
  const selectTab = (next: WardrobeTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const showTabBar = !(hideTabsWhenSingle && tabOrder.length <= 1);

  const filteredShapes = useMemo(() => {
    const list = free ? STUDIO_FIGURINES : STUDIO_FIGURINES.filter((b) => !b.isWorld);
    return list.filter((item) => {
      if (filter === 'vietnam') return !item.isWorld;
      if (filter === 'world') return item.isWorld;
      if (filter === 'unlocked') return isItemUnlocked(economy, 'base', item.id);
      return true;
    });
  }, [economy, filter, free]);

  const filteredAccs = useMemo(() => {
    const list = free ? STUDIO_ACCESSORIES : STUDIO_ACCESSORIES.filter((a) => !a.isWorld);
    return list.filter((item) => {
      if (item.id === 'none') return filter === 'all' || filter === 'unlocked';
      if (filter === 'vietnam') return !item.isWorld;
      if (filter === 'world') return item.isWorld;
      if (filter === 'unlocked') return isItemUnlocked(economy, 'accessory', item.id);
      return true;
    });
  }, [economy, filter, free]);

  function markBroken(url: string) {
    setBrokenImgs((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  }

  return (
    <section
      className={`studio-wardrobe${showTabBar ? '' : ' is-single-tab'}`}
      aria-label={ui.heading}
    >
      {showTabBar && (
        <div
          className="wardrobe-tabs"
          role="tablist"
          aria-label={ui.heading}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const idx = tabOrder.indexOf(tab);
            const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
            const nextTab = tabOrder[(idx + dir + tabOrder.length) % tabOrder.length];
            selectTab(nextTab);
            window.requestAnimationFrame(() => {
              document.getElementById(`wardrobe-tab-${nextTab}`)?.focus();
            });
          }}
        >
          {tabOrder.map((t) => (
            <button
              key={t}
              id={`wardrobe-tab-${t}`}
              type="button"
              role="tab"
              aria-selected={tab === t}
              aria-controls={`wardrobe-panel-${t}`}
              tabIndex={tab === t ? 0 : -1}
              onClick={() => {
                selectTab(t);
                playGameSfx('sfx-bamboo-tap', 0.22, 80);
              }}
            >
              {ui.tabs[t]}
            </button>
          ))}
        </div>
      )}

      <div
        className="wardrobe-panel"
        id={`wardrobe-panel-${tab}`}
        role={showTabBar ? 'tabpanel' : undefined}
        aria-labelledby={showTabBar ? `wardrobe-tab-${tab}` : undefined}
        tabIndex={showTabBar ? 0 : undefined}
      >
        {(tab === 'shapes' || tab === 'accessories') && free && (
          <div className="wardrobe-filters" role="group">
            {(['all', 'vietnam', 'world', 'unlocked'] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {ui.filters[f]}
              </button>
            ))}
          </div>
        )}

        {tab === 'shapes' && (
          <div className="wardrobe-grid">
            {filteredShapes.map((b) => {
              const unlocked = !free || isItemUnlocked(economy, 'base', b.id);
              const selected = activeBaseId === b.id;
              const thumb = baseThumbUrl(b.id);
              const showImg = !brokenImgs[thumb];
              const loc = getLocalizedFigurine(b, lang);
              const name = loc.name;
              const country = loc.country;
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`wardrobe-card${selected ? ' is-selected' : ''}${!unlocked ? ' is-locked' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!unlocked) {
                      onRequestUnlock('base');
                      return;
                    }
                    onSelectBase(b.id);
                  }}
                >
                  <span className="wardrobe-thumb">
                    {showImg ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={thumb} alt={name} loading="lazy" onError={() => markBroken(thumb)} />
                    ) : (
                      <Sparkles size={20} aria-hidden="true" />
                    )}
                    {selected && <i className="wardrobe-check" aria-hidden="true"><Check size={12} /></i>}
                    {!unlocked && (
                      <i className="wardrobe-lock" aria-hidden="true">
                        <Lock size={11} /> {b.price}
                      </i>
                    )}
                  </span>
                  <strong className="wardrobe-card-name">{name}</strong>
                  <small className="wardrobe-card-meta">{unlocked ? country : ui.lockedCoins(b.price)}</small>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'faces' && (
          <div className="wardrobe-grid wardrobe-grid-compact">
            {CLAY_FACES.map((f) => {
              const selected = activeFaceId === f.id;
              const name = getLocalizedFaceName(f, lang);
              const thumb = `/game-art/thumbs/face-${f.id}.webp`;
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`wardrobe-card${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    onSelectFace(f.id);
                    playGameSfx('sfx-clay-pop', 0.28);
                  }}
                >
                  <span className="wardrobe-thumb">
                    {!brokenImgs[thumb] ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={thumb} alt={name} loading="lazy" onError={() => markBroken(thumb)} />
                    ) : (
                      <span className="wardrobe-face-fallback" aria-hidden="true">
                        {f.id === 'wink' ? '😉' : f.id === 'proud' ? '😄' : f.id === 'awe' ? '🤩' : '😊'}
                      </span>
                    )}
                    {selected && <i className="wardrobe-check" aria-hidden="true"><Check size={12} /></i>}
                  </span>
                  <strong className="wardrobe-card-name">{name}</strong>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'dyes' && (
          <>
            <div className="wardrobe-filters" role="group">
              <button type="button" aria-pressed={dyeSlot === 'p1'} onClick={() => setDyeSlot('p1')}>
                {ui.tabs.dyes} 1
              </button>
              <button type="button" aria-pressed={dyeSlot === 'p2'} onClick={() => setDyeSlot('p2')}>
                {ui.tabs.dyes} 2
              </button>
            </div>
            <p className="wardrobe-hint">{ui.dyeHint}</p>
            <div className="wardrobe-dye-grid">
              {FOLK_PIGMENTS.map((p) => {
                const selected = (dyeSlot === 'p1' ? activeP1 : activeP2) === p.id;
                const name = getLocalizedPigmentShort(p, lang);
                const voiceKey = p.id === 'rice' ? 'dye_rice' : `dye_${p.id}`;
                return (
                  <div key={p.id} className={`wardrobe-dye-card${selected ? ' is-selected' : ''}`}>
                    <button
                      type="button"
                      className="wardrobe-dye-pick"
                      aria-pressed={selected}
                      onClick={() => {
                        onSelectPigment(dyeSlot, p.id);
                        playGameSfx('sfx-clay-pop', 0.3);
                      }}
                    >
                      <span className="wardrobe-dye-orb" style={{ backgroundColor: p.hex }} aria-hidden="true">
                        {selected && <Check size={15} />}
                      </span>
                      <strong>{name}</strong>
                    </button>
                    <button
                      type="button"
                      className="wardrobe-dye-voice"
                      aria-label={`${wsUi.hearName}: ${name}`}
                      onClick={() => playNativeVoice(lang, voiceKey, name, { forceUnmute: true })}
                    >
                      <Volume2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'accessories' && (
          <div className="wardrobe-grid">
            {filteredAccs.map((a) => {
              const unlocked = a.id === 'none' || !free || isItemUnlocked(economy, 'accessory', a.id);
              const selected = activeAccId === a.id;
              const thumb = accThumbUrl(a.id);
              const locAcc = getLocalizedAccessory(a, lang);
              const name = a.id === 'none' ? ui.noneOption : locAcc.name;
              const culture = a.id === 'none' ? '' : locAcc.culture;
              return (
                <button
                  key={a.id}
                  type="button"
                  className={`wardrobe-card${selected ? ' is-selected' : ''}${!unlocked ? ' is-locked' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!unlocked) {
                      onRequestUnlock('accessory');
                      return;
                    }
                    onSelectAccessory(a.id);
                  }}
                >
                  <span className="wardrobe-thumb">
                    {thumb && !brokenImgs[thumb] ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={thumb} alt={name} loading="lazy" onError={() => markBroken(thumb)} />
                    ) : (
                      <Sparkles size={18} aria-hidden="true" />
                    )}
                    {selected && <i className="wardrobe-check" aria-hidden="true"><Check size={12} /></i>}
                    {!unlocked && (
                      <i className="wardrobe-lock" aria-hidden="true">
                        <Lock size={11} /> {a.price}
                      </i>
                    )}
                  </span>
                  <strong className="wardrobe-card-name">{name}</strong>
                  {culture && <small className="wardrobe-card-meta">{unlocked ? culture : ui.lockedCoins(a.price)}</small>}
                </button>
              );
            })}
          </div>
        )}

        {tab === 'lighting' && (
          <div className="wardrobe-grid wardrobe-grid-compact">
            {(
              [
                ['morning', ui.lights.morning, Sun],
                ['golden', ui.lights.golden, Sunset],
                ['lantern', ui.lights.lantern, Moon],
              ] as const
            ).map(([id, label, Icon]) => {
              const selected = activeLight === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`wardrobe-card wardrobe-light-${id}${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    onSelectLight(id);
                    playGameSfx('sfx-bamboo-tap', 0.25);
                  }}
                >
                  <span className="wardrobe-thumb">
                    <Icon size={24} aria-hidden="true" />
                    {selected && <i className="wardrobe-check" aria-hidden="true"><Check size={12} /></i>}
                  </span>
                  <strong className="wardrobe-card-name">{label}</strong>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'finishes' && (
          <div className="wardrobe-grid wardrobe-grid-compact">
            <button
              type="button"
              className={`wardrobe-card${activeFinish === null ? ' is-selected' : ''}`}
              aria-pressed={activeFinish === null}
              onClick={() => onSelectFinish(null)}
            >
              <span className="wardrobe-thumb">
                <Sparkles size={20} aria-hidden="true" />
                {activeFinish === null && <i className="wardrobe-check" aria-hidden="true"><Check size={12} /></i>}
              </span>
              <strong className="wardrobe-card-name">{ui.finishDefault}</strong>
            </button>
            {STUDIO_FINISHES.map((fin) => {
              const unlocked = isItemUnlocked(economy, 'finish', fin.id);
              const selected = activeFinish === fin.id;
              const name = getLocalizedFinish(fin, lang).name;
              return (
                <button
                  key={fin.id}
                  type="button"
                  className={`wardrobe-card${selected ? ' is-selected' : ''}${!unlocked ? ' is-locked' : ''}`}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!unlocked) {
                      onRequestUnlock('finish');
                      return;
                    }
                    onSelectFinish(fin.id);
                  }}
                >
                  <span className="wardrobe-thumb">
                    <Sparkles size={20} aria-hidden="true" />
                    {selected && <i className="wardrobe-check" aria-hidden="true"><Check size={12} /></i>}
                    {!unlocked && (
                      <i className="wardrobe-lock" aria-hidden="true">
                        <Lock size={11} /> {fin.price}
                      </i>
                    )}
                  </span>
                  <strong className="wardrobe-card-name">{name}</strong>
                  <small className="wardrobe-card-meta">{selected ? ui.selected : unlocked ? '' : ui.lockedCoins(fin.price)}</small>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
