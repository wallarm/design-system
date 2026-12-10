// Inline editing in React.
// Ours: `createInlineEdit` for React, with its own state.
import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import {
  createInlineEdit,
  type InlineEdit,
  type InlineEditOptions,
} from '../behaviors/lists/inlineEdit';
import { createStore } from '../kernel/store';
import { box } from './usePrimitive';

/**
 * What `useInlineEdit` takes: `createInlineEdit`'s options without the state key.
 * @experimental
 */
export type UseInlineEditOptions<Value = string> = Omit<
  InlineEditOptions<{ editing: string | null }, Value>,
  'key'
>;

/**
 * What `useInlineEdit` returns.
 * @experimental
 */
export interface UseInlineEditResult<Value = string> {
  /** The id being edited, or `null`. Render its editor in place of its value. */
  editing: string | null;
  /** The behavior: `start`, `keydown`, `dblclick`, `bindInput`, `inputKeydown`, `end`, `cancel`, `pending`. */
  edit: InlineEdit<Value>;
}

/**
 * Edits values in place (`createInlineEdit` for React). One edit at a time across the ids it
 * is given; its options read the latest committed ones.
 *
 * ```tsx
 * const { editing, edit } = useInlineEdit({ value: id => names[id], commit: (id, text) => rename(id, text) });
 * ```
 * @experimental
 */
export function useInlineEdit<Value = string>(
  options: UseInlineEditOptions<Value>,
): UseInlineEditResult<Value> {
  const [{ store, edit, latest }] = useState(() => {
    const latest = box(options);
    const store = createStore<{ editing: string | null }>({ editing: null });
    const edit = createInlineEdit<{ editing: string | null }, Value>({ store }, () => ({
      ...latest.get(),
      key: 'editing',
    }));
    return { store, edit: edit as unknown as InlineEdit<Value>, latest };
  });
  useLayoutEffect(() => {
    latest.set(options);
  });
  const editing = useSyncExternalStore(
    store.subscribe,
    () => store.get().editing,
    () => store.get().editing,
  );
  return { editing, edit };
}
