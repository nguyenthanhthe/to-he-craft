'use client';

/**
 * Bilingual Craft & 6-Language Phrase Passport Drawer (`tohe-atelier-v1`).
 * Houses unlocked multilingual phrases with TTS replay, player's Tò He Shelf,
 * authentic 5 botanical pigment heritage cards, and subtle links to `/stage` & `/study`.
 */
import Link from 'next/link';
import { useId, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  Languages,
  Palette,
  Presentation,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { getUlisLangMeta } from '@/atelier/data/atelierCatalog';
import { getAtelierCopy, type Locale } from '@/atelier/data/i18n';
import { FOLK_PIGMENTS } from '@/atelier/engine/pigmentRecipes';
import {
  useAtelierStore,
  type SavedFigurineItem,
} from '@/atelier/store/atelier-store';
import { Drawer, TabPanel, Tabs, type TabItem } from '@/components/ui';
import { MiniFigurineCanvas } from './ClayBenchCanvas';
import { playTileTap } from '@/lib/audioFeedback';
import { ROUTES } from '@/lib/routes';
import { speakInLanguage } from '@/lib/speech';
import { cn } from '@/lib/utils';

type PassportTab = 'phrases' | 'shelf' | 'pigments';

interface PassportDrawerProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
  onExportSaved: (item: SavedFigurineItem) => void;
}

