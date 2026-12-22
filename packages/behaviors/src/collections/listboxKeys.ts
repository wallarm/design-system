// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: an item's id is `partId(id, 'item', key)` (kernel/ids.ts), as `view.id('item', key)`
// builds it, instead of upstream's `idPart`.
// Keys and element ids of a list's built-in options, like a select-all
// option, apart from the options themselves, so a list that only checks for
// one doesn't ship it.
import { partId } from '../kernel/ids';

// Select-all keys in the highlight. Never a real item's.
const SELECT_ALL = '\u0000select-all';

const selectAllKey = (group?: string): string =>
  group === undefined ? SELECT_ALL : `${SELECT_ALL}:${group}`;
const isSelectAll = (key: string): boolean => key.startsWith(SELECT_ALL);

/**
 * The id of an option's element: an item's from its key, or a built-in
 * option's, like a create or select-all option, from its name.
 */
function optionId(id: string, key: string): string {
  if (!key.startsWith('\u0000')) {
    return partId(id, 'item', key);
  }
  return `${id}-${key.slice(1).replace(/[^\w-]/g, '-')}`;
}

export { isSelectAll, optionId, SELECT_ALL, selectAllKey };
