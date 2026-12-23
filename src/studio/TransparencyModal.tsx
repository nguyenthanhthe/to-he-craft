'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, FileCheck2, ShieldCheck, X } from 'lucide-react';
import { CULTURAL_GLOSSARY } from './culturalGlossary';
import { ASSET_DISCLOSURES, HERITAGE_VS_FICTION, VERIFIED_SOURCES } from './transparencyData';

type TabId = 'sources' | 'glossary' | 'assets' | 'license';

export function TransparencyModal({
  open,
  vi,
  onClose,
}: {
  open: boolean;
  vi: boolean;
  onClose: () => void;
}) {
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

  const tabs: { id: TabId; labelVi: string; labelEn: string }[] = [
    { id: 'sources', labelVi: 'Nguồn văn hóa', labelEn: 'Sources' },
    { id: 'glossary', labelVi: 'Từ điển nghĩa', labelEn: 'Glossary' },
    { id: 'assets', labelVi: 'Tài sản & Mã', labelEn: 'Assets' },
    { id: 'license', labelVi: 'Giấy phép & AI', labelEn: 'License & AI' },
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
              {vi ? 'Tò He Studio · ULIS Innovation 2026' : 'Tò He Studio · ULIS Innovation 2026'}
            </p>
            <h2 id="transparency-modal-title">
              {vi ? 'Nguồn tư liệu & Minh bạch' : 'Sources & Transparency'}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="info-modal-close"
            aria-label={vi ? 'Đóng bảng minh bạch' : 'Close transparency panel'}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div
          className="info-modal-tabs"
          role="tablist"
          aria-label={vi ? 'Mục minh bạch' : 'Transparency sections'}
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
              {vi ? item.labelVi : item.labelEn}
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
                <h3>{vi ? 'Phân định kiến thức nghề & sáng tác' : 'Verified Craft vs. Game Fiction'}</h3>
                <ul className="info-list">
                  {HERITAGE_VS_FICTION.map((row) => (
                    <li key={row.id} className="info-card-row">
                      <span className={`info-pill is-${row.kind}`}>
                        {row.kind === 'heritage'
                          ? vi ? 'Kiến thức có nguồn' : 'Sourced heritage'
                          : vi ? 'Sáng tác trò chơi' : 'Game fiction'}
                      </span>
                      <p>{vi ? row.vi : row.en}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="info-section">
                <h3>{vi ? 'Nguồn báo chí & tư liệu đã đối chiếu' : 'Verified Press & Cultural Sources'}</h3>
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
                {vi
                  ? 'Giải thích ý nghĩa văn hóa Việt – Anh (không dịch từng chữ)'
                  : 'Cultural Meaning Guide (not literal word-for-word translation)'}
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
              <h3>{vi ? 'Tài sản & Công nghệ sử dụng' : 'Assets & Technology Stack'}</h3>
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
                {vi ? 'Giấy phép mở & Minh bạch AI' : 'Open License & AI Disclosure'}
              </h3>
              <div className="info-card-row">
                <strong>{vi ? ASSET_DISCLOSURES[3].nameVi : ASSET_DISCLOSURES[3].nameEn}</strong>
                <p>{vi ? ASSET_DISCLOSURES[3].detailVi : ASSET_DISCLOSURES[3].detailEn}</p>
              </div>
              <p className="info-footnote">
                {vi
                  ? 'Toàn bộ tên người nhận trên thiệp và phiếu cảm nhận chỉ lưu cục bộ trên trình duyệt của thiết bị, không gửi lên máy chủ bên ngoài.'
                  : 'Recipient names on gift cards and feedback entries are stored strictly on-device in localStorage and are never sent to external servers.'}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
