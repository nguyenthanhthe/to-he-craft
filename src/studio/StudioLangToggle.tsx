'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import {
  STUDIO_COPY,
  STUDIO_LANG_META,
  type StudioLang,
} from './copy';
import { VISIBLE_STUDIO_LANGS } from './studioI18n';

export function StudioLangToggle({
  lang,
  onChange,
  buttonRef,
}: {
  buttonRef?: React.Ref<HTMLButtonElement>;
  lang: StudioLang;
  onChange: (lang: StudioLang) => void;
}) {
  const copy = STUDIO_COPY[lang];
  const [open, setOpen] = useState(false);
  const [alignLeft, setAlignLeft] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  function toggleOpen() {
    if (!open && rootRef.current && typeof window !== 'undefined') {
      const rect = rootRef.current.getBoundingClientRect();
      // If button is in the left half of the viewport, anchor popover to its left edge
      setAlignLeft(rect.left < window.innerWidth / 2);
    }
    setOpen((prev) => !prev);
  }

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="stitch-lang-wrap">
      <button
        type="button"
        className={open ? 'stitch-lang-btn is-open' : 'stitch-lang-btn'}
        aria-label={`${copy.languageLabel}: ${STUDIO_LANG_META[lang].nativeLabel}`}
        ref={buttonRef}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={toggleOpen}
      >
        <Globe size={15} aria-hidden="true" className="stitch-lang-icon" />
        <span className="stitch-lang-code">{lang.toUpperCase()}</span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={open ? 'stitch-lang-caret is-open' : 'stitch-lang-caret'}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="listbox"
          aria-label={copy.languageLabel}
          className={alignLeft ? 'stitch-lang-popover is-align-left' : 'stitch-lang-popover'}
        >
          {VISIBLE_STUDIO_LANGS.map((code) => {
            const selected = code === lang;
            return (
              <button
                key={code}
                type="button"
                role="option"
                aria-selected={selected}
                className={selected ? 'stitch-lang-option is-selected' : 'stitch-lang-option'}
                onClick={() => {
                  onChange(code);
                  setOpen(false);
                }}
              >
                <span className="stitch-lang-opt-code">{code.toUpperCase()}</span>
                <span className="stitch-lang-opt-label">{STUDIO_LANG_META[code].nativeLabel}</span>
                {selected && <Check size={14} aria-hidden="true" className="stitch-lang-opt-check" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
