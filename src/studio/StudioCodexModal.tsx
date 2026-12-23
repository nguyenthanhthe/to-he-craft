'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Flame, Palette, Sparkles, X } from 'lucide-react';
import { FOLK_PIGMENTS, type PigmentId } from '@/atelier/engine/pigmentRecipes';
import type { StudioLang } from './copy';
import {
  BOTANICAL_DYE_RECIPES,
  getCodexUi,
  HERITAGE_CHAPTERS,
  STUDIO_FESTIVALS,
  type StudioFestivalId,
} from './culturalCodex';

export type CodexTab = 'heritage' | 'dyes' | 'festivals';

export interface StudioCodexModalProps {
  open: boolean;
  lang: StudioLang;
  activeFestival: StudioFestivalId;
  onSelectFestival: (id: StudioFestivalId) => void;
  onApplyDyeRecipe?: (p1: PigmentId, p2: PigmentId, blendName: string) => void;
  onClose: () => void;
}

export function StudioCodexModal({
  open,
  lang,
  activeFestival,
  onSelectFestival,
  onApplyDyeRecipe,
  onClose,
}: StudioCodexModalProps) {
  const [tab, setTab] = useState<CodexTab>('heritage');
  const ui = getCodexUi(lang);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    queueMicrotask(() => closeRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const isVi = lang === 'vi';

  return (
    <div
      className="stitch-shop-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="stitch-shop-modal stitch-codex-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stitch-codex-title"
      >
        <div className="stitch-shop-head">
          <div>
            <h2 id="stitch-codex-title" className="stitch-codex-heading">
              <BookOpen size={18} aria-hidden="true" /> {ui.title}
            </h2>
            <p className="stitch-shop-sub">{ui.subtitle}</p>
          </div>
          <div className="stitch-shop-head-right">
            <button
              ref={closeRef}
              type="button"
              className="stitch-shop-close"
              aria-label={ui.close}
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="stitch-shop-tabs" role="tablist" aria-label={ui.title}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'heritage'}
            onClick={() => setTab('heritage')}
          >
            {ui.tabHeritage}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'dyes'}
            onClick={() => setTab('dyes')}
          >
            {ui.tabDyes}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'festivals'}
            onClick={() => setTab('festivals')}
          >
            {ui.tabFestivals}
          </button>
        </div>

        <div className="stitch-codex-body" role="tabpanel">
          {tab === 'heritage' && (
            <div className="stitch-shop-grid">
              {HERITAGE_CHAPTERS.map((chapter) => (
                <article key={chapter.id} className="stitch-shop-card">
                  <div className="stitch-shop-card-top">
                    <strong>{isVi ? chapter.titleVi : chapter.titleEn}</strong>
                    <span className="stitch-shop-tag">
                      {isVi ? chapter.tagVi : chapter.tagEn}
                    </span>
                  </div>
                  <p>{isVi ? chapter.bodyVi : chapter.bodyEn}</p>
                </article>
              ))}
            </div>
          )}

          {tab === 'dyes' && (
            <div className="stitch-codex-dyes">
              <h3 className="stitch-codex-section-label">
                <Palette size={14} aria-hidden="true" /> {ui.rawPigmentsHeading}
              </h3>
              <div className="stitch-shop-grid">
                {FOLK_PIGMENTS.map((pigment) => (
                  <article key={pigment.id} className="stitch-shop-card">
                    <div className="stitch-shop-card-top">
                      <strong>
                        <span
                          className="stitch-dye-swatch"
                          style={{ backgroundColor: pigment.hex }}
                          aria-hidden="true"
                        />
                        {isVi ? pigment.nameVi : pigment.nameEn}
                      </strong>
                      <span className="stitch-shop-tag">
                        {isVi ? pigment.sourceVi : pigment.sourceEn}
                      </span>
                    </div>
                    <p>{isVi ? pigment.loreVi : pigment.loreEn}</p>
                  </article>
                ))}
              </div>

              <h3 className="stitch-codex-section-label">
                <Sparkles size={14} aria-hidden="true" /> {ui.curatedBlendsHeading}
              </h3>
              <div className="stitch-shop-grid">
                {BOTANICAL_DYE_RECIPES.map((recipe) => {
                  const blendName = isVi ? recipe.blend.nameVi : recipe.blend.nameEn;
                  return (
                    <article key={recipe.id} className="stitch-shop-card">
                      <div className="stitch-shop-card-top">
                        <strong>
                          <span
                            className="stitch-dye-swatch"
                            style={{ backgroundColor: recipe.blend.hex }}
                            aria-hidden="true"
                          />
                          {blendName}
                        </strong>
                        <span className="stitch-shop-tag">
                          {isVi ? recipe.sourceVi : recipe.sourceEn}
                        </span>
                      </div>
                      {onApplyDyeRecipe && (
                        <button
                          type="button"
                          className="stitch-shop-btn"
                          onClick={() => onApplyDyeRecipe(recipe.p1, recipe.p2, blendName)}
                        >
                          <Palette size={13} aria-hidden="true" /> {ui.tryBlend}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'festivals' && (
            <div className="stitch-shop-grid">
              {STUDIO_FESTIVALS.map((festival) => {
                const isActive = activeFestival === festival.id;
                return (
                  <article key={festival.id} className="stitch-shop-card">
                    <div className="stitch-shop-card-top">
                      <strong>
                        <Flame size={14} aria-hidden="true" />{' '}
                        {isVi ? festival.nameVi : festival.nameEn}
                      </strong>
                      <span className="stitch-shop-tag">
                        {isVi ? festival.seasonVi : festival.seasonEn}
                      </span>
                    </div>
                    <div className="stitch-festival-swatches" aria-hidden="true">
                      {festival.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="stitch-dye-swatch"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <p>{isVi ? festival.descVi : festival.descEn}</p>
                    <button
                      type="button"
                      className={`stitch-shop-btn${isActive ? ' is-equipped' : ' is-unlock'}`}
                      disabled={isActive}
                      onClick={() => onSelectFestival(festival.id)}
                    >
                      {isActive ? (
                        <>
                          <Check size={14} aria-hidden="true" /> {ui.activeFestival}
                        </>
                      ) : (
                        ui.applyFestival
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
