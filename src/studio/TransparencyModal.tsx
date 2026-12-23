'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, FileCheck2, ShieldCheck, X } from 'lucide-react';
import type { StudioLang } from './copy';
import { CULTURAL_GLOSSARY } from './culturalGlossary';
import { getStudioUi } from './studioI18n';
import { ASSET_DISCLOSURES, HERITAGE_VS_FICTION, VERIFIED_SOURCES } from './transparencyData';

type TabId = 'sources' | 'glossary' | 'assets' | 'license';

export function TransparencyModal({
  open,
  lang,
  onClose,
}: {
  open: boolean;
  lang: StudioLang;
  onClose: () => void;
}) {
  const vi = lang === 'vi';
  const ui = getStudioUi(lang).transparency;
  const [tab, setTab] = useState<TabId>('sources');
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    queueMicrotask(() => closeBtnRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      openerRef.current?.focus();
    };
  }, [onClose, open]);

  if (!open) return null;

  const tabs: { id: TabId; label: string }[] = [
    { id: 'sources', label: ui.tabs[0] },
    { id: 'glossary', label: ui.tabs[1] },
    { id: 'assets', label: ui.tabs[2] },
    { id: 'license', label: ui.tabs[3] },
  ];

  return (
    <div
      className="info-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transparency-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="info-modal-card">
        <header className="info-modal-head">
          <div>
            <p className="info-modal-eyebrow">
              <ShieldCheck size={15} aria-hidden="true" />
              {ui.eyebrow}
            </p>
            <h2 id="transparency-modal-title">{ui.title}</h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="info-modal-close"
            aria-label={ui.closeAria}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div
          className="info-modal-tabs"
          role="tablist"
          aria-label={ui.title}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const idx = tabs.findIndex((t) => t.id === tab);
            const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            setTab(tabs[nextIdx].id);
          }}
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              id={`transparency-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={`transparency-panel-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className="info-modal-body"
          id={`transparency-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`transparency-tab-${tab}`}
          tabIndex={0}
        >
          {tab === 'sources' && (
            <>
              <section className="info-section">
                <h3>{ui.heritageHeading}</h3>
                <ul className="info-list">
                  {HERITAGE_VS_FICTION.map((row) => (
                    <li key={row.id} className="info-card-row">
                      <span className={`info-pill is-${row.kind}`}>
                        {row.kind === 'heritage' ? ui.heritageBadge : ui.fictionBadge}
                      </span>
                      <p>{vi ? row.vi : row.en}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="info-section">
                <h3>{ui.sourcesHeading}</h3>
                <ul className="info-list">
                  {VERIFIED_SOURCES.map((src) => (
                    <li key={src.id} className="info-card-row">
                      <div className="info-source-head">
                        <strong>{vi ? src.publisherVi : src.publisherEn}</strong>
                        <span>{src.date}</span>
                      </div>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="info-source-link"
                      >
                        {src.title}
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                      <p>{vi ? src.scopeVi : src.scopeEn}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          {tab === 'glossary' && (
            <section className="info-section">
              <h3>
                <BookOpen size={16} aria-hidden="true" />
                {ui.glossaryHeading}
              </h3>
              <ul className="info-glossary-grid">
                {CULTURAL_GLOSSARY.map((entry) => (
                  <li key={entry.id} className="info-card-row">
                    <div className="info-source-head">
                      <strong>{vi ? entry.termVi : entry.termEn}</strong>
                      <span className="info-phonetic">/{entry.pronunciation}/</span>
                    </div>
                    <p>{vi ? entry.meaningVi : entry.meaningEn}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tab === 'assets' && (
            <section className="info-section">
              <h3>{ui.assetsHeading}</h3>
              <ul className="info-list">
                {ASSET_DISCLOSURES.slice(0, 3).map((item) => (
                  <li key={item.id} className="info-card-row">
                    <strong>{vi ? item.nameVi : item.nameEn}</strong>
                    <p>{vi ? item.detailVi : item.detailEn}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tab === 'license' && (
            <section className="info-section">
              <h3>
                <FileCheck2 size={16} aria-hidden="true" />
                {ui.licenseHeading}
              </h3>
              <div className="info-card-row">
                <strong>{vi ? ASSET_DISCLOSURES[3].nameVi : ASSET_DISCLOSURES[3].nameEn}</strong>
                <p>{vi ? ASSET_DISCLOSURES[3].detailVi : ASSET_DISCLOSURES[3].detailEn}</p>
              </div>
              <p className="info-footnote">{ui.localPrivacyNote}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
