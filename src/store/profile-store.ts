'use client';

import { useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { z } from 'zod';

export const FACULTIES = ['EN', 'KR', 'JP', 'FR', 'CN', 'RU', 'UET', 'CNN'] as const;
export const LEVELS = ['A2', 'B1', 'B2', 'C1', 'C2'] as const;

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, 'Tên cần ít nhất 2 ký tự').max(40, 'Tên tối đa 40 ký tự'),
  faculty: z.enum(FACULTIES, { message: 'Vui lòng chọn khoa' }),
  level: z.enum(LEVELS, { message: 'Vui lòng chọn trình độ' }),
  visibility: z.enum(['public', 'anonymous']),
  consent: z.literal(true, { message: 'Bạn cần đồng ý để tạo hồ sơ' }),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export interface Profile {
  id: string;
  anonCode?: string;
  displayName: string;
  faculty: (typeof FACULTIES)[number];
  level: (typeof LEVELS)[number];
  visibility: 'public' | 'anonymous';
  figurinesCount?: number;
  bestScore?: number;
  updatedAt?: number;
}

export type ProfileSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline';

/** Deterministic anonymous code from an id: SV-XXXX (4 digits). */
export function anonCode(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `SV-${String(h % 10000).padStart(4, '0')}`;
}

/** Only public profiles expose their name; anonymous profiles strictly show SV-XXXX. */
export const shownName = (p: Profile): string => {
  if (p.visibility === 'public' && p.displayName.trim().length > 0) {
    return p.displayName.trim();
  }
  return p.anonCode && p.anonCode.trim().length > 0 ? p.anonCode : anonCode(p.id);
};

/** Sample anonymous profiles (no real names). */
export const SEED_PROFILES: Profile[] = (
  [
    ['seed-1', 'EN', 'B2'],
    ['seed-2', 'KR', 'B1'],
    ['seed-3', 'JP', 'A2'],
    ['seed-4', 'FR', 'C1'],
    ['seed-5', 'CN', 'B1'],
    ['seed-6', 'RU', 'B2'],
    ['seed-7', 'UET', 'B2'],
    ['seed-8', 'CNN', 'C1'],
  ] as const
).map(([id, faculty, level]) => ({
  id,
  anonCode: anonCode(id),
  displayName: '',
  faculty,
  level,
  visibility: 'anonymous' as const,
  figurinesCount: 0,
  bestScore: 0,
}));

interface ProfileState {
  profile: Profile | null;
  deleteToken: string | null;
  syncStatus: ProfileSyncStatus;
  syncError: string | null;
  save: (input: Omit<ProfileInput, 'consent'>) => void;
  remove: () => void;
  syncNow: () => Promise<void>;
}

async function pushProfileToD1(profile: Profile, deleteToken: string): Promise<boolean> {
  try {
    const res = await fetch('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: profile.id,
        anonCode: profile.anonCode ?? anonCode(profile.id),
        displayName: profile.displayName,
        faculty: profile.faculty,
        level: profile.level,
        visibility: profile.visibility,
        deleteToken,
        figurinesCount: profile.figurinesCount ?? 0,
        bestScore: profile.bestScore ?? 0,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      profile: null,
      deleteToken: null,
      syncStatus: 'idle',
      syncError: null,

      save: (input) => {
        const existing = get().profile;
        const id = existing?.id ?? crypto.randomUUID();
        const token = get().deleteToken ?? crypto.randomUUID();
        const code = existing?.anonCode ?? anonCode(id);
        const nextProfile: Profile = {
          ...input,
          id,
          anonCode: code,
          figurinesCount: existing?.figurinesCount ?? 0,
          bestScore: existing?.bestScore ?? 0,
          updatedAt: Date.now(),
        };

        set({
          profile: nextProfile,
          deleteToken: token,
          syncStatus: 'syncing',
          syncError: null,
        });

        void pushProfileToD1(nextProfile, token).then((ok) => {
          // Guard against a subsequent remove() racing with this request
          if (get().profile?.id !== nextProfile.id) return;
          set({
            syncStatus: ok ? 'synced' : 'offline',
            syncError: ok
              ? null
              : 'Chưa kết nối được Cloudflare D1 — hồ sơ đã lưu an toàn trên thiết bị.',
          });
        });
      },

      remove: () => {
        const currentProfile = get().profile;
        const currentToken = get().deleteToken;
        set({
          profile: null,
          deleteToken: null,
          syncStatus: 'idle',
          syncError: null,
        });

        if (currentProfile?.id && currentToken) {
          void fetch('/api/profiles', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'X-Delete-Token': currentToken,
            },
            body: JSON.stringify({
              id: currentProfile.id,
              deleteToken: currentToken,
            }),
          }).catch(() => {});
        }
      },

      syncNow: async () => {
        const current = get().profile;
        if (!current) return;
        const token = get().deleteToken ?? crypto.randomUUID();
        set({ deleteToken: token, syncStatus: 'syncing', syncError: null });
        const ok = await pushProfileToD1(current, token);
        if (get().profile?.id !== current.id) return;
        set({
          syncStatus: ok ? 'synced' : 'offline',
          syncError: ok
            ? null
            : 'Không thể đồng bộ lên Cloudflare D1 lúc này. Thử lại sau.',
        });
      },
    }),
    {
      name: 'tohe-profile-v1',
      partialize: (s) => ({
        profile: s.profile,
        deleteToken: s.deleteToken,
      }),
      skipHydration: true,
    },
  ),
);

/** Rehydrate from localStorage after mount (SSR-safe). */
export function useProfileHydrate(): void {
  useEffect(() => {
    void useProfileStore.persist.rehydrate();
  }, []);
}
