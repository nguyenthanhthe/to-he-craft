'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, MessageSquareHeart, X } from 'lucide-react';
import {
  FEEDBACK_QUESTIONS,
  loadFeedbackEntries,
  saveFeedbackEntry,
  serializeFeedbackReport,
  type FeedbackEntry,
  type FeedbackRole,
} from './feedbackStore';

export function FeedbackModal({
  open,
  vi,
  onClose,
}: {
  open: boolean;
  vi: boolean;
  onClose: () => void;
}) {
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
      lang: vi ? 'vi' : 'en',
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
              {vi ? 'Phản hồi tự nguyện · Không chấm điểm' : 'Optional Reflection · Ungraded'}
            </p>
            <h2 id="feedback-modal-title">
              {vi ? 'Chia sẻ cảm nhận (2 câu hỏi)' : 'Share Your Reflection (2 Questions)'}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="info-modal-close"
            aria-label={vi ? 'Đóng phiếu cảm nhận' : 'Close feedback panel'}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <form className="info-modal-body info-feedback-form" onSubmit={handleSave}>
          <fieldset className="info-role-group">
            <legend>{vi ? 'Bạn là… (tùy chọn)' : 'You are… (optional)'}</legend>
            {([
              ['international', vi ? 'Sinh viên quốc tế' : 'International student'],
              ['ulis', vi ? 'Sinh viên ULIS' : 'ULIS student'],
              ['visitor', vi ? 'Khách tham quan' : 'Festival visitor'],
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
            <span>{vi ? `1. ${FEEDBACK_QUESTIONS.q1.vi}` : `1. ${FEEDBACK_QUESTIONS.q1.en}`}</span>
            <textarea
              rows={2}
              maxLength={400}
              value={surpriseAnswer}
              onChange={(e) => {
                setSurpriseAnswer(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder={vi ? 'Ví dụ: Bột làm từ gạo luộc và màu lấy từ lá cây…' : 'e.g., It’s boiled rice dough dyed with natural plants…'}
            />
          </label>

          <label className="info-field">
            <span>{vi ? `2. ${FEEDBACK_QUESTIONS.q2.vi}` : `2. ${FEEDBACK_QUESTIONS.q2.en}`}</span>
            <textarea
              rows={2}
              maxLength={400}
              value={giftAnswer}
              onChange={(e) => {
                setGiftAnswer(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder={vi ? 'Ví dụ: Một chú cá hoặc hoa sen tặng bạn cùng lớp…' : 'e.g., A carp or lotus for a classmate back home…'}
            />
          </label>

          <label className="info-checkbox">
            <input
              type="checkbox"
              checked={recalledTwoDetails}
              onChange={(e) => setRecalledTwoDetails(e.target.checked)}
            />
            <span>
              {vi
                ? 'Sau lượt chơi, mình nhớ được ít nhất 2 chi tiết về cách làm tò he.'
                : 'After playing, I can recall at least 2 real details about how tò he is made.'}
            </span>
          </label>

          {status === 'saved' && (
            <p className="info-feedback-ok" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              {vi
                ? 'Cảm ơn bạn! Phản hồi đã được lưu cục bộ trên máy này.'
                : 'Thank you! Your reflection was saved locally on this device.'}
            </p>
          )}
          {status === 'empty' && (
            <p className="info-feedback-err" role="alert">
              {vi ? 'Hãy viết vài chữ cho ít nhất một câu hỏi trước khi lưu.' : 'Please jot a few words in at least one box before saving.'}
            </p>
          )}
          {status === 'error' && (
            <p className="info-feedback-err" role="alert">
              {vi ? 'Không thể lưu cục bộ. Kiểm tra bộ nhớ trình duyệt rồi thử lại.' : 'Could not save locally. Check browser storage and try again.'}
            </p>
          )}

          <div className="info-feedback-actions">
            <button type="submit" className="info-btn-primary">
              {vi ? 'Lưu cảm nhận' : 'Save reflection'}
            </button>
            <button
              type="button"
              className="info-btn-secondary"
              disabled={entries.length === 0}
              onClick={handleExportJson}
            >
              <Download size={16} aria-hidden="true" />
              {vi
                ? `Xuất JSON (${entries.length})`
                : `Export JSON (${entries.length})`}
            </button>
          </div>
          <p className="info-footnote">
            {vi
              ? 'Vui lòng không nhập tên cá nhân hoặc thông tin liên hệ. Dữ liệu chỉ lưu trên trình duyệt này (localStorage) để nhóm xuất JSON ẩn danh.'
              : 'Please do not enter personal names or contact details. Responses stay only in this browser (localStorage) for anonymized JSON export.'}
          </p>
        </form>
      </div>
    </div>
  );
}
