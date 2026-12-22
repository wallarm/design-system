import { applyKnownFieldHelpers } from '../../../../components/FilterInput/lib/applyKnownFieldHelpers';
import type { FieldMetadata } from '../../../../components/FilterInput/types';

const cache = new WeakMap<FieldMetadata[], FieldMetadata[]>();

/**
 * DS `useMemo(() => applyKnownFieldHelpers(rawFields), [rawFields])`, by the `fields` array's
 * identity: the value-sync effect depends on `fields`, and React Compiler does not memoize a value
 * that flows into a hook (it prunes the scope), so a fresh array each render loops the sync. A
 * module cache keeps it render-pure without a hand memo.
 */
export const withKnownFieldHelpers = (raw: FieldMetadata[]): FieldMetadata[] => {
  let fields = cache.get(raw);
  if (!fields) {
    fields = applyKnownFieldHelpers(raw);
    cache.set(raw, fields);
  }
  return fields;
};
