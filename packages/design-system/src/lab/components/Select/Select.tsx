import { type HTMLAttributes, type ReactNode, useRef, useState } from 'react';
import type {
  ChangeDetails,
  ListHighlightDetails,
  ListStatus,
  PathNode,
  PositionOptions,
  SelectHighlightReason,
  SelectReason,
} from '@wallarm-org/behaviors';
import { SelectHiddenSelect, SelectRoot } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import {
  resolveVirtual,
  useVirtualWindows,
  type VirtualOptions,
  VirtualWindows,
} from '../../lib/virtual';
import { useField, useFieldControl } from '../Field/FieldContext';
import type { ListCollection, SelectDataItem, SelectSearch } from './collection';
import { SelectContext } from './SelectContext';

/**
 * Why the value changes: every word a `setValue` sender passes (`list-navigation`: an arrow,
 * Home, End or typeahead on a closed single trigger; `remove-press`: a `SelectInput` tag's close; `action`:
 * `SelectApply` with a changed draft).
 */
export type SelectValueChangeReason = Extract<
  SelectReason,
  | 'item-press'
  | 'list-navigation'
  | 'action'
  | 'clear-press'
  | 'remove-press'
  | 'content-commit'
  | 'reset'
>;
export type SelectValueChangeDetails = ChangeDetails<SelectValueChangeReason>;
/**
 * Why it opens or closes: every word a `setOpen` / `openOn` / layer-dismiss sender passes
 * (`action`: `SelectApply` or `SelectCancel`; `parent-close`: its logical parent closed).
 */
export type SelectOpenChangeReason = Extract<
  SelectReason,
  | 'trigger-press'
  | 'item-press'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'action'
  | 'content-commit'
  | 'parent-close'
>;
export type SelectOpenChangeDetails = ChangeDetails<SelectOpenChangeReason>;
/** Why the highlight moves: every word a `highlight(` sender passes (`close`: the list closed;
 * `item-removed`: a search unmounted the highlighted row). */
export type SelectHighlightChangeReason = Extract<
  SelectHighlightReason,
  'item-hover' | 'item-press' | 'list-navigation' | 'trigger-press' | 'item-removed' | 'close'
>;
export type SelectHighlightChangeDetails = ChangeDetails<SelectHighlightChangeReason>;
/** `onHighlight`'s details: the landed row's `index` in its list. */
export type SelectHighlightDetails = ListHighlightDetails;
/** `loadChildren`'s details: `signal` aborts on unmount. */
export interface SelectLoadChildrenDetails {
  signal: AbortSignal;
}

type KernelOpenChange = (open: boolean, details: ChangeDetails<SelectReason>) => void;
type KernelHighlightChange = (
  value: string | null,
  details: ChangeDetails<SelectHighlightReason>,
) => void;

export type SelectValueMode = 'leaf' | 'path';

/**
 * The value's type, from `multiple` and `valueMode`: `'leaf'` (default) is the picked item's own
 * value, `string | null` (`string[]` with `multiple`); `'path'` is its root-first path, `string[]`
 * (`[]` for none; `string[][]` with `multiple`). A `multiple` that is a plain `boolean` gives the
 * union of both. Single only, a content level's committed custom value (any non-string) is the
 * leaf value itself, or the path's last element after the content node's key (R77).
 */
export type SelectValue<M extends boolean, V extends SelectValueMode> = V extends 'path'
  ? M extends true
    ? string[][]
    : Array<string | object>
  : M extends true
    ? string[]
    : string | object | null;