export function PassportDrawer({
  open,
  locale,
  onClose,
  onExportSaved,
}: PassportDrawerProps) {
  const copy = getAtelierCopy(locale);
  const [tab, setTab] = useState<PassportTab>('phrases');
  const tabsId = useId();
  const unlockedPhrases = useAtelierStore((s) => s.unlockedPhrases);
  const savedCollection = useAtelierStore((s) => s.savedCollection);

  const tabItems: readonly TabItem<PassportTab>[] = [
    {
      id: 'phrases',
      label: copy.passportPhrasesTab,
      icon: <Languages className="size-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'shelf',
      label: copy.passportShelfTab,
      icon: <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'pigments',
      label: copy.passportPigmentsTab,
      icon: <Palette className="size-3.5 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.passportTitle}
      closeLabel={copy.postcardClose}
      icon={<BookOpen className="size-5 shrink-0 text-[#E11D48]" aria-hidden="true" />}
      subtitle={
        <p className="font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
          {unlockedPhrases.length}/12 · {savedCollection.length} Tò He
        </p>
      }
      footer={
        <footer className="space-y-1.5 border-t border-[#E2DFD5] bg-white p-3">
          <Link
            href={ROUTES.STAGE}
            onClick={onClose}
            className="flex min-h-10 items-center justify-between rounded-xl border border-[#E11D48]/30 bg-[#FFF1F2] px-3 text-xs font-bold text-[#E11D48] hover:bg-[#FFE4E6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <span className="inline-flex items-center gap-2">
              <Presentation className="size-4" aria-hidden="true" />
              <span>{copy.navStageWall}</span>
            </span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href={ROUTES.STUDY}
            onClick={onClose}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E2DFD5] bg-[#FAF8F2] px-2 text-[11px] font-bold text-[#334155] hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <BookOpen className="size-3.5" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Phòng Học Ngôn Ngữ (/study)' : 'Language Study Lab'}</span>
          </Link>
        </footer>
      }
    >
      {/* Tabs */}
      <Tabs
        items={tabItems}
        active={tab}
        idPrefix={tabsId}
        ariaLabel={copy.passportTitle}
        onChange={(nextTab) => {
          playTileTap();
          setTab(nextTab);
        }}
        className="grid grid-cols-3 gap-1.5 border-b border-[#E2DFD5] bg-white px-3 py-2"
        getTabClassName={(_item, isActive) =>
          cn(
            'inline-flex min-h-10 cursor-pointer items-center justify-center gap-1 rounded-xl border text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]',
            isActive
              ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
              : 'border-[#E2DFD5] bg-[#FAF8F2] text-[#475569] hover:text-[#0F172A]',
          )
        }
      />

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3.5">
        <TabPanel id="phrases" active={tab} idPrefix={tabsId} className="space-y-2.5">
          {unlockedPhrases.length === 0 ? (
            <div className="bento-card p-6 text-center text-xs text-[#475569]">
              {copy.passportEmptyPhrases}
            </div>
          ) : (
            unlockedPhrases.map((entry) => {
              const langMeta = getUlisLangMeta(entry.lang);
              return (
                <div key={entry.orderId} className="bento-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold"
                        style={{
                          backgroundColor: langMeta.softBgHex,
                          color: langMeta.accentHex,
                        }}
                      >
                        {langMeta.code}
                      </span>
                      <span className="text-xs font-bold text-[#0F172A]">
                        {entry.guestName}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={cn(
                            'size-3.5',
                            n <= entry.stars
                              ? 'fill-[#EAB308] text-[#CA8A04]'
                              : 'text-[#CBD5E1]',
                          )}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A]">{entry.native}</p>
                      <p className="font-mono text-[11px] text-[#1D4ED8]">
                        {entry.romanization}
                      </p>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {locale === 'vi' ? entry.glossVi : entry.glossEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakInLanguage(entry.native, entry.lang, 0.9)}
                      aria-label={copy.listenBtn}
                      className="tactile-btn min-h-10 min-w-10 shrink-0 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-[#FAF8F2] text-[#1D4ED8]"
                    >
                      <Volume2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </TabPanel>

        <TabPanel id="shelf" active={tab} idPrefix={tabsId}>
          {savedCollection.length === 0 ? (
            <div className="bento-card p-6 text-center text-xs text-[#475569]">
              {copy.passportEmptyShelf}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {savedCollection.map((item) => (
                <div
                  key={item.id}
                  className="bento-card flex flex-col items-center gap-2 p-2.5 text-center"
                >
                  <MiniFigurineCanvas dna={item.dna} size={112} />
                  <p className="line-clamp-1 text-xs font-bold text-[#0F172A]">
                    {locale === 'vi' ? item.labelVi : item.labelEn}
                  </p>
                  <button
                    type="button"
                    onClick={() => onExportSaved(item)}
                    className="tactile-btn min-h-10 w-full gap-1 rounded-lg border-[#1D4ED8] border-b-[#1E40AF] bg-white px-2 text-[11px] font-bold text-[#1D4ED8] hover:bg-[#EFF6FF]"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    <span>{copy.freeSavePostcard}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </TabPanel>

        <TabPanel id="pigments" active={tab} idPrefix={tabsId} className="space-y-2">
          {FOLK_PIGMENTS.map((pig) => (
            <div key={pig.id} className="bento-card flex items-start gap-3 p-3">
              <span
                className="mt-0.5 size-10 shrink-0 rounded-full border border-black/15 shadow-inner"
                style={{
                  background: `radial-gradient(circle at 32% 30%, ${pig.highlightHex}, ${pig.hex} 62%, ${pig.shadowHex})`,
                }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-serif text-sm font-bold text-[#0F172A]">
                    {locale === 'vi' ? pig.nameVi : pig.nameEn}
                  </p>
                  <button
                    type="button"
                    onClick={() => speakInLanguage(pig.nameVi, 'vi', 0.9)}
                    aria-label={`${copy.listenViBtn}: ${pig.nameVi}`}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[#E2DFD5] bg-[#FAF8F2] text-[#E11D48] hover:border-[#E11D48] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    <Volume2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-[11px] font-semibold text-[#1D4ED8]">
                  {locale === 'vi' ? pig.sourceVi : pig.sourceEn}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">
                  {locale === 'vi' ? pig.loreVi : pig.loreEn}
                </p>
              </div>
            </div>
          ))}
        </TabPanel>
      </div>
    </Drawer>
  );
}
