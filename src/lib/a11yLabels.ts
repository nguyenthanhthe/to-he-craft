/**
 * Pure accessibility label helpers for WCAG 2.2 SC 2.5.3 (Label in Name)
 * and SC 4.1.2 (Name, Role, Value).
 */

export const SR_CONTEXT_SEPARATOR = ' — ';

/**
 * Normalizes whitespace and case for WCAG 2.5.3 label-in-name comparisons.
 */
export function normalizeAccessibleText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLocaleLowerCase();
}

/**
 * Computes the expected accessible name produced by LabeledControl when
 * rendering visible text followed by optional screen-reader-only context.
 */
export function computeAccessibleLabel(
  visibleLabel: string,
  srContext?: string,
): string {
  const visible = visibleLabel.trim();
  const context = srContext?.trim();
  if (!context) return visible;
  if (normalizeAccessibleText(context) === normalizeAccessibleText(visible)) {
    return visible;
  }
  return `${visible}${SR_CONTEXT_SEPARATOR}${context}`;
}

/**
 * Returns true when the accessible name contains the visible label text
 * (per WCAG 2.2 SC 2.5.3 / G208).
 */
export function isLabelInName(
  visibleLabel: string,
  accessibleName: string,
): boolean {
  const normalizedVisible = normalizeAccessibleText(visibleLabel);
  if (!normalizedVisible) return true;
  const normalizedName = normalizeAccessibleText(accessibleName);
  return normalizedName.includes(normalizedVisible);
}