interface SelectValueProps<M extends boolean, V extends SelectValueMode> {
  multiple?: M;
  /** `'leaf'` (default) or `'path'`; see `SelectValue`. */
  valueMode?: V;
  /** The selected value; `null` (`[]` in path mode) selects none. */
  value?: SelectValue<M, V>;
  defaultValue?: SelectValue<M, V>;
  /** Called before the change; `details.cancel()` keeps the current value. */
  onValueChange?: (value: SelectValue<M, V>, details: SelectValueChangeDetails) => void;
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
    onOpenChange?: (open: boolean, details: SelectOpenChangeDetails) => void;
    /** The highlighted option, controlled; `null` is controlled with nothing highlighted (R206). */
    highlightedValue?: string | null;
    /** The option highlighted on open, uncontrolled. */
    defaultHighlightedValue?: string | null;
    /** Called before the highlight moves; `details.cancel()` keeps it. */
    onHighlightChange?: (value: string | null, details: SelectHighlightChangeDetails) => void;
    /**
     * A keyboard move (or a controlled `highlightedValue` change) landed, mounted or not:
     * `details.index` is the row's place in its list (the visible items, the search results or the
     * level), so a window can scroll there. UI SDK's `onHighlight`; give options their `index`.
     */
    onHighlight?: (value: string | null, details: SelectHighlightDetails) => void;
    /** Whether a pick closes the list. Default `!multiple`, as in Ark. */
    closeOnSelect?: boolean;
    /** Single only: picking the selected option again clears the value. Default false. */
    deselectable?: boolean;
    /** Shows a spinner in the `SelectButton`. */
    loading?: boolean;
    /** Default: the enclosing lab Field's (R56). */
    disabled?: boolean;
    /** `aria-invalid` on the trigger and the invalid look of `SelectInput`. Default: the Field's. */
    invalid?: boolean;
    /** Default: the Field's. */
    required?: boolean;
    /** Focusable, but nothing opens it or changes the value (Zag). Default: the Field's. */
    readOnly?: boolean;
    /** The hidden select's `name`: what a form submits the value as. */
    name?: string;
    /** The id of the form the hidden select belongs to, when it sits outside it. */
    form?: string;
    /** On the root `div`, as Ark's root takes it (a wrapper such as FilterDropdown sizes it). */
    className?: string;
    /** The root's `data-slot`, as a wrapper renames it (FilterDropdown's). Default `select`. */
    'data-slot'?: string;
    /** Attributes for the root `div`, as a wrapper takes them (FilterCascade's). */
    rootProps?: Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'className'>;
    /**
     * The trigger's id, for a `<label htmlFor>`. In a lab Field the hidden select takes the
     * Field's id instead, so `FieldLabel` names it and a click on the label focuses the trigger.
     */
    id?: string;
    /** Merged over the DS defaults (`bottom-start`, 4 px away, 4 px from the viewport edge). */
    positioning?: PositionOptions;
    /** Nested levels: a branch can be picked, not only opened. Default false. */
    allowParentSelection?: boolean;
    /**
     * Default true. `false`: a keyboard open with nothing picked highlights nothing and opens no
     * level until an arrow moves (FilterCascade's, as DS); a picked path is still highlighted.
     */
    highlightOnOpen?: boolean;
    /**
     * The children of an item the collection marks with `hasChildren`, loaded when it is first
     * highlighted or on a picked path (FilterCascade's, plus `signal`, aborted on unmount). Loaded
     * once; a failed level reloads only through its Retry.
     */
    loadChildren?: (item: T, path: string[], details: SelectLoadChildrenDetails) => Promise<T[]>;
    /** Every level of a branch starts with an option that picks the branch, labelled this. */
    parentLabel?: string | ((item: T) => string);
    /** The value text of a content level's custom value; the content node's label by default. */
    formatCustom?: (custom: unknown) => string;
    /**
     * Renders only the rows in view: a `SelectContent` with no children (the visible items as
     * default rows) and each panel of a `SelectLevels` without a render function, its search list
     * too. `estimate` is a row's height before it is measured (default 33, a row and its gap),
     * `overscan` the rows past each edge (default 4). Groups and separators aren't windowed. With
     * children or a render function, a dev warning and every row. `findable: true` lets find in
     * page match a flat `SelectContent`'s rows out of view, while the list is open (R114).
     */
    virtual?: boolean | VirtualOptions;
    /**
     * Loads the next page of the top list (or the search list), UI SDK's: once per page when the
     * highlight reaches its last row, End or ArrowDown presses against it, or its scroller nears
     * its end (40px); again at the same count only after an `error`.
     */
    onLoadMore?: () => void;
    /**
     * The paged list's status: `loading` shows three outline rows after the last row (and hides
     * the empty state), `error` a `Couldn’t load` row with a Retry. Default `idle`.
     */
    status?: ListStatus;
  };

