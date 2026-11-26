import { type ReactNode, useState } from 'react';
import type {
  ChangeDetails,
  PathNode,
  PositionOptions,
  SelectHighlightReason,
  SelectReason,
} from '@wallarm-org/behaviors';
import { SelectHiddenSelect, SelectRoot } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import type { ListCollection, SelectDataItem } from './collection';
import { SelectContext } from './SelectContext';

export type SelectChangeDetails = ChangeDetails<SelectReason>;
export type SelectHighlightDetails = ChangeDetails<SelectHighlightReason>;

export type SelectValueMode = 'leaf' | 'path';

/**
 * The value's type, from `multiple` and `valueMode`: `'leaf'` (default) is the picked item's own
 * value, `string | null` (`string[]` with `multiple`); `'path'` is its root-first path, `string[]`
 * (`[]` for none; `string[][]` with `multiple`). A `multiple` that is a plain `boolean` gives the
 * union of both.
 */
export type SelectValue<M extends boolean, V extends SelectValueMode> = V extends 'path'
  ? M extends true
    ? string[][]
    : string[]
  : M extends true
    ? string[]
    : string | null;

interface SelectValueProps<M extends boolean, V extends SelectValueMode> {
  multiple?: M;
  /** `'leaf'` (default) or `'path'`; see `SelectValue`. */
  valueMode?: V;
  /** The selected value; `null` (`[]` in path mode) selects none. */
  value?: SelectValue<M, V>;
  defaultValue?: SelectValue<M, V>;
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (value: SelectValue<M, V>, details: SelectChangeDetails) => void;
}

export type SelectProps<
  T extends SelectDataItem = SelectDataItem,
  M extends boolean = boolean,
  V extends SelectValueMode = SelectValueMode,
> = TestableProps &
  SelectValueProps<M, V> & {
    children?: ReactNode;
    /** The items, from the lab `createListCollection` (a `useSelectSearch` result works too). */
    collection: ListCollection<T>;
    open?: boolean;
    defaultOpen?: boolean;
    /** Called before the change; `details.cancel()` keeps the current state. */
    onOpenChange?: (open: boolean, details: SelectChangeDetails) => void;
    /** The highlighted option; `null` or not given leaves it uncontrolled, as the DS. */
    highlightedValue?: string | null;
    /** Called before the highlight moves; `details.cancel()` keeps it. */
    onHighlightChange?: (value: string | null, details: SelectHighlightDetails) => void;
    /** Whether a pick closes the list. Default `!multiple`, as in Ark. */
    closeOnSelect?: boolean;
    /** Single only: picking the selected option again clears the value. Default false. */
    deselectable?: boolean;
    /** Shows a spinner in the `SelectButton`. */
    loading?: boolean;
    disabled?: boolean;
    /** `aria-invalid` on the trigger and the invalid look of `SelectInput`. */
    invalid?: boolean;
    required?: boolean;
    /** The hidden select's `name`: what a form submits the value as. */
    name?: string;
    /** The id of the form the hidden select belongs to, when it sits outside it. */
    form?: string;
    /** The trigger's id, for a `<label htmlFor>`. */
    id?: string;
    /** Merged over the DS defaults (`bottom-start`, 4 px away, 4 px from the viewport edge). */
    positioning?: PositionOptions;
    /** Nested levels: a branch can be picked, not only opened. Default false. */
    allowParentSelection?: boolean;
  };

type Value = string | string[] | string[][] | null | undefined;

// The root-first path to `key` in the tree, if it is there.
const findPath = (nodes: PathNode[], key: string): string[] | undefined => {
  for (const node of nodes) {
    if (node.value === key) return [key];
    const inner = node.children && findPath(node.children, key);
    if (inner) return [node.value, ...inner];
  }
  return undefined;
};
// `[key]` when the tree lacks it (a flat value always has that path).
const pathTo = (nodes: PathNode[], key: string) => findPath(nodes, key) ?? [key];
// The lab value as kernel paths: a leaf key gets its path from the tree (R27: keys are unique).
const toPaths = (value: Value, path: boolean, tree: PathNode[]): string[][] | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return [];
  if (path) {
    if (value.length === 0) return [];
    return Array.isArray(value[0]) ? (value as string[][]) : [value as string[]];
  }
  return (Array.isArray(value) ? (value as string[]) : [value]).map(key => pathTo(tree, key));
};
const leaf = (path: string[]) => path.at(-1) ?? '';
const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item, index) => item === b[index]);
// Zag `updateSelectedItemMap`: each current value's item, found now or remembered; others dropped.
const remember = (
  known: ReadonlyMap<string, SelectDataItem>,
  collection: ListCollection<SelectDataItem>,
  values: string[],
): ReadonlyMap<string, SelectDataItem> =>
  new Map(
    values.flatMap(item => {
      const found = collection.find(item) ?? known.get(item);
      return found ? [[item, found] as const] : [];
    }),
  );

