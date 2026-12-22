'use client';

import { encode } from 'uqr';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ClipboardCopy,
  Download,
  ExternalLink,
  Loader2,
  Play,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type { Difficulty } from '@/types';
import {
  CUSTOM_QUEST_STORAGE_PREFIX,
  normalizeCustomQuestToCampaign,
  registerCustomCampaign,
} from '@/data/scenarios';
import {
  LANGUAGE_META,
  PRESET_TOPICS,
  STUDIO_DIFFICULTIES,
  detectLanguageFromTopic,
  generateDeterministicQuest,
  type GeneratedCampaignDraft,
  type GeneratedCardPreview,
  type GeneratedTurnPreview,
  type PresetTopic,
  type StudioLanguageKey,
} from '@/data/studio-templates';
import { getStudioModalCopy } from '@/i18n/studioModal';
import { useGameLang } from '@/i18n/types';
import { cn } from '@/lib/utils';
import { Button, Field, Input, Modal, Select } from '@/components/ui';

export {
  generateDeterministicQuest,
  type GeneratedCampaignDraft,
  type GeneratedCardPreview,
  type GeneratedTurnPreview,
  type StudioLanguageKey,
};

function StudioQrMatrix({
  value,
  size = 140,
  ariaLabel,
}: {
  value: string;
  size?: number;
  ariaLabel: string;
}) {
  const { path, modules } = useMemo(() => {
    const qr = encode(value, { border: 1, ecc: 'M' });
    let d = '';
    for (let y = 0; y < qr.size; y += 1) {
      for (let x = 0; x < qr.size; x += 1) {
        if (qr.data[y][x]) d += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { path: d, modules: qr.size };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      viewBox={`0 0 ${modules} ${modules}`}
      width={size}
      height={size}
      className="rounded-lg border border-[#E2DFD5] bg-white p-1"
    >
      <path d={path} fill="#0F172A" />
    </svg>
  );
}

export function QuestStudioModal({
  open,
  onClose,
  onSaveDraft,
}: {
  open: boolean;
  onClose: () => void;
  onSaveDraft?: (draft: GeneratedCampaignDraft) => void;
}) {
  const router = useRouter();
  const uiLang = useGameLang();
  const copy = getStudioModalCopy(uiLang);

  const [topic, setTopic] = useState(PRESET_TOPICS[0].topic);
  const [lang, setLang] = useState<StudioLanguageKey>('fr');
  const [difficulty, setDifficulty] = useState<Difficulty>(STUDIO_DIFFICULTIES.medium);
  const [activeTurn, setActiveTurn] = useState<number>(1);
  const [selectedCardId, setSelectedCardId] = useState<string>('fr-t1-c');
  const [copiedJson, setCopiedJson] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [genMode, setGenMode] = useState<'offline' | 'llm'>('offline');
  const [studioNotice, setStudioNotice] = useState<{
    tone: 'info' | 'warning';
    message: string;
  } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishedShare, setPublishedShare] = useState<{
    id: string;
    url: string;
  } | null>(null);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);

  const [draft, setDraft] = useState<GeneratedCampaignDraft>(() =>
    generateDeterministicQuest(PRESET_TOPICS[0].topic, 'fr', STUDIO_DIFFICULTIES.medium),
  );

  const runAiGenerator = async (
    nextTopic = topic,
    nextLang = lang,
    nextDiff = difficulty,
  ) => {
    const cleanTopic = nextTopic.trim() || PRESET_TOPICS[0].topic;
    const autoLang = detectLanguageFromTopic(cleanTopic, nextLang);
    setLang(autoLang);
    setGeneratingAi(true);
    setStudioNotice(null);
    setPublishedShare(null);
    setSavedNotice(false);

    const fallbackDraft = generateDeterministicQuest(cleanTopic, autoLang, nextDiff);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch('/api/quests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          action: 'generate',
          topic: cleanTopic,
          languageKey: autoLang,
          difficulty: nextDiff,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          draft?: Partial<GeneratedCampaignDraft>;
          mode?: string;
        };
        const d = data.draft;
        if (d && Array.isArray(d.turns) && d.turns.length > 0) {
          const meta = LANGUAGE_META[autoLang];
          const hydrated: GeneratedCampaignDraft = {
            ...fallbackDraft,
            ...d,
            id: d.id || `ai-${autoLang}-${Date.now()}`,
            topic: d.topic || cleanTopic,
            languageKey: autoLang,
            languageCode: d.languageCode || meta.code,
            languageLabel: d.languageLabel || meta.label,
            facultyLabel: d.facultyLabel || meta.faculty,
            difficulty: nextDiff,
            npcName: d.npcName || meta.defaultNpc,
            npcRole: d.npcRole || meta.defaultRole,
            turns: d.turns.slice(0, 4).map((t, idx) => ({
              ...fallbackDraft.turns[idx],
              ...t,
              turnNumber: idx + 1,
            })) as GeneratedCampaignDraft['turns'],
          };
          setDraft(hydrated);
          setActiveTurn(1);
          setSelectedCardId(hydrated.turns[0].cards[2].id);
          setGenMode(data.mode === 'llm' ? 'llm' : 'offline');
          setStudioNotice({
            tone: 'info',
            message: copy.noticeLlmOk,
          });
          return;
        }
      }

      setDraft(fallbackDraft);
      setActiveTurn(1);
      setSelectedCardId(fallbackDraft.turns[0].cards[2].id);
      setGenMode('offline');
      setStudioNotice({
        tone: 'warning',
        message: copy.noticeLlmFallback,
      });
    } catch {
      setDraft(fallbackDraft);
      setActiveTurn(1);
      setSelectedCardId(fallbackDraft.turns[0].cards[2].id);
      setGenMode('offline');
      setStudioNotice({
        tone: 'warning',
        message: copy.noticeOfflineFallback,
      });
    } finally {
      window.clearTimeout(timeoutId);
      setGeneratingAi(false);
    }
  };

  const applyOfflineDraft = (
    nextTopic = topic,
    nextLang = lang,
    nextDiff = difficulty,
  ) => {
    const generated = generateDeterministicQuest(nextTopic, nextLang, nextDiff);
    setDraft(generated);
    setActiveTurn(1);
    setSelectedCardId(generated.turns[0].cards[2].id);
    setGenMode('offline');
    setPublishedShare(null);
    setSavedNotice(false);
    setStudioNotice(null);
  };

  const applyPreset = (p: PresetTopic) => {
    setTopic(p.topic);
    setLang(p.lang);
    setDifficulty(p.difficulty);
    applyOfflineDraft(p.topic, p.lang, p.difficulty);
  };

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft, null, 2));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setCopiedJson(false);
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tohe-studio-${draft.languageKey}-4turns.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToBank = () => {
    onSaveDraft?.(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handlePlayNow = () => {
    const playId = publishedShare?.id ?? (draft.id || `studio-${draft.languageKey}-${Date.now()}`);
    const normalized = normalizeCustomQuestToCampaign(draft, playId, {
      title: draft.topic,
      languageKey: draft.languageKey,
    });
    const payloadToStore = normalized ?? draft;
    try {
      window.sessionStorage.setItem(
        `${CUSTOM_QUEST_STORAGE_PREFIX}${playId}`,
        JSON.stringify(payloadToStore),
      );
    } catch {}
    if (normalized) {
      registerCustomCampaign(normalized);
    }
    onClose();
    router.push(`/play/custom?id=${encodeURIComponent(playId)}`);
  };

  const handlePublishQr = async () => {
    setPublishing(true);
    setStudioNotice(null);
    const normalized = normalizeCustomQuestToCampaign(draft, draft.id || `quest-${Date.now()}`, {
      title: draft.topic,
      languageKey: draft.languageKey,
    });
    const payload = normalized ?? draft;

    try {
      const res = await fetch('/api/quests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          title: draft.topic,
          languageKey: draft.languageKey,
          payload,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { id?: string; shareUrl?: string };
      if (!data.id) throw new Error('Missing quest id');

      const shareId = data.id;
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const absoluteUrl = `${origin}/play/custom?id=${encodeURIComponent(shareId)}`;

      try {
        window.sessionStorage.setItem(
          `${CUSTOM_QUEST_STORAGE_PREFIX}${shareId}`,
          JSON.stringify(normalized ? { ...normalized, id: shareId, landmarkId: shareId } : payload),
        );
      } catch {}

      setPublishedShare({ id: shareId, url: absoluteUrl });
      setStudioNotice({
        tone: 'info',
        message: copy.noticePublished(shareId),
      });
    } catch {
      setStudioNotice({
        tone: 'warning',
        message: copy.noticePublishOffline,
      });
    } finally {
      setPublishing(false);
    }
  };

  const copyShareUrl = async () => {
    if (!publishedShare) return;
    try {
      await navigator.clipboard.writeText(publishedShare.url);
      setCopiedShareUrl(true);
      window.setTimeout(() => setCopiedShareUrl(false), 2000);
    } catch {
      setCopiedShareUrl(false);
    }
  };

  const currentTurn =
    draft.turns.find((t) => t.turnNumber === activeTurn) ?? draft.turns[0];

  const inspectedCard =
    currentTurn.cards.find((c) => c.id === selectedCardId) ??
    currentTurn.cards[2];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="max-w-3xl"
      title={copy.modalTitle}
    >
      <div className="space-y-4 text-[#0F172A]">
        {/* Compact preset chips */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_TOPICS.map((p) => {
            const active = topic === p.topic;
            return (
              <button
                key={p.topic}
                type="button"
                onClick={() => applyPreset(p)}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition',
                  active
                    ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                    : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A] hover:border-[#94A3B8]',
                )}
              >
                {copy.presetTags[p.lang]}
              </button>
            );
          })}
        </div>

        {/* Compact inline form */}
        <div className="grid gap-2.5 rounded-xl border border-[#E2DFD5] bg-white p-3.5 sm:grid-cols-12 sm:items-end">
          <Field
            label={copy.topicLabel}
            className="sm:col-span-5"
            labelClassName="text-xs text-[#475569]"
          >
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="border-[#E2DFD5] bg-white text-sm text-[#0F172A]"
              placeholder={copy.topicPlaceholder}
            />
          </Field>
          <Field
            label={copy.langLabel}
            className="sm:col-span-3"
            labelClassName="text-xs text-[#475569]"
          >
            <Select
              value={lang}
              className="border-[#E2DFD5] bg-white text-sm text-[#0F172A]"
              onChange={(e) => {
                const nextLang = e.target.value as StudioLanguageKey;
                setLang(nextLang);
                applyOfflineDraft(topic, nextLang, difficulty);
              }}
            >
              <option value="fr">{copy.langOptions.fr}</option>
              <option value="kr">{copy.langOptions.kr}</option>
              <option value="jp">{copy.langOptions.jp}</option>
              <option value="en">{copy.langOptions.en}</option>
              <option value="cn">{copy.langOptions.cn}</option>
              <option value="ru">{copy.langOptions.ru}</option>
            </Select>
          </Field>
          <Field
            label={copy.difficultyLabel}
            className="sm:col-span-2"
            labelClassName="text-xs text-[#475569]"
          >
            <Select
              value={difficulty}
              className="border-[#E2DFD5] bg-white text-sm text-[#0F172A]"
              onChange={(e) => {
                const nextDiff = e.target.value as Difficulty;
                setDifficulty(nextDiff);
                applyOfflineDraft(topic, lang, nextDiff);
              }}
            >
              <option value={STUDIO_DIFFICULTIES.easy}>{copy.difficultyOptions.easy}</option>
              <option value={STUDIO_DIFFICULTIES.medium}>{copy.difficultyOptions.medium}</option>
              <option value={STUDIO_DIFFICULTIES.hard}>{copy.difficultyOptions.hard}</option>
            </Select>
          </Field>
          <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="font-mono text-[11px] font-semibold text-[#475569]">
              {copy.sourceLabel}{' '}
              <strong className={genMode === 'llm' ? 'text-[#059669]' : 'text-[#1D4ED8]'}>
                {genMode === 'llm' ? copy.sourceLlm : copy.sourceOffline}
              </strong>
            </span>
            <Button
              variant="primary"
              disabled={generatingAi}
              className="min-h-10 gap-1.5 px-4 py-2 text-xs"
              onClick={() => void runAiGenerator(topic, lang, difficulty)}
            >
              {generatingAi ? (
                <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Sparkles className="size-3.5" aria-hidden="true" />
              )}
              <span>{generatingAi ? copy.generatingBtn : copy.generateBtn}</span>
            </Button>
          </div>
        </div>

        {studioNotice && (
          <div
            role="status"
            className={cn(
              'rounded-xl border px-3.5 py-2 text-xs font-medium',
              studioNotice.tone === 'info'
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
            )}
          >
            {studioNotice.message}
          </div>
        )}

        {/* Compact Preview */}
        <div className="space-y-3 rounded-xl border border-[#E2DFD5] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD5] pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#EFF6FF] px-2 py-0.5 font-mono text-xs font-bold text-[#1D4ED8]">
                  {draft.languageCode}
                </span>
                <h3 className="truncate text-sm font-bold text-[#0F172A] sm:text-base">
                  {draft.topic}
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-[#475569]">
                NPC: <strong className="text-[#0F172A]">{draft.npcName}</strong> · {draft.facultyLabel}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                variant="tohe"
                className="min-h-9 gap-1.5 px-3 py-1 text-xs"
                onClick={handlePlayNow}
              >
                <Play className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.playNowBtn}</span>
              </Button>
              <Button
                variant="primary"
                disabled={publishing}
                className="min-h-9 gap-1.5 px-3 py-1 text-xs"
                onClick={() => void handlePublishQr()}
              >
                {publishing ? (
                  <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <QrCode className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{publishing ? copy.publishingBtn : copy.publishQrBtn}</span>
              </Button>
              <Button variant="outline" className="min-h-9 px-2.5 py-1 text-xs" onClick={copyJson}>
                {copiedJson ? <Check className="size-3.5 text-[#059669]" /> : <ClipboardCopy className="size-3.5" />}
                <span>{copiedJson ? copy.copiedJson : copy.copyJson}</span>
              </Button>
              <Button variant="outline" className="min-h-9 px-2.5 py-1 text-xs" onClick={downloadJson}>
                <Download className="size-3.5" />
                <span>{copy.downloadJson}</span>
              </Button>
              {onSaveDraft && (
                <Button variant="secondary" className="min-h-9 px-2.5 py-1 text-xs" onClick={handleSaveToBank}>
                  {savedNotice ? <Check className="size-3.5" /> : <BookOpen className="size-3.5" />}
                  <span>{savedNotice ? copy.savedBtn : copy.saveBtn}</span>
                </Button>
              )}
            </div>
          </div>

          {publishedShare && (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3.5 sm:flex-row">
              <StudioQrMatrix value={publishedShare.url} size={128} ariaLabel={copy.qrAria} />
              <div className="min-w-0 flex-1 space-y-2 text-xs">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#065F46]">
                  {copy.qrCardHeading(publishedShare.id)}
                </p>
                <p className="break-all rounded-lg border border-[#A7F3D0] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#0F172A]">
                  {publishedShare.url}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="min-h-8 rounded-lg px-2.5 py-1 text-xs"
                    onClick={() => void copyShareUrl()}
                  >
                    {copiedShareUrl ? (
                      <Check className="size-3.5 text-[#059669]" aria-hidden="true" />
                    ) : (
                      <ClipboardCopy className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedShareUrl ? copy.copiedLink : copy.copyLink}</span>
                  </Button>
                  <a
                    href={publishedShare.url}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile-btn min-h-8 gap-1.5 rounded-lg border-[#1D4ED8] border-b-[#1E40AF] bg-[#1D4ED8] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                  >
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{copy.openPlayPage}</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* 4-Turn Switcher */}
          <div className="grid grid-cols-4 gap-1.5">
            {draft.turns.map((t) => {
              const isSelected = t.turnNumber === activeTurn;
              return (
                <button
                  key={t.turnNumber}
                  type="button"
                  onClick={() => {
                    setActiveTurn(t.turnNumber);
                    setSelectedCardId(t.cards[2].id);
                  }}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2.5 py-1.5 text-left transition',
                    isSelected
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#E2DFD5] bg-[#F7F5EE] text-[#0F172A] hover:border-[#94A3B8]',
                  )}
                >
                  <p className={cn('font-mono text-[11px] font-bold', isSelected ? 'text-white/80' : 'text-[#1D4ED8]')}>
                    {copy.turnLabel(t.turnNumber)}
                  </p>
                  <p className="truncate text-xs font-semibold">
                    {t.phaseTitle.replace(/^[^·]+·\s*/, '')}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Turn Dialogue & Choices */}
          <div className="space-y-3 rounded-xl bg-[#F7F5EE] p-3.5">
            <div className="rounded-lg border border-[#E2DFD5] bg-white p-3">
              <p className="text-xs font-bold text-[#1D4ED8]">{currentTurn.speakerName}:</p>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">&ldquo;{currentTurn.npcLine}&rdquo;</p>
              <p className="mt-0.5 text-xs text-[#475569]">{currentTurn.npcTranslation}</p>
              <p className="mt-2 border-t border-[#E2DFD5] pt-2 text-xs text-[#9F1239]">
                <strong>{copy.trapLabel}</strong> {currentTurn.trapName} — {currentTurn.culturalTrapRubric}
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {currentTurn.cards.map((card) => {
                const isCardActive = inspectedCard.id === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedCardId(card.id)}
                    className={cn(
                      'flex cursor-pointer flex-col justify-between rounded-lg border bg-white p-2.5 text-left transition',
                      isCardActive ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20' : 'border-[#E2DFD5] hover:border-[#94A3B8]',
                    )}
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                        [{card.choiceCode}] {card.label}
                      </span>
                      <p className="mt-1 text-xs font-semibold leading-snug text-[#0F172A]">
                        &ldquo;{card.responseText}&rdquo;
                      </p>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-[#E2DFD5] pt-1.5 font-mono text-[11px] font-semibold tabular-nums">
                      <span className={card.clarityDelta >= 0 ? 'text-[#1D4ED8]' : 'text-[#E11D48]'}>
                        {copy.clarityShort} {card.clarityDelta >= 0 ? '+' : ''}{card.clarityDelta}
                      </span>
                      <span className={card.vibeDelta >= 0 ? 'text-[#059669]' : 'text-[#E11D48]'}>
                        {copy.vibeShort} {card.vibeDelta >= 0 ? '+' : ''}{card.vibeDelta}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="rounded-lg border border-[#1D4ED8]/25 bg-white px-3 py-2 text-xs text-[#334155]">
              <strong className="text-[#1D4ED8]">{copy.explainLabel(inspectedCard.choiceCode)}</strong>{' '}
              {inspectedCard.culturalNoteBody}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
