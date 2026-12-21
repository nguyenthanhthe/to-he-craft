'use client';

import { X } from 'lucide-react';
import { createContext, useContext, useEffect, useId, useRef } from 'react';
import type {
  AriaAttributes,
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { toBcp47, type AppLangId } from '@/lib/bcp47';
import { cn } from '@/lib/utils';

/* ------------------------------- Button ------------------------------- */

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'outline'
  | 'danger'
  | 'amber'
  | 'tohe';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-[#1D4ED8] border-b-[#1E40AF] bg-[#1D4ED8] text-white hover:bg-[#1E40AF] hover:border-[#1E40AF]',
  secondary:
    'border-[#CBD5E1] border-b-[#94A3B8] bg-[#EFECE3] text-[#0F172A] hover:border-[#94A3B8] hover:bg-[#E2DFD5]',
  ghost:
    'border-transparent bg-transparent text-[#334155] hover:bg-[#EFECE3] hover:text-[#0F172A]',
  outline:
    'border-[#E2DFD5] border-b-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#1D4ED8] hover:border-b-[#1D4ED8] hover:text-[#1D4ED8]',
  danger:
    'border-[#991B1B] border-b-[#7F1D1D] bg-[#991B1B] text-white hover:bg-[#7F1D1D] hover:border-[#7F1D1D]',
  amber:
    'border-[#B45309] border-b-[#92400E] bg-[#B45309] text-white hover:bg-[#92400E] hover:border-[#92400E]',
  tohe:
    'border-[#E11D48] border-b-[#BE123C] bg-[#E11D48] text-white hover:bg-[#BE123C] hover:border-[#9F1239]',
};

export function Button({
  variant = 'primary',
  type = 'button',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={cn(
        'tactile-btn min-h-11 gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold leading-snug motion-reduce:transition-none motion-reduce:active:translate-y-0',
        BUTTON_VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* -------------------------------- Badge ------------------------------- */

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD5] bg-[#F7F5EE] px-2.5 py-1 text-xs font-semibold leading-tight text-[#0F172A]',
        className,
      )}
    >
      {children}
    </span>
  );
}

/* -------------------------------- Card -------------------------------- */

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'bento-card text-[#0F172A]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export const GlassCard = Card;

/* ------------------------------ Progress ------------------------------ */

export function Meter({
  value,
  max = 100,
  label,
  icon,
}: {
  value: number;
  max?: number;
  colorClass?: string;
  label: string;
  icon?: ReactNode;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const warning = value <= 25;
  const statusText = warning
    ? 'Cần điều chỉnh'
    : value >= 70
      ? 'Tốt'
      : 'Ổn định';

  return (
    <div className="min-w-0 flex-1">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <span className="flex items-center gap-1.5 text-[#0F172A]">
          {icon}
          <span>{label}</span>
        </span>
        <span
          className={cn(
            'font-mono tabular-nums',
            warning ? 'text-[#991B1B]' : 'text-[#0F172A]',
          )}
        >
          {Math.round(value)}/{max} · {statusText}
        </span>
      </div>
      <progress
        className={cn('editorial-progress', warning && 'is-warning')}
        value={pct}
        max={100}
        aria-label={label}
      />
    </div>
  );
}

/* -------------------------------- Modal ------------------------------- */

export function Modal({
  open,
  onClose,
  children,
  size = 'max-w-3xl',
  title,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: string;
  title?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      if (open) {
        onClose();
      }
    };
    dialog.addEventListener('close', handleClose);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const handlePointerDown = (e: PointerEvent) => {
        if (!dialog.open) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        if (!inside) {
          dialog.close();
        }
      };
      dialog.addEventListener('pointerdown', handlePointerDown);
      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('pointerdown', handlePointerDown);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [open, onClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-2xl border border-[#E2DFD5] bg-white p-0 text-[#0F172A] shadow-xl',
        size,
      )}
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#E2DFD5] bg-[#F7F5EE] px-5 py-3">
        <h2 className="text-sm font-bold tracking-wide text-[#0F172A]">
          {title}
        </h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Đóng"
          className="inline-flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-[#E2DFD5] bg-white text-[#475569] transition-colors duration-150 hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[78dvh] overflow-y-auto px-5 py-4">{children}</div>
    </dialog>
  );
}

/* -------------------------------- Tabs -------------------------------- */

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export function Tabs<T extends string>({
  items,
  active,
  onChange,
}: {
  items: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex flex-wrap gap-1.5 rounded-xl border border-[#E2DFD5] bg-[#EFECE3] p-1"
    >
      {items.map((item) => {
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={cn(
              'flex min-h-11 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold leading-snug transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] motion-reduce:transition-none sm:text-sm',
              isActive
                ? 'border-[#1D4ED8] border-b-2 bg-[#1D4ED8] text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                : 'border-transparent bg-transparent text-[#475569] hover:bg-white hover:text-[#0F172A]',
            )}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------- Inputs ------------------------------- */

interface FieldContextValue {
  inputId: string;
  hintId?: string;
  errorId?: string;
  required?: boolean;
  invalid?: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export interface FieldProps {
  label: ReactNode;
  id?: string;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  srOnlyLabel?: boolean;
  className?: string;
  labelClassName?: string;
  errorClassName?: string;
  children: ReactNode;
}

export function Field({
  label,
  id,
  hint,
  error,
  required,
  srOnlyLabel,
  className,
  labelClassName,
  errorClassName,
  children,
}: FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <FieldContext.Provider
      value={{
        inputId,
        hintId,
        errorId,
        required,
        invalid: Boolean(error),
      }}
    >
      <div className={cn(!srOnlyLabel && 'space-y-1', className)}>
        <label
          htmlFor={inputId}
          className={cn(
            srOnlyLabel ? 'sr-only' : 'block text-sm font-semibold text-[#0F172A]',
            labelClassName,
          )}
        >
          {label}
          {required && !srOnlyLabel && (
            <span className="ml-0.5 text-[#E11D48]" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {children}
        {hint && (
          <p id={hintId} className="text-xs text-[#475569]">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className={cn('text-xs font-medium text-[#E11D48]', errorClassName)}
          >
            {error}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  );
}

export interface FieldControlExtraProps {
  invalid?: boolean;
  errorId?: string;
}

function mergeDescribedBy(...ids: Array<string | undefined | null | false>): string | undefined {
  const tokens: string[] = [];
  for (const id of ids) {
    if (!id) continue;
    for (const token of id.split(/\s+/)) {
      if (token && !tokens.includes(token)) {
        tokens.push(token);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

function useResolvedFieldControlProps({
  id,
  invalid,
  errorId,
  required,
  'aria-required': ariaRequired,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: {
  id?: string;
  invalid?: boolean;
  errorId?: string;
  required?: boolean;
  'aria-required'?: AriaAttributes['aria-required'];
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  'aria-describedby'?: string;
}) {
  const autoId = useId();
  const field = useContext(FieldContext);

  const resolvedId = id ?? field?.inputId ?? autoId;
  const isInvalid =
    invalid !== undefined
      ? invalid
      : ariaInvalid !== undefined
        ? ariaInvalid === true || ariaInvalid === 'true'
        : Boolean(field?.invalid);
  const resolvedAriaInvalid =
    ariaInvalid !== undefined
      ? ariaInvalid
      : invalid !== undefined
        ? invalid || undefined
        : field?.invalid
          ? true
          : undefined;
  const resolvedAriaRequired =
    ariaRequired !== undefined
      ? ariaRequired
      : required || field?.required
        ? true
        : undefined;
  const resolvedDescribedBy = mergeDescribedBy(
    ariaDescribedBy,
    field?.hintId,
    field?.errorId,
    isInvalid ? errorId : undefined,
  );

  return {
    id: resolvedId,
    isInvalid,
    'aria-required': resolvedAriaRequired,
    'aria-invalid': resolvedAriaInvalid,
    'aria-describedby': resolvedDescribedBy,
  };
}

export function Input({
  className,
  id,
  invalid,
  errorId,
  required,
  'aria-required': ariaRequired,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & FieldControlExtraProps) {
  const { isInvalid, ...fieldProps } = useResolvedFieldControlProps({
    id,
    invalid,
    errorId,
    required,
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
  });
  return (
    <input
      required={required}
      className={cn(
        'min-h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] outline-none transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 sm:text-sm',
        isInvalid && 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20',
        className,
      )}
      {...props}
      {...fieldProps}
    />
  );
}

export function Textarea({
  className,
  id,
  invalid,
  errorId,
  required,
  'aria-required': ariaRequired,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldControlExtraProps) {
  const { isInvalid, ...fieldProps } = useResolvedFieldControlProps({
    id,
    invalid,
    errorId,
    required,
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
  });
  return (
    <textarea
      required={required}
      className={cn(
        'w-full resize-none rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] outline-none transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 sm:text-sm',
        isInvalid && 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20',
        className,
      )}
      {...props}
      {...fieldProps}
    />
  );
}

export function Select({
  className,
  children,
  id,
  invalid,
  errorId,
  required,
  'aria-required': ariaRequired,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & FieldControlExtraProps) {
  const { isInvalid, ...fieldProps } = useResolvedFieldControlProps({
    id,
    invalid,
    errorId,
    required,
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
  });
  return (
    <select
      required={required}
      className={cn(
        'min-h-11 w-full cursor-pointer rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] outline-none transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 sm:text-sm',
        isInvalid && 'border-[#E11D48] focus:border-[#E11D48] focus:ring-[#E11D48]/20',
        className,
      )}
      {...props}
      {...fieldProps}
    >
      {children}
    </select>
  );
}

/* ----------------------------- Language Tags ----------------------------- */

type LangTextTag = 'span' | 'p' | 'div' | 'q' | 'blockquote' | 'strong';
type LangRegionTag = 'div' | 'section' | 'article' | 'p';

export interface LangTextProps
  extends Omit<HTMLAttributes<HTMLElement>, 'lang'> {
  lang: AppLangId;
  as?: LangTextTag;
  children: ReactNode;
}

/**
 * Inline or block passage wrapper emitting a normalized BCP-47 `lang` attribute
 * to satisfy WCAG 2.2 SC 3.1.2 (Language of Parts) and Technique H58.
 */
export function LangText({
  lang,
  as: Tag = 'span',
  className,
  children,
  ...props
}: LangTextProps) {
  return (
    <Tag lang={toBcp47(lang)} className={className} {...props}>
      {children}
    </Tag>
  );
}

export interface LangRegionProps
  extends Omit<HTMLAttributes<HTMLElement>, 'lang'> {
  lang: AppLangId;
  as?: LangRegionTag;
  children: ReactNode;
}

/**
 * Container wrapper emitting a normalized BCP-47 `lang` attribute for multi-element
 * foreign-language regions (WCAG 2.2 SC 3.1.2 / Technique H58).
 */
export function LangRegion({
  lang,
  as: Tag = 'div',
  className,
  children,
  ...props
}: LangRegionProps) {
  return (
    <Tag lang={toBcp47(lang)} className={className} {...props}>
      {children}
    </Tag>
  );
}
