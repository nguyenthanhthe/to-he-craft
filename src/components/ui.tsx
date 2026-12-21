'use client';

import { X } from 'lucide-react';
import { createContext, useContext, useEffect, useId, useRef } from 'react';
import type {
  AriaAttributes,
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  KeyboardEvent,
  ReactNode,
  RefObject,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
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

/* --------------------------- Native Dialogs --------------------------- */

export function restoreDialogFocus(
  opener: HTMLElement | null,
  fallback?: HTMLElement | RefObject<HTMLElement | null> | null,
): void {
  if (opener && opener.isConnected) {
    opener.focus();
    return;
  }
  const fallbackEl =
    fallback && 'current' in fallback ? fallback.current : fallback;
  if (fallbackEl && fallbackEl.isConnected) {
    fallbackEl.focus();
    return;
  }
  if (typeof document !== 'undefined') {
    const mainTarget = document.querySelector<HTMLElement>(
      'main button:not([disabled]), main a[href], main [tabindex]:not([tabindex="-1"])',
    );
    mainTarget?.focus();
  }
}

function useNativeDialog({
  open,
  onClose,
  fallbackFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        openerRef.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        try {
          dialog.showModal();
        } catch {
          // Ignore if already open or detached in tests
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener || fallbackFocusRef) {
        restoreDialogFocus(opener, fallbackFocusRef);
      }
      if (openRef.current) {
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
  }, [onClose, fallbackFocusRef]);

  useEffect(() => {
    return () => {
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener) {
        restoreDialogFocus(opener, fallbackFocusRef);
      }
    };
  }, [fallbackFocusRef]);

  return dialogRef;
}

/* -------------------------------- Modal ------------------------------- */

export function Modal({
  open,
  onClose,
  children,
  size = 'max-w-3xl',
  title,
  ariaLabel,
  fallbackFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: string;
  title?: string;
  ariaLabel?: string;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}) {
  const titleId = useId();
  const dialogRef = useNativeDialog({ open, onClose, fallbackFocusRef });

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel : undefined}
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-2xl border border-[#E2DFD5] bg-white p-0 text-[#0F172A] shadow-xl',
        size,
      )}
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#E2DFD5] bg-[#F7F5EE] px-5 py-3">
        <h2 id={titleId} className="text-sm font-bold tracking-wide text-[#0F172A]">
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