/**
 * Select on the behaviors `select` primitive, styled as `components/Select`. Renders a `div` (Ark's
 * root, which holds the hidden form select) around its parts. `value` is `string | null`, or
 * `string[]` with `multiple`; with `valueMode: 'path'`, a root-first path (`string[]`), or
 * `string[][]` with `multiple`. Items with `children` open nested levels (`SelectLevels`).
 */
export const Select = <
  T extends SelectDataItem,
  M extends boolean = false,
  V extends SelectValueMode = 'leaf',
>(
  props: SelectProps<T, M, V>,
) => {
  const {
    children,
    collection,
    multiple = false,
    valueMode = 'leaf',
    value,
    defaultValue,
    onValueChange: _onValueChange,
    highlightedValue,
    loading = false,
    disabled = false,
    invalid = false,
    id,
    positioning,
    'data-testid': testId,
    ...options
  } = props;
  // Zag's `selectedItemMap`: the selected values' items, from the collection or as last seen, so a
  // value the search hides keeps its label. Seeded from the first value, refreshed (and pruned to
  // the current values) whenever the value or the collection changes.
  const isPath = valueMode === 'path';
  const paths = toPaths(value, isPath, collection.tree);
  const defaultPaths = toPaths(defaultValue, isPath, collection.tree);
  const [selection, setSelection] = useState(() => {
    const values = (paths ?? defaultPaths ?? []).map(leaf);
    return { values, collection, picked: remember(new Map(), collection, values) };
  });
  const values = paths === undefined ? selection.values : paths.map(leaf);
  if (selection.collection !== collection || !sameList(selection.values, values)) {
    setSelection({ values, collection, picked: remember(selection.picked, collection, values) });
  }
  const itemOf = (item: string) => collection.find(item) ?? selection.picked.get(item);

  const handleValueChange = (picked: string[][], details: SelectChangeDetails) => {
    const next = picked.map(leaf);
    const out = isPath
      ? multiple
        ? picked
        : (picked[0] ?? [])
      : multiple
        ? next
        : (next[0] ?? null);
    // `out` is the shape `SelectValue<M, V>` names for this `multiple` and `valueMode`.
    props.onValueChange?.(out as SelectValue<M, V>, details);
    // Uncontrolled: the kernel holds the value, so record it here (a controlled one comes back
    // through `value`).
    if (value === undefined && !details.canceled) {
      setSelection(known => ({
        values: next,
        collection,
        picked: remember(known.picked, collection, next),
      }));
    }
  };
  const items = () => collection.tree;

  return (
    <TestIdProvider value={testId}>
      <SelectContext value={{ loading, itemOf, matches: collection.matches }}>
        <SelectRoot
          {...options}
          items={items}
          multiple={multiple}
          value={paths}
          defaultValue={defaultPaths}
          onValueChange={handleValueChange}
          highlightedValue={highlightedValue ?? undefined}
          disabled={disabled}
          invalid={invalid}
          ids={id === undefined ? undefined : { trigger: () => id }}
          positioning={{
            placement: 'bottom-start',
            offset: { mainAxis: 4 },
            gutter: 4,
            overflowPadding: 4,
            ...positioning,
          }}
        >
          <div data-slot='select' data-testid={testId} data-invalid={invalid ? '' : undefined}>
            <SelectHiddenSelect />
            {children}
          </div>
        </SelectRoot>
      </SelectContext>
    </TestIdProvider>
  );
};

Select.displayName = 'Select';
