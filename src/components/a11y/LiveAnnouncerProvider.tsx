'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type AnnouncePoliteness = 'polite' | 'assertive';

export interface LiveAnnouncerContextValue {
  announce: (message: string, politeness?: AnnouncePoliteness) => void;
}

const THROTTLE_MS = 250;

const NOOP_CONTEXT: LiveAnnouncerContextValue = {
  announce: () => {},
};

const LiveAnnouncerContext = createContext<LiveAnnouncerContextValue>(NOOP_CONTEXT);

interface ChannelState {
  lastRaw: string;
  lastSentAt: number;
  zwspToggle: boolean;
  pendingMsg: string | null;
  timerId: ReturnType<typeof setTimeout> | null;
}

function createChannelState(): ChannelState {
  return {
    lastRaw: '',
    lastSentAt: 0,
    zwspToggle: false,
    pendingMsg: null,
    timerId: null,
  };
}

export function LiveAnnouncerProvider({ children }: { children: ReactNode }) {
  const [politeText, setPoliteText] = useState('');
  const [assertiveText, setAssertiveText] = useState('');

  const channelsRef = useRef<Record<AnnouncePoliteness, ChannelState>>({
    polite: createChannelState(),
    assertive: createChannelState(),
  });

  const commit = useCallback((politeness: AnnouncePoliteness, rawMessage: string) => {
    const ch = channelsRef.current[politeness];
    let nextText = rawMessage;
    if (rawMessage === ch.lastRaw) {
      ch.zwspToggle = !ch.zwspToggle;
      nextText = ch.zwspToggle ? `${rawMessage}\u200B` : rawMessage;
    } else {
      ch.zwspToggle = false;
    }
    ch.lastRaw = rawMessage;
    ch.lastSentAt = Date.now();
    if (politeness === 'assertive') {
      setAssertiveText(nextText);
    } else {
      setPoliteText(nextText);
    }
  }, []);

  const announce = useCallback(
    (message: string, politeness: AnnouncePoliteness = 'polite') => {
      const normalized = message.trim();
      if (!normalized) return;

      const ch = channelsRef.current[politeness];
      const now = Date.now();
      const elapsed = now - ch.lastSentAt;

      // Deduplicate identical messages within the 250ms throttle window.
      if (elapsed < THROTTLE_MS && (normalized === ch.lastRaw || normalized === ch.pendingMsg)) {
        return;
      }

      if (elapsed >= THROTTLE_MS && ch.timerId === null) {
        commit(politeness, normalized);
        return;
      }

      ch.pendingMsg = normalized;
      if (ch.timerId === null) {
        const waitMs = Math.max(10, THROTTLE_MS - elapsed);
        ch.timerId = setTimeout(() => {
          ch.timerId = null;
          const next = ch.pendingMsg;
          ch.pendingMsg = null;
          if (next) {
            commit(politeness, next);
          }
        }, waitMs);
      }
    },
    [commit],
  );

  useEffect(() => {
    const channels = channelsRef.current;
    return () => {
      if (channels.polite.timerId !== null) clearTimeout(channels.polite.timerId);
      if (channels.assertive.timerId !== null) clearTimeout(channels.assertive.timerId);
    };
  }, []);

  const value = useMemo<LiveAnnouncerContextValue>(() => ({ announce }), [announce]);

  return (
    <LiveAnnouncerContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="live-announcer-polite"
        className="sr-only"
      >
        {politeText}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        data-testid="live-announcer-assertive"
        className="sr-only"
      >
        {assertiveText}
      </div>
    </LiveAnnouncerContext.Provider>
  );
}

export function useAnnouncer(): LiveAnnouncerContextValue {
  return useContext(LiveAnnouncerContext);
}
