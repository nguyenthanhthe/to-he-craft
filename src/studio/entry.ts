export type StudioEntryTarget = { kind: 'studio' };

/**
 * Resolve the entry target for `/`.
 * Tò He Studio is the sole experience, so all incoming queries open Studio directly.
 */
export function resolveStudioEntry(search = '', origin = ''): StudioEntryTarget {
  void search;
  void origin;
  return { kind: 'studio' };
}