/* ------------------------------- Drawer ------------------------------- */

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  icon,
  closeLabel = 'Đóng',
  footer,
  children,
  className,
  headerClassName,
  fallbackFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  closeLabel?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}) {
  const titleId = useId();
  const dialogRef = useNativeDialog({ open, onClose, fallbackFocusRef });

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-modal="true"
      aria-labelledby={titleId}
      className={cn(
        'm-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-0 border-l border-[#E2DFD5] bg-[#F7F5EE] p-0 text-[#0F172A] shadow-2xl backdrop:bg-[#0F172A]/50 backdrop:backdrop-blur-xs',
        className,
      )}
    >
      {open && (
        <div className="flex h-full w-full flex-col">
          <header
            className={cn(
              'flex items-center justify-between gap-2 border-b border-[#E2DFD5] bg-white px-4 py-3',
              headerClassName,
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              {icon}
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="truncate font-serif text-base font-bold text-[#0F172A]"
                >
                  {title}
                </h2>
                {subtitle}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={closeLabel}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E2DFD5] bg-[#FAF8F2] text-[#475569] hover:border-[#0F172A] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          {children}

          {footer}
        </div>
      )}
    </dialog>
  );
}

/* -------------------------------- Tabs -------------------------------- */

function findNextEnabledIndex<T extends { disabled?: boolean }>(
  items: readonly T[],
  startIndex: number,
  direction: 1 | -1,
): number {
  const len = items.length;
  if (len === 0) return -1;
  for (let step = 1; step <= len; step++) {
    const idx = (startIndex + direction * step + len) % len;
    if (!items[idx]?.disabled) return idx;
  }
  return -1;
}

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface TabsProps<T extends string> {
  items: readonly TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  idPrefix?: string;
  className?: string;
  getTabClassName?: (item: TabItem<T>, isActive: boolean) => string;
}

export function Tabs<T extends string>({
  items,
  active,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  idPrefix,
  className,
  getTabClassName,
}: TabsProps<T>) {
  const autoPrefix = useId();
  const prefix = idPrefix ?? autoPrefix;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeIndex = items.findIndex((item) => item.id === active);
  const focusableIndex =
    activeIndex >= 0
      ? activeIndex
      : items.findIndex((item) => !item.disabled);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (e.key === 'ArrowRight') {
      nextIndex = findNextEnabledIndex(items, index, 1);
    } else if (e.key === 'ArrowLeft') {
      nextIndex = findNextEnabledIndex(items, index, -1);
    } else if (e.key === 'Home') {
      nextIndex = items.findIndex((item) => !item.disabled);
    } else if (e.key === 'End') {
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i]?.disabled) {
          nextIndex = i;
          break;
        }
      }
    } else {
      return;
    }

    if (nextIndex >= 0) {
      e.preventDefault();
      const target = items[nextIndex];
      if (target) {
        onChange(target.id);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={
        className ??
        'flex flex-wrap gap-1.5 rounded-xl border border-[#E2DFD5] bg-[#EFECE3] p-1'
      }
    >
      {items.map((item, index) => {
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`${prefix}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`${prefix}-panel-${item.id}`}
            tabIndex={index === focusableIndex ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={
              getTabClassName
                ? getTabClassName(item, isActive)
                : cn(
                    'flex min-h-11 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold leading-snug transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] motion-reduce:transition-none sm:text-sm',
                    isActive
                      ? 'border-[#1D4ED8] border-b-2 bg-[#1D4ED8] text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'border-transparent bg-transparent text-[#475569] hover:bg-white hover:text-[#0F172A]',
                  )
            }
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel<T extends string>({
  id,
  active,
  idPrefix,
  className,
  keepMounted = false,
  children,
}: {
  id: T;
  active: T;
  idPrefix: string;
  className?: string;
  keepMounted?: boolean;
  children: ReactNode;
}) {
  const isActive = active === id;
  if (!isActive && !keepMounted) return null;

  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${id}`}
      aria-labelledby={`${idPrefix}-tab-${id}`}
      hidden={!isActive}
      className={className}
    >
      {children}
    </div>
  );
}

/* ----------------------------- RadioGroup ----------------------------- */

export interface RadioOption<T extends string | number> {
  value: T;
  label: string;
  ariaLabel?: string;
  title?: string;
  disabled?: boolean;
  buttonProps?: Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'type' | 'role' | 'aria-checked' | 'tabIndex' | 'onClick' | 'onKeyDown' | 'className'
  > & { [key: `data-${string}`]: string | number | boolean | undefined };
  renderContent?: (checked: boolean) => ReactNode;
}

export interface RadioGroupProps<T extends string | number> {
  options: readonly RadioOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
  getOptionClassName?: (option: RadioOption<T>, checked: boolean) => string;
}

export function RadioGroup<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  className,
  getOptionClassName,
}: RadioGroupProps<T>) {
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const focusableIndex =
    selectedIndex >= 0
      ? selectedIndex
      : options.findIndex((opt) => !opt.disabled);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = findNextEnabledIndex(options, index, 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = findNextEnabledIndex(options, index, -1);
    } else if (e.key === 'Home') {
      nextIndex = options.findIndex((opt) => !opt.disabled);
    } else if (e.key === 'End') {
      for (let i = options.length - 1; i >= 0; i--) {
        if (!options[i]?.disabled) {
          nextIndex = i;
          break;
        }
      }
    } else {
      return;
    }

    if (nextIndex >= 0) {
      e.preventDefault();
      const target = options[nextIndex];
      if (target) {
        onChange(target.value);
        optionRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={className ?? 'flex flex-wrap gap-1.5'}
    >
      {options.map((option, index) => {
        const checked = value !== null && option.value === value;
        return (
          <button
            key={String(option.value)}
            ref={(el) => {
              optionRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.ariaLabel}
            title={option.title}
            tabIndex={index === focusableIndex ? 0 : -1}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={
              getOptionClassName
                ? getOptionClassName(option, checked)
                : cn(
                    'inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]',
                    checked
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#E2DFD5] bg-white text-[#475569] hover:text-[#0F172A]',
                  )
            }
            {...option.buttonProps}
          >
            {option.renderContent ? option.renderContent(checked) : option.label}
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
        'min-h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] outline-2 outline-transparent outline-offset-2 transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:text-sm',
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
        'w-full resize-none rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] outline-2 outline-transparent outline-offset-2 transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:text-sm',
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
        'min-h-11 w-full cursor-pointer rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] outline-2 outline-transparent outline-offset-2 transition-colors duration-150 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:text-sm',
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
