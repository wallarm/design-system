// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Ours: the key's prefix is `wds-resizable:`.
// Saved layouts, for groups with an `autoSaveId`. One entry per group, holding
// a layout for each set of panels it has had, so panels that come and go
// each get back the sizes they were left at.

import { isRecord } from '../../kernel/narrow';

/**
 * Where layouts are saved: `localStorage` by default. Anything with the same
 * two methods works, like `sessionStorage` or a cookie, which a server can
 * read to render the saved sizes on the first paint.
 * @stable
 */
type ResizableStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

/**
 * The key a group saves under, from its `autoSaveId`.
 * @stable
 */
const storageKey = (autoSaveId: string) => `wds-resizable:${autoSaveId}`;

// Reading `localStorage` throws where storage is blocked, like a sandboxed
// iframe. Saving is a convenience, so it's skipped there.
function defaultStorage(): ResizableStorage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function entries(storage: ResizableStorage, key: string) {
  try {
    const saved: unknown = JSON.parse(storage.getItem(key) ?? '{}');
    return isRecord(saved) ? saved : {};
  } catch {
    return {};
  }
}

/** The layout saved for these panels, if there is one that fits them. */
function loadLayout(autoSaveId: string, ids: readonly string[], storage = defaultStorage()) {
  if (!storage) {
    return undefined;
  }
  const layout = entries(storage, storageKey(autoSaveId))[ids.join(',')];
  if (!Array.isArray(layout) || layout.length !== ids.length) {
    return undefined;
  }
  const sizes = layout.filter(
    (size): size is number => typeof size === 'number' && Number.isFinite(size),
  );
  return sizes.length === ids.length ? sizes : undefined;
}

function saveLayout(
  autoSaveId: string,
  ids: readonly string[],
  layout: readonly number[],
  storage = defaultStorage(),
) {
  if (!storage) {
    return;
  }
  const key = storageKey(autoSaveId);
  const saved = entries(storage, key);
  saved[ids.join(',')] = layout.map(size => Math.round(size * 1000) / 1000);
  try {
    storage.setItem(key, JSON.stringify(saved));
  } catch {
    // Full or blocked storage keeps the layout for this visit only.
  }
}

export { loadLayout, type ResizableStorage, saveLayout, storageKey };
