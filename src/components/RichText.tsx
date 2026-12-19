'use client';

import { BookOpen } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { GLOSSARY_REGEX, findEntryByMatch, type GlossaryEntry } from '@/lib/glossary';
import { cn } from '@/lib/utils';

/* Chip thuật ngữ: quét chuỗi, thay mọi khái niệm glossary bằng nút bấm mở
   giải thích 1 câu + ví dụ. Dùng ở Cách chơi, tutorial, thẻ so sánh, ghi chú
   văn hóa — để game tự giải thích mà không cần khối chữ dài. */

function TermChip({ entry }: { entry: GlossaryEntry }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="cursor-pointer font-semibold text-[#1D4ED8] underline decoration-[#1D4ED8]/40 decoration-dotted underline-offset-2 hover:decoration-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
      >
        {entry.term}
      </button>
      {open && (
        <span className="absolute bottom-full left-1/2 z-50 mb-2 block w-72 -translate-x-1/2 rounded-xl border border-[#E2DFD5] bg-white p-3 text-left shadow-lg">
          <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
            <BookOpen className="size-3.5" aria-hidden="true" />
            <span>{entry.term}</span>
          </span>
          <span className="mt-1.5 block text-xs leading-relaxed text-[#0F172A]">
            {entry.meaning}
          </span>
          <span className="mt-1.5 block rounded-lg bg-[#F7F5EE] px-2.5 py-1.5 text-xs italic leading-relaxed text-[#475569]">
            {entry.example}
          </span>
        </span>
      )}
    </span>
  );
}

/** Chia chuỗi thành node thường + chip thuật ngữ. Trả null nếu chuỗi rỗng. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = useMemo<Array<{ key: string; node: ReactNode }>>(() => {
    if (!text) return [];
    if (!GLOSSARY_REGEX) return [{ key: 'all', node: text }];
    const segments = text.split(GLOSSARY_REGEX);
    return segments
      .filter((segment) => segment !== undefined && segment !== '')
      .map((segment, idx) => {
        const entry = findEntryByMatch(segment);
        if (entry) {
          return { key: `t-${idx}-${segment.toLowerCase()}`, node: <TermChip entry={entry} /> };
        }
        return { key: `s-${idx}`, node: segment };
      });
  }, [text]);

  if (parts.length === 0) return null;

  return (
    <span className={cn('richtext', className)}>
      {parts.map((part) => (
        <span key={part.key}>{part.node}</span>
      ))}
    </span>
  );
}
