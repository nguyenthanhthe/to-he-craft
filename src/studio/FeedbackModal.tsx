'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, MessageSquareHeart, X } from 'lucide-react';
import type { StudioLang } from './copy';
import {
  loadFeedbackEntries,
  saveFeedbackEntry,
  serializeFeedbackReport,
  type FeedbackEntry,
  type FeedbackRole,
} from './feedbackStore';
import { getStudioUi, resolveUiLang } from './studioI18n';

export function FeedbackModal({
  open,
  lang,
  onClose,
}: {
  open: boolean;
  lang: StudioLang;
  onClose: () => void;
}) {
  const ui = getStudioUi(lang).feedback;
  const uiLang = resolveUiLang(lang);
  const [role, setRole] = useState<FeedbackRole>('international');
  const [recalledTwoDetails, setRecalledTwoDetails] = useState(false);
  const [surpriseAnswer, setSurpriseAnswer] = useState('');
  const [giftAnswer, setGiftAnswer] = useState('');
  const [entries, setEntries] = useState<FeedbackEntry[]>(() => loadFeedbackEntries());
  const [status, setStatus] = useState<'idle' | 'saved' | 'empty' | 'error'>('idle');
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    queueMicrotask(() => {
      setEntries(loadFeedbackEntries());
      closeBtnRef.current?.focus();
    });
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

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!surpriseAnswer.trim() && !giftAnswer.trim()) {
      setStatus('empty');
      return;
    }
    const result = saveFeedbackEntry({
      lang: uiLang,
      role,
      recalledTwoDetails,
      surpriseAnswer,
      giftAnswer,
    });
    if (result.ok) {
      setEntries(result.entries);
      setSurpriseAnswer('');
      setGiftAnswer('');
      setRecalledTwoDetails(false);
      setStatus('saved');
    } else {
      setStatus('error');
    }
  }

  function handleExportJson() {
    const json = serializeFeedbackReport(entries);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'to-he-ulis-feedback.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  return (
    <div
      className="info-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="info-modal-card">
        <header className="info-modal-head">
          <div>
            <p className="info-modal-eyebrow">
              <MessageSquareHeart size={15} aria-hidden="true" />
              {ui.eyebrow}
            </p>
            <h2 id="feedback-modal-title">{ui.title}</h2>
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

        <form className="info-modal-body info-feedback-form" onSubmit={handleSave}>
          <fieldset className="info-role-group">
            <legend>{ui.roleLegend}</legend>
            {([
              ['international', ui.roles.international],
              ['ulis', ui.roles.ulis],
              ['visitor', ui.roles.visitor],
            ] as const).map(([id, label]) => (
              <label key={id} className="info-role-option">
                <input
                  type="radio"
                  name="feedback-role"
                  value={id}
                  checked={role === id}
                  onChange={() => setRole(id)}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <label className="info-field">
            <span>{`1. ${ui.q1}`}</span>
            <textarea
              rows={2}
              maxLength={400}
              value={surpriseAnswer}
              onChange={(e) => {
                setSurpriseAnswer(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder={ui.q1Placeholder}
            />
          </label>

          <label className="info-field">
            <span>{`2. ${ui.q2}`}</span>
            <textarea
              rows={2}
              maxLength={400}
              value={giftAnswer}
              onChange={(e) => {
                setGiftAnswer(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder={ui.q2Placeholder}
            />
          </label>

          <label className="info-checkbox">
            <input
              type="checkbox"
              checked={recalledTwoDetails}
              onChange={(e) => setRecalledTwoDetails(e.target.checked)}
            />
            <span>{ui.recallLabel}</span>
          </label>

          {status === 'saved' && (
            <p className="info-feedback-ok" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              {ui.savedMsg}
            </p>
          )}
          {status === 'empty' && (
            <p className="info-feedback-err" role="alert">{ui.emptyMsg}</p>
          )}
          {status === 'error' && (
            <p className="info-feedback-err" role="alert">{ui.errorMsg}</p>
          )}

          <div className="info-feedback-actions">
            <button type="submit" className="info-btn-primary">
              {ui.saveBtn}
            </button>
            <button
              type="button"
              className="info-btn-secondary"
              disabled={entries.length === 0}
              onClick={handleExportJson}
            >
              <Download size={16} aria-hidden="true" />
              {ui.exportBtn(entries.length)}
            </button>
          </div>
          <p className="info-footnote">{ui.privacyNote}</p>
        </form>
      </div>
    </div>
  );
}