type Value = string | object | null | undefined;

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
// The root-first path to the tree's first content node: where a leaf-mode custom value sits.
const contentPath = (nodes: PathNode[]): string[] | undefined => {
  for (const node of nodes) {
    if (node.content) return [node.value];
    const inner = node.children && contentPath(node.children);
    if (inner) return [node.value, ...inner];
  }
  return undefined;
};
// The lab value as kernel paths and custom value: a leaf key gets its path from the tree (R27:
// keys are unique); a non-string is a content level's custom value (R77), the last element of a
// single path or a leaf value of its own, which sits at the first content node.
const toKernel = (
  value: Value,
  path: boolean,
  tree: PathNode[],
): { paths?: string[][]; custom?: unknown } => {
  if (value === undefined) return {};
  if (value === null) return { paths: [] };
  if (Array.isArray(value)) {
    if (!path) return { paths: (value as string[]).map(key => pathTo(tree, key)) };
    if (value.length === 0) return { paths: [] };
    if (Array.isArray(value[0])) return { paths: value as string[][] };
    const last: unknown = value.at(-1);
    return typeof last === 'string'
      ? { paths: [value as string[]] }
      : { paths: [value.slice(0, -1) as string[]], custom: last };
  }
  if (typeof value === 'string') return { paths: [pathTo(tree, value)] };
  const at = contentPath(tree);
  return at ? { paths: [at], custom: value } : { paths: [] };
};
const leaf = (path: string[]) => path.at(-1) ?? '';
const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item, index) => item === b[index]);
// Zag `updateSelectedItemMap`: each current value's item, found now or remembered; others dropped.
const remember = (
  known: ReadonlyMap<string, SelectDataItem>,
  find: (value: string) => SelectDataItem | undefined,
  values: string[],
): ReadonlyMap<string, SelectDataItem> =>
  new Map(
    values.flatMap(item => {
      const found = find(item) ?? known.get(item);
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
    onOpenChange,
    onHighlightChange,
    loading = false,
    disabled,
    invalid,
    required,
    readOnly,
    id,
    positioning,
    loadChildren,
    parentLabel,
    formatCustom,
    virtual,
    onHighlight,
    onLoadMore,
    status,
    className,
    'data-slot': dataSlot = 'select',
    'data-testid': testId,
    rootProps,
    ...options
  } = props;
  const windowed = resolveVirtual(virtual, 33);
  const { windows, onHighlight: reveal } = useVirtualWindows(onHighlight);
  // The items `loadChildren` gave, by value: state for render (B10: `itemOf` finds them), and a
  // ref the loader reads, since a picked path's next load starts before React renders again.
  const [loaded, setLoaded] = useState<ReadonlyMap<string, T>>(() => new Map());
  const known = useRef(new Map<string, T>());
  const find = (item: string) => collection.find(item) ?? loaded.get(item);
  // Zag's `selectedItemMap`: the selected values' items, from the collection or as last seen, so a
  // value the search hides keeps its label. Seeded from the first value, refreshed (and pruned to
  // the current values) whenever the value or the collection changes.
  const isPath = valueMode === 'path';
  const own = toKernel(value, isPath, collection.tree);
  const initial = toKernel(defaultValue, isPath, collection.tree);
  const paths = own.paths;
  const defaultPaths = initial.paths;
  const [selection, setSelection] = useState(() => {
    const values = (paths ?? defaultPaths ?? []).map(leaf);
    return { values, collection, loaded, picked: remember(new Map(), find, values) };
  });
  const values = paths === undefined ? selection.values : paths.map(leaf);
  if (
    selection.collection !== collection ||
    selection.loaded !== loaded ||
    !sameList(selection.values, values)
  ) {
    setSelection({ values, collection, loaded, picked: remember(selection.picked, find, values) });
  }
  const itemOf = (item: string) => find(item) ?? selection.picked.get(item);

  // In a lab Field (R65): own props win key by key (R56); the hidden select is the control part.
  const field = useField();
  const control = useFieldControl();
  const isDisabled = disabled ?? field?.disabled ?? false;
  const isInvalid = invalid ?? field?.invalid ?? false;
  const isRequired = required ?? field?.required ?? false;
  const isReadOnly = readOnly ?? field?.readOnly ?? false;
  const labelledBy = control && field?.ariaLabelledby;
  // Ark gives the trigger no description, so FieldDescription is never heard: the lab adds it.
  const trigger = control && {
    'aria-labelledby': labelledBy,
    'aria-describedby': control.attrs['aria-describedby'] as string | undefined,
    // The Field's error, only while the Select itself is invalid (own `invalid` wins, R56).
    'aria-errormessage': isInvalid
      ? (control.attrs['aria-errormessage'] as string | undefined)
      : undefined,
  };

  const handleValueChange = (
    picked: string[][],
    details: ChangeDetails<SelectReason> & { custom?: unknown },
  ) => {
    const next = picked.map(leaf);
    // R77: a content commit's custom value follows its path, or is the leaf value.
    const { custom } = details;
    const single = isPath
      ? custom === undefined
        ? (picked[0] ?? [])
        : [...(picked[0] ?? []), custom]
      : custom === undefined
        ? (next[0] ?? null)
        : custom;
    const out = multiple ? (isPath ? picked : next) : single;
    // `out` is the shape `SelectValue<M, V>` names for this `multiple` and `valueMode`; the
    // kernel details pass through as is (`cancel()` works), typed to the senders' words. Read
    // through `props`, as before: the destructured handler changes what React Compiler memoizes
    // and broke the FilterCascade search parity test ("trims the query").
    props.onValueChange?.(out as SelectValue<M, V>, details as SelectValueChangeDetails);
    // Uncontrolled: the kernel holds the value, so record it here (a controlled one comes back
    // through `value`).
    if (value === undefined && !details.canceled) {
      setSelection(current => ({
        values: next,
        collection,
        loaded,
        picked: remember(current.picked, find, next),
      }));
    }
  };
  const items = () => collection.tree;
  // R86: a nested `useSelectSearch` (`searchIn: 'all'`) runs in the kernel, its `filterFn` read
  // through the items; `'top'` has already filtered `items`.
  // The context's widening (`SelectSearch<T>` is a `SelectSearch<SelectDataItem>`), as `itemOf`'s.
  const search: SelectSearch<SelectDataItem> | undefined = collection.search;
  const nestedSearch = () => {
    if (search?.in !== 'all' || !search.query) return undefined;
    const { query, filterFn } = search;
    const match =
      filterFn &&
      ((label: string, node: PathNode) => {
        const item = itemOf(node.value);
        return item ? filterFn(label, item, query) : false;
      });
    return { query, match };
  };
  const loadNodes =
    loadChildren &&
    (async (item: string, path: string[], details: SelectLoadChildrenDetails) => {
      const parent = collection.find(item) ?? known.current.get(item);
      if (!parent) throw new Error(`No item ${item}`);
      const list = await loadChildren(parent, path, details);
      for (const child of list) known.current.set(child.value, child);
      setLoaded(new Map(known.current));
      return collection.toNodes(list);
    });
  const labelOfParent =
    parentLabel === undefined
      ? undefined
      : (branch: PathNode) => {
          if (typeof parentLabel === 'string') return parentLabel;
          const item = find(branch.value);
          return item ? parentLabel(item) : branch.label;
        };

  return (
    <TestIdProvider value={testId}>
      <SelectContext
        value={{
          loading,
          valueMode,
          itemOf,
          search: collection.search,
          tree: collection.tree,
          trigger,
          formatCustom,
          virtual: windowed,
          status,
          paged: onLoadMore !== undefined,
        }}
      >
        <VirtualWindows value={windows}>
          <SelectRoot
            {...options}
            onHighlight={windowed ? reveal : onHighlight}
            items={items}
            search={nestedSearch}
            loadChildren={loadNodes}
            onLoadMore={onLoadMore}
            status={status}
            parentLabel={labelOfParent}
            multiple={multiple}
            value={paths}
            defaultValue={defaultPaths}
            custom={own.custom}
            defaultCustom={initial.custom}
            onValueChange={handleValueChange}
            onOpenChange={onOpenChange as KernelOpenChange | undefined}
            onHighlightChange={onHighlightChange as KernelHighlightChange | undefined}
            disabled={isDisabled}
            invalid={isInvalid}
            required={isRequired}
            readOnly={isReadOnly}
            ids={id === undefined ? undefined : { trigger: () => id }}
            positioning={{
              placement: 'bottom-start',
              offset: { mainAxis: 4 },
              gutter: 4,
              overflowPadding: 4,
              ...positioning,
            }}
          >
            <div
              {...rootProps}
              data-slot={dataSlot}
              data-testid={testId}
              className={className}
              data-invalid={isInvalid ? '' : undefined}
              data-readonly={isReadOnly ? '' : undefined}
            >
              <SelectHiddenSelect
                ref={control?.ref}
                id={control?.attrs.id as string | undefined}
                aria-labelledby={labelledBy}
                aria-describedby={trigger?.['aria-describedby']}
              />
              {children}
            </div>
          </SelectRoot>
        </VirtualWindows>
      </SelectContext>
    </TestIdProvider>
  );
};

Select.displayName = 'Select';
