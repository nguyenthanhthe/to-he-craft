'use client';

import { ArrowLeft, Compass, Loader2, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { ScenarioCampaign } from '@/types/game';
import { BattleScreen } from '@/components/battle/BattleScreen';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ResultScreen } from '@/components/result/ResultScreen';
import { Button } from '@/components/ui';
import { getPlayCopy } from '@/i18n/play';
import { useGameLang } from '@/i18n/types';
import {
  CUSTOM_QUEST_STORAGE_PREFIX,
  normalizeCustomQuestToCampaign,
  registerCustomCampaign,
  SCENARIO_CAMPAIGNS,
} from '@/data/scenarios';
import { LANDMARKS } from '@/data/ulisCampusData';
import { resolveQuestById, useGameStore } from '@/store/game-store';
import { StoreHydrator } from '@/store/StoreHydrator';

interface QuestGetApiResponse {
  quest?: {
    id: string;
    title: string;
    languageKey: string;
    payload: unknown;
    createdAt?: number;
  };
}

function PlayCampaignContent({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const lang = useGameLang();
  const copy = getPlayCopy(lang).campaign;
  const isCustomRoute = campaignId === 'custom';

  const screen = useGameStore((s) => s.screen);
  const activeLandmarkId = useGameStore((s) => s.activeLandmarkId);
  const startQuest = useGameStore((s) => s.startQuest);
  const quitToMap = useGameStore((s) => s.quitToMap);

  const [customStatus, setCustomStatus] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >(isCustomRoute ? 'loading' : 'ready');
  const [customQuest, setCustomQuest] = useState<ScenarioCampaign | null>(null);
  const [customErrorKey, setCustomErrorKey] = useState<
    | { kind: 'missing-id' }
    | { kind: 'not-found-remote'; id: string }
    | { kind: 'load-remote' }
    | { kind: 'invalid-format' }
    | { kind: 'offline' }
    | null
  >(null);

  const initializedQuestIdRef = useRef<string | null>(null);

  // Hydrate /play/custom?id=<id> from sessionStorage (instant offline) or Cloudflare D1 GET /api/quests?id=
  useEffect(() => {
    if (!isCustomRoute) return;

    const controller = new AbortController();
    let cancelled = false;

    async function loadCustomQuest() {
      const params = new URLSearchParams(window.location.search);
      const customId = params.get('id')?.trim();
      if (!customId) {
        if (!cancelled) {
          setCustomStatus('error');
          setCustomErrorKey({ kind: 'missing-id' });
        }
        return;
      }

      // 1. Check sessionStorage first for instant offline/studio preview
      try {
        const cachedRaw = window.sessionStorage.getItem(
          `${CUSTOM_QUEST_STORAGE_PREFIX}${customId}`,
        );
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as unknown;
          const normalized = normalizeCustomQuestToCampaign(parsed, customId);
          if (normalized) {
            registerCustomCampaign(normalized);
            if (!cancelled) {
              setCustomQuest(normalized);
              setCustomStatus('ready');
            }
            return;
          }
        }
      } catch {
        // Fall through to remote fetch
      }

      // 2. Fetch from Cloudflare D1 GET /api/quests?id=<id>
      try {
        const res = await fetch(`/api/quests?id=${encodeURIComponent(customId)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          if (!cancelled) {
            setCustomStatus('error');
            setCustomErrorKey(
              res.status === 404
                ? { kind: 'not-found-remote', id: customId }
                : { kind: 'load-remote' },
            );
          }
          return;
        }
        const data = (await res.json()) as QuestGetApiResponse;
        const q = data.quest;
        const normalized = normalizeCustomQuestToCampaign(
          q?.payload ?? data,
          q?.id || customId,
          { title: q?.title, languageKey: q?.languageKey },
        );
        if (!normalized) {
          if (!cancelled) {
            setCustomStatus('error');
            setCustomErrorKey({ kind: 'invalid-format' });
          }
          return;
        }

        try {
          window.sessionStorage.setItem(
            `${CUSTOM_QUEST_STORAGE_PREFIX}${normalized.id}`,
            JSON.stringify(normalized),
          );
        } catch {}

        registerCustomCampaign(normalized);
        if (!cancelled) {
          setCustomQuest(normalized);
          setCustomStatus('ready');
        }
      } catch {
        if (!cancelled && !controller.signal.aborted) {
          setCustomStatus('error');
          setCustomErrorKey({ kind: 'offline' });
        }
      }
    }

    void loadCustomQuest();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isCustomRoute]);

  const quest = isCustomRoute ? customQuest : resolveQuestById(campaignId);

  useEffect(() => {
    if (!quest) return;
    if (initializedQuestIdRef.current !== quest.id) {
      initializedQuestIdRef.current = quest.id;
      startQuest(quest.id);
    }
  }, [quest, startQuest]);

  useEffect(() => {
    if (!quest || initializedQuestIdRef.current !== quest.id) return;
    // Đọc state TƯƠI từ store thay vì closure của lần render mount — tránh
    // redirect sai về '/' ngay sau khi startQuest đã đặt screen='battle'.
    const state = useGameStore.getState();
    if (
      state.activeLandmarkId === null &&
      (state.screen === 'map' || state.screen === 'lobby')
    ) {
      router.push('/study');
    }
  }, [screen, activeLandmarkId, quest, router]);

  const customError = customErrorKey
    ? customErrorKey.kind === 'missing-id'
      ? copy.missingIdError
      : customErrorKey.kind === 'not-found-remote'
        ? copy.notFoundRemoteError(customErrorKey.id)
        : customErrorKey.kind === 'load-remote'
          ? copy.loadRemoteError
          : customErrorKey.kind === 'invalid-format'
            ? copy.invalidFormatError
            : copy.offlineError
    : null;

  if (isCustomRoute && customStatus === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5EE] px-4 text-[#0F172A]">
        <div className="bento-card flex max-w-md flex-col items-center gap-3 p-6 text-center">
          <Loader2
            className="size-7 animate-spin text-[#1D4ED8] motion-reduce:animate-none"
            aria-hidden="true"
          />
          <p className="font-serif text-lg font-bold">
            {copy.loadingTitle}
          </p>
          <p className="text-xs text-[#475569]">
            {copy.loadingSubtitle}
          </p>
        </div>
      </div>
    );
  }

  if (!quest) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F5EE] px-4 py-10 text-[#0F172A]">
        <div className="bento-card w-full max-w-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2.5 py-1 font-mono text-xs font-semibold text-[#1D4ED8]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.notFoundBadge}</span>
            </div>
            <LanguageSwitcher />
          </div>
          <h1 className="mt-3 font-serif text-xl font-bold text-[#0F172A] sm:text-2xl">
            {isCustomRoute
              ? copy.customErrorTitle
              : copy.campaignNotFoundTitle(campaignId)}
          </h1>
          <p className="mt-1.5 text-sm text-[#475569]">
            {customError ?? copy.notFoundDefaultBody}
          </p>

          <div className="mt-5">
            <p className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              {copy.campaignsHeading}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {SCENARIO_CAMPAIGNS.map((c, idx) => (
                <Link
                  key={c.id}
                  href={`/play/${c.id}`}
                  className="tactile-tile rounded-xl p-3 hover:border-[#1D4ED8]"
                >
                  <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                    0{idx + 1} · {c.languageBadge}
                  </span>
                  <div className="mt-1 text-xs font-bold text-[#0F172A]">
                    {c.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#475569]">
                    {c.npcName}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0F172A]">
              {copy.landmarksHeading}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {LANDMARKS.map((l, idx) => (
                <Link
                  key={l.id}
                  href={`/play/${l.id}`}
                  className="tactile-tile flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#1D4ED8]"
                >
                  <span>
                    <span className="mr-2 font-mono text-[#1D4ED8]">
                      0{idx + 1}
                    </span>
                    {l.name}
                  </span>
                  <span className="font-mono text-[11px] text-[#475569]">
                    {l.languageBadge}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={() => router.push('/study')}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{copy.backToStudy}</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push('/')}
            >
              <span>{copy.homeAtelier}</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5EE] text-[#0F172A]">
      {screen === 'result' && activeLandmarkId === quest.id ? (
        <div>
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 pt-4">
            <button
              type="button"
              onClick={() => {
                quitToMap();
                router.push('/study');
              }}
              className="tactile-btn min-h-9 gap-1.5 rounded-xl border-[#E2DFD5] border-b-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.backToStudy}</span>
            </button>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <button
                type="button"
                onClick={() => startQuest(quest.id)}
                className="tactile-btn min-h-9 gap-1.5 rounded-xl border-[#1D4ED8] border-b-[#1E40AF] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.replayDialogue}</span>
              </button>
            </div>
          </div>
          <ResultScreen />
        </div>
      ) : (
        <BattleScreen
          onExit={() => {
            quitToMap();
            router.push('/study');
          }}
        />
      )}
    </div>
  );
}

export function PlayCampaignClient({ campaignId }: { campaignId: string }) {
  return (
    <>
      <StoreHydrator />
      <PlayCampaignContent campaignId={campaignId} />
    </>
  );
}
