import type { ReactNode } from 'react';
import { useEffect } from 'react';

import { useTestId } from '../../../utils/testId';
import {
  createListCollection,
  type ListCollection,
  Select,
  type SelectDataItem,
  type SelectValue,
} from '../Select';
import { useInlineEdit, useInlineEditSubmitMode } from './InlineEditContext';

export interface InlineEditSelectProps {
  /** Options; the collection is built here. Provide exactly one of `items` / `collection`. */
  items?: SelectDataItem[];
  /** A prebuilt lab collection. Provide exactly one of `items` / `collection` (dev warning). */
  collection?: ListCollection<SelectDataItem>;
  multiple?: boolean;
  /**
   * The prewired lab `Select` root: the draft, `defaultOpen` and commit-on-close live here.
   * `children` are ordinary lab `Select` parts (`SelectButton` / `SelectInput`,
   * `SelectPositioner > SelectContent > SelectOption…`).
   */
  children: ReactNode;
}

/**
 * DS `InlineEditSelect` on the lab `Select`. The draft stays the DS `string[]` (single too), so
 * `onValueCommit` gets what it got in DS; the lab Select's single `string | null` is adapted here.
 */
export const InlineEditSelect = ({
  items,
  collection,
  multiple = false,
  children,
}: InlineEditSelectProps) => {
  // Transparent pass-through: the ambient InlineEdit cascade reaches Select's own provider.
  const testId = useTestId();
  const { value, setValue, submit } = useInlineEdit();
  useInlineEditSubmitMode('none');

  // React Compiler memoizes this on `items` (DS hand-memoized it).
  const collectionFromItems = createListCollection({ items: items ?? [] });

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const hasItems = items !== undefined;
    if (hasItems === (collection !== undefined)) {
      // biome-ignore lint/suspicious/noConsole: dev-only warning surface
      console.warn(
        `InlineEditSelect: provide exactly one of \`items\` or \`collection\` (got ${
          hasItems ? 'both' : 'neither'
        }).`,
      );
    }
  }, [items, collection]);

  const resolvedCollection = collection ?? collectionFromItems;
  // A plain-string committed value is a natural single-select shape: normalize it.
  const selected = Array.isArray(value)
    ? value.filter((key): key is string => typeof key === 'string')
    : typeof value === 'string' && value !== ''
      ? [value]
      : [];

  const handleValueChange = (next: SelectValue<boolean, 'leaf'>) =>
    setValue(Array.isArray(next) ? next : typeof next === 'string' ? [next] : []);
  const handleOpenChange = (open: boolean) => {
    if (!open) submit();
  };

  return (
    <Select
      data-testid={testId}
      defaultOpen
      defaultHighlightedValue={selected[0] ?? resolvedCollection.firstValue}
      collection={resolvedCollection}
      multiple={multiple}
      value={multiple ? selected : (selected[0] ?? null)}
      onValueChange={handleValueChange}
      onOpenChange={handleOpenChange}
    >
      {children}
    </Select>
  );
};

InlineEditSelect.displayName = 'InlineEditSelect';
