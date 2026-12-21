'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/utils';
import { SR_CONTEXT_SEPARATOR } from '@/lib/a11yLabels';

/* --------------------------- LabeledControl --------------------------- */

type LabeledControlBaseProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'children'
> & {
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  'data-testid'?: string;
  [key: `data-${string}`]: string | number | boolean | undefined;
};

/**
 * Visible-text variant: requires `visibleLabel` and forbids `aria-label`
 * so the accessible name always begins with the visible text (WCAG 2.2 SC 2.5.3 / G208).
 */
export type LabeledControlVisibleProps = LabeledControlBaseProps & {
  iconOnly?: false;
  visibleLabel: ReactNode;
  visibleLabelClassName?: string;
  srContext?: string;
  'aria-label'?: never;
  children?: never;
};

/**
 * Icon-only variant: requires `iconOnly: true` and an explicit `aria-label`
 * (WCAG 2.2 SC 4.1.2 / ARIA14).
 */
export type LabeledControlIconOnlyProps = LabeledControlBaseProps & {
  iconOnly: true;
  'aria-label': string;
  visibleLabel?: never;
  visibleLabelClassName?: never;
  srContext?: never;
  children?: ReactNode;
};

export type LabeledControlProps =
  | LabeledControlVisibleProps
  | LabeledControlIconOnlyProps;

export function LabeledControl(props: LabeledControlProps) {
  if (props.iconOnly) {
    const {
      iconOnly: _iconOnly,
      type = 'button',
      icon,
      trailingIcon,
      children,
      'aria-label': ariaLabel,
      ...rest
    } = props;
    void _iconOnly;
    return (
      <button type={type} aria-label={ariaLabel} {...rest}>
        {/* eslint-disable-next-line no-restricted-syntax -- iconOnly primitive enforces ARIA14 via discriminated union */}
        {icon}
        {/* eslint-disable-next-line no-restricted-syntax -- iconOnly primitive enforces ARIA14 via discriminated union */}
        {children}
        {/* eslint-disable-next-line no-restricted-syntax -- iconOnly primitive enforces ARIA14 via discriminated union */}
        {trailingIcon}
      </button>
    );
  }

  const {
    iconOnly: _iconOnly,
    type = 'button',
    icon,
    trailingIcon,
    visibleLabel,
    visibleLabelClassName,
    srContext,
    ...rest
  } = props;
  void _iconOnly;
  const trimmedSrContext = srContext?.trim();

  return (
    <button type={type} {...rest}>
      {icon}
      <span className={visibleLabelClassName}>{visibleLabel}</span>
      {trimmedSrContext ? (
        <span className="sr-only">
          {SR_CONTEXT_SEPARATOR}
          {trimmedSrContext}
        </span>
      ) : null}
      {trailingIcon}
    </button>
  );
}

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
          <X className="h-4 w-4" aria-hidden="true" />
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

export function Input({
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const autoId = useId();
  return (
    <input
      id={id ?? autoId}
      className={cn(
        'min-h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] outline-none transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 sm:text-sm',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const autoId = useId();
  return (
    <textarea
      id={id ?? autoId}
      className={cn(
        'w-full resize-none rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] outline-none transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 sm:text-sm',
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  id,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const autoId = useId();
  return (
    <select
      id={id ?? autoId}
      className={cn(
        'min-h-11 w-full cursor-pointer rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] outline-none transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 sm:text-sm',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
