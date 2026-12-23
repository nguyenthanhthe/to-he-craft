'use client';

import { useEffect, useRef } from 'react';
import { Check, Coins, Lock, Sparkles, X } from 'lucide-react';
import { STUDIO_COPY, type StudioLang } from './copy';
import { getStudioUi } from './studioI18n';
import {
  isItemUnlocked,
  STUDIO_FINISHES,
  type ShopItemKind,
  type StudioEconomyState,
  type StudioFinishId,
} from './studioEconomy';
import {
  STUDIO_ACCESSORIES,
  STUDIO_FIGURINES,
  type StudioAccessoryId,
  type StudioBaseId,
} from './worldCatalog';

export interface StudioShopModalProps {
  open: boolean;
  lang: StudioLang;
  activeTab: ShopItemKind;
  onTabChange: (tab: ShopItemKind) => void;
  economy: StudioEconomyState;
  equippedBaseId: StudioBaseId;
  equippedAccId: StudioAccessoryId;
  equippedFinishId: StudioFinishId | null;
  onUnlock: (kind: ShopItemKind, id: string, price: number) => void;
  onEquipBase: (id: StudioBaseId) => void;
  onEquipAccessory: (id: StudioAccessoryId) => void;
  onEquipFinish: (id: StudioFinishId) => void;
  onClose: () => void;
  ordersMode?: boolean;
}

const SHOP_TABS: readonly ShopItemKind[] = ['base', 'accessory', 'finish'];

export function StudioShopModal({
  open,
  lang,
  activeTab,
  onTabChange,
  economy,
  equippedBaseId,
  equippedAccId,
  equippedFinishId,
  onUnlock,
  onEquipBase,
  onEquipAccessory,
  onEquipFinish,
  onClose,
  ordersMode = false,
}: StudioShopModalProps) {
  const copy = STUDIO_COPY[lang];
  const ui = getStudioUi(lang).workshop;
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

  const worldFigurines = STUDIO_FIGURINES.filter((f) => f.price > 0);
  const worldAccessories = STUDIO_ACCESSORIES.filter((a) => a.price > 0);

  return (
    <div
      className="stitch-shop-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="stitch-shop-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stitch-shop-title"
      >
        <div className="stitch-shop-head">
          <div>
            <h2 id="stitch-shop-title">{copy.shopTitle}</h2>
            <p className="stitch-shop-sub">{ordersMode ? ui.ordersOnlyNotice : copy.shopSubtitle}</p>
          </div>
          <div className="stitch-shop-head-right">
            <span className="stitch-coin-pill" aria-label={copy.coinsLabel}>
              <Coins size={15} aria-hidden="true" />
              <strong>{economy.coins}</strong>
            </span>
            <button
              ref={closeRef}
              type="button"
              className="stitch-shop-close"
              aria-label={copy.shopClose}
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="stitch-shop-tabs" role="tablist" aria-label={copy.shopTitle}>
          {SHOP_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => onTabChange(tab)}
            >
              {copy.shopTabs[tab]}
            </button>
          ))}
        </div>

        <div className="stitch-shop-grid" role="tabpanel">
          {activeTab === 'base' &&
            worldFigurines.map((item) => {
              const unlocked = isItemUnlocked(economy, 'base', item.id);
              const equipped = unlocked && equippedBaseId === item.id;
              const canAfford = economy.coins >= item.price;
              return (
                <article key={item.id} className="stitch-shop-card">
                  <div className="stitch-shop-card-top">
                    <strong>{lang === 'vi' ? item.nameVi : item.nameEn}</strong>
                    <span className="stitch-shop-tag">
                      {lang === 'vi' ? item.countryVi : item.countryEn}
                    </span>
                  </div>
                  <p>{lang === 'vi' ? item.meaningVi : item.meaningEn}</p>
                  {unlocked ? (
                    <button
                      type="button"
                      className={`stitch-shop-btn${equipped ? ' is-equipped' : ''}`}
                      disabled={equipped}
                      onClick={() => onEquipBase(item.id)}
                    >
                      {equipped ? (
                        <>
                          <Check size={14} aria-hidden="true" /> {copy.shopEquipped}
                        </>
                      ) : (
                        copy.shopEquip
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="stitch-shop-btn is-unlock"
                      disabled={!canAfford}
                      title={!canAfford ? copy.shopNotEnoughCoins : undefined}
                      onClick={() => onUnlock('base', item.id, item.price)}
                    >
                      <Lock size={14} aria-hidden="true" /> {copy.shopUnlock(item.price)}
                    </button>
                  )}
                </article>
              );
            })}

          {activeTab === 'accessory' &&
            worldAccessories.map((item) => {
              const unlocked = isItemUnlocked(economy, 'accessory', item.id);
              const equipped = unlocked && equippedAccId === item.id;
              const canAfford = economy.coins >= item.price;
              return (
                <article key={item.id} className="stitch-shop-card">
                  <div className="stitch-shop-card-top">
                    <strong>{lang === 'vi' ? item.nameVi : item.nameEn}</strong>
                    <span className="stitch-shop-tag">
                      {lang === 'vi' ? item.cultureVi : item.cultureEn}
                    </span>
                  </div>
                  <p>{lang === 'vi' ? item.heritageVi : item.heritageEn}</p>
                  {unlocked ? (
                    <button
                      type="button"
                      className={`stitch-shop-btn${equipped ? ' is-equipped' : ''}`}
                      disabled={equipped}
                      onClick={() => onEquipAccessory(item.id)}
                    >
                      {equipped ? (
                        <>
                          <Check size={14} aria-hidden="true" /> {copy.shopEquipped}
                        </>
                      ) : (
                        copy.shopEquip
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="stitch-shop-btn is-unlock"
                      disabled={!canAfford}
                      title={!canAfford ? copy.shopNotEnoughCoins : undefined}
                      onClick={() => onUnlock('accessory', item.id, item.price)}
                    >
                      <Lock size={14} aria-hidden="true" /> {copy.shopUnlock(item.price)}
                    </button>
                  )}
                </article>
              );
            })}

          {activeTab === 'finish' &&
            STUDIO_FINISHES.map((item) => {
              const unlocked = isItemUnlocked(economy, 'finish', item.id);
              const equipped = unlocked && equippedFinishId === item.id;
              const canAfford = economy.coins >= item.price;
              return (
                <article key={item.id} className="stitch-shop-card">
                  <div className="stitch-shop-card-top">
                    <strong>
                      <Sparkles size={14} aria-hidden="true" />{' '}
                      {lang === 'vi' ? item.nameVi : item.nameEn}
                    </strong>
                    <span className="stitch-shop-tag">
                      {lang === 'vi' ? item.cultureVi : item.cultureEn}
                    </span>
                  </div>
                  <p>{lang === 'vi' ? item.descVi : item.descEn}</p>
                  {unlocked ? (
                    <button
                      type="button"
                      className={`stitch-shop-btn${equipped ? ' is-equipped' : ''}`}
                      disabled={equipped}
                      onClick={() => onEquipFinish(item.id)}
                    >
                      {equipped ? (
                        <>
                          <Check size={14} aria-hidden="true" /> {copy.shopEquipped}
                        </>
                      ) : (
                        copy.shopEquip
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="stitch-shop-btn is-unlock"
                      disabled={!canAfford}
                      title={!canAfford ? copy.shopNotEnoughCoins : undefined}
                      onClick={() => onUnlock('finish', item.id, item.price)}
                    >
                      <Lock size={14} aria-hidden="true" /> {copy.shopUnlock(item.price)}
                    </button>
                  )}
                </article>
              );
            })}
        </div>
      </div>
    </div>
  );
}
