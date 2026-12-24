// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The content keymap comes from the menu primitive's port of UI SDK `onKeyDown` (menu-api.ts).
// Each open level's order and typeahead come from its own listbox engine (L1-18, R334, R335);
// Select's own `highlight` stays the only writer.
// UI SDK `select-parts.ts` (c0159a7b) parts through our shared list parts: `separator`
// (`optionSeparatorPart`'s `role="none"`), `item-icon`/`value-icon` (`itemIcon.ts`), `select-all`
// (`listbox-select-all.ts`'s coverage, here over one list of the levels: its selectable leaves) and
// `empty`/`status` with `announceResults`. Ours: the query is the `query` option, since a consumer
// filters the items; the select-all option is a registered item, so the keys reach it. The value
// icon is learned once its option mounts: UI SDK keeps root `items` mounted while closed, ours
// doesn't, so a value given while closed shows its icon after the first open (a component with
// icons in its data, like the DS twin, renders them itself).

import { DEV, devWarn } from '#dev';

import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { VISUALLY_HIDDEN } from '../../behaviors/fields-and-forms/formControl';
import { createReturnFocus } from '../../behaviors/focus-and-keys/returnFocus';
import { focusInto } from '../../behaviors/focus-and-keys/tabbable';
import { createLoadMore, type ListStatus, type LoadMore } from '../../behaviors/lists/loadMore';
import { scrollToItem } from '../../behaviors/lists/scrollToItem';
import { animates } from '../../behaviors/motion/presence';
import { announce } from '../../behaviors/platform/announce';
import {
  escapeLayer,
  type Layer,
  type LayerDismissReason,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';
import { autoPosition, type PositionOptions } from '../../behaviors/popups-and-layers/position';
import { createLazyChildren, type LoadStatus } from '../../behaviors/trees/lazyChildren';
import {
  createItemIcons,
  type ItemIcons,
  itemIconPart,
  rememberIcon,
  valueIconPart,
} from '../../collections/itemIcon';
import { createListboxEngine, type Listbox, noFiltering } from '../../collections/listboxEngine';
import { isSelectAll, SELECT_ALL, selectAllKey } from '../../collections/listboxKeys';
import { announceResults, type ListAnnouncement } from '../../collections/listboxSearch';
import type { ListSelectAllState } from '../../collections/listboxSelectAll';
import type { ListData } from '../../collections/listData';
import { changeDetails } from '../../kernel/changeDetails';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { dispatch } from '../../kernel/dispatch';
import { isComposing } from '../../kernel/events';
import { slotId } from '../../kernel/ids';
import { viewOf } from '../../kernel/narrow';
import { createOrder } from '../../kernel/order';
import { clickForKey } from '../../kernel/source';
import type { ChangeDetails, ListHighlightDetails } from '../../kernel/types';
import { type PathMatch, type PathNode, pathSearch } from '../../text/pathSearch';
import { createTypeahead, isTypeaheadKey } from '../../text/typeahead';
import {
  type CloseOptions,
  contentUpdate,
  keepsFocus,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  openedBy,
  overlayOpen,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay/overlay';
import { initialFocus, restoresFocus, tabbables } from '../popover/popoverPrimitive';
import {
  type CheckState,
  createChecks,
  graft,
  indexTree,
  isParentKey,
  isSelected,
  isUnloaded,
  keepPath,
  type OpenLevel,
  openLevels,
  ownerOf,
  parentKey,
  pathIn,
  type TreeIndex,
} from './selectLevels';

/**
 * UI SDK's words: arrow keys and typeahead on a closed trigger pick with `list-navigation`, and a
 * trigger key that opens is `trigger-press`. Ours: `action` (Apply or Cancel) and `content-commit`
 * (a content level committed a custom value).
 * @stable
 */
export type SelectReason =
  | 'trigger-press'
  | 'item-press'
  | 'list-navigation'
  | 'escape-key'
  /** Android's back gesture. */
  | 'back'
  | 'outside-press'
  | 'focus-out'
  | 'action'
  | 'clear-press'
  | 'remove-press'
  | 'reset'
  | 'content-commit'
  | 'parent-close'
  | 'imperative';

// Every reason an open can close with, so `open()` resolves with one of them.
const SELECT_REASONS = {
  'trigger-press': 0,
  'item-press': 0,
  'list-navigation': 0,
  'escape-key': 0,
  back: 0,
  'outside-press': 0,
  'focus-out': 0,
  action: 0,
  'clear-press': 0,
  'remove-press': 0,
  reset: 0,
  'content-commit': 0,
  'parent-close': 0,
  imperative: 0,
} satisfies Record<SelectReason, 0>;

/**
 * `item-removed`: the highlighted option left the page (a search unmounted it), so the first
 * visible one took it. `trigger-press`: an open put the highlight on the selected, first or last
 * option. Ours: `close`, the popup closed, so the highlight went with it.
 * @stable
 */
export type SelectHighlightReason =
  | 'item-hover'
  | 'item-press'
  | 'list-navigation'
  | 'trigger-press'
  | 'item-removed'
  | 'close'
  | 'imperative';

/** @experimental */
export interface SelectOptions {
  /**
   * The items as data, in order: what the closed trigger's keys and typeahead walk, and the tree
   * the levels open on (values unique across it). Flat: no children.
   */
  items: () => PathNode[];
  /** Nested: a branch can be picked, not only opened. Default false, as in Zag. */
  allowParentSelection?: boolean;
  /**
   * Nested: every branch level starts with a parent option row (key `parentKey(branch)`) labelled
   * this, which picks the branch. While set, a branch row only opens (`allowParentSelection` is
   * ignored), as FilterCascade's.
   */
  parentLabel?: (branch: PathNode) => string;
  /**
   * Whether a keyboard open (Enter, Space, the arrows) with nothing selected highlights the first
   * item (the last for ↑). Default true. `false`: nothing is highlighted and no level opens until
   * an arrow moves, as Zag's cascade-select (DS FilterCascade); a selected path still is.
   */
  highlightOnOpen?: boolean;
  /** Any set of items can be selected; the list stays open on a pick. Default false. */
  multiple?: boolean;
  /** Selected paths, root first; a flat item's path is `[value]`. */
  value?: string[][];
  /** The selected paths at first, uncontrolled. */
  defaultValue?: string[][];
  /**
   * Called before the change; `details.cancel()` keeps the current value. `details.custom` is the
   * custom value that comes with it: what a content level committed, else undefined.
   */
  onValueChange?: (
    value: string[][],
    details: ChangeDetails<SelectReason> & { custom?: unknown },
  ) => void;
  /**
   * Single only: the opaque value a content level committed (R77), kept beside `value`, whose path
   * ends at that content node. Changes with the value, reported as `onValueChange`'s `details.custom`.
   * Controlled together with `value`: while `value` is controlled, this is the custom value on every
   * render (undefined included), so pass both or neither.
   */
  custom?: unknown;
  /** The custom value at first, uncontrolled. */
  defaultCustom?: unknown;
  /** Whether it is open; pass it with `onOpenChange` to control it. */
  open?: boolean;
  /** Whether it starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Focus on a close that gives it back; default: the trigger, else what had focus before. */
  finalFocus?: () => HTMLElement | null;
  /** Called once the content has finished animating in (`true`), or out and unmounted (`false`). */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Called before it opens or closes; `details.cancel()` keeps it as it is. */
  onOpenChange?: (open: boolean, details: ChangeDetails<SelectReason>) => void;
  /** The highlighted item; pass it with `onHighlightChange` to control it. */
  highlightedValue?: string | null;
  /** The item highlighted first, uncontrolled. */
  defaultHighlightedValue?: string | null;
  /** Called before the highlight moves; `details.cancel()` keeps it. */
  onHighlightChange?: (value: string | null, details: ChangeDetails<SelectHighlightReason>) => void;
  /**
   * A highlight landed (R83): after every one but a pointer's or a canceled one, and after a
   * controlled `highlightedValue` changes. `index` is the key's place in its list's `rows()`, so a
   * virtualizer can scroll an unmounted row into the window.
   */
  onHighlight?: (value: string | null, details: ListHighlightDetails) => void;
  /** Default `!multiple`, as in Zag. */
  closeOnSelect?: boolean;
  /** Single only: selecting the selected item again clears the value. Default false. */
  deselectable?: boolean;
  /** Disables the trigger: nothing opens it or changes the value. */
  disabled?: boolean;
  /** Whether the open list's arrows wrap past either end. Default false, as in Zag. */
  loop?: boolean;
  /** Where the content sits; `autoPosition`'s defaults when not given. */
  positioning?: PositionOptions;
  /** An item was picked, before the value changes; `details.cancel()` drops the pick. */
  onSelect?: (value: string, details: ChangeDetails<SelectReason>) => void;
  /** The hidden select's `name`: what a form submits the value as. */
  name?: string;
  /** The id of the form the hidden select belongs to, when it sits outside it. */
  form?: string;
  /** `required` on the hidden select. */
  required?: boolean;
  /** The hidden select's `autocomplete`. */
  autoComplete?: string;
  /** `aria-invalid` on the trigger, `data-invalid` on the parts. */
  invalid?: boolean;
  /** Focusable, but nothing opens it or changes the value (Zag `isInteractive`). */
  readOnly?: boolean;
  /**
   * The children of a `lazy` node, loaded when it is first highlighted or on a selected path:
   * `path` is root first and ends at `value`. Loaded once and cached; a failed one reloads only on
   * a retry. Unmounting aborts `signal` and ignores the result.
   */
  loadChildren?: (
    value: string,
    path: string[],
    details: { signal: AbortSignal },
  ) => PathNode[] | Promise<PathNode[]>;
  /** What a load announces, politely. Default `'Loading'` and `` `Couldn’t load ${label}.` ``. */
  loadAnnouncement?: (status: 'loading' | 'error', label: string) => string;
  /**
   * A nested search under way (R86): the kernel runs `pathSearch(tree(), query, { branches: true,
   * match })`, whose matches (`results()`) are the open list's data order. Undefined, or an empty
   * query, while none runs.
   */
  search?: () => { query: string; match?: (label: string, node: PathNode) => boolean } | undefined;
  /**
   * Loads the next page of the top list (or the search list): called once per page when the
   * highlight reaches its last enabled row, End or ArrowDown presses against that row, or a
   * `[data-load-more]` scroller in the content nears its end. Again at the same count and last row
   * only after an `error`.
   */
  onLoadMore?: () => void;
  /** The paged list's status: `loading` sets `aria-busy` on the list. Default `idle`. */
  status?: ListStatus;
  /**
   * The text a search field filters the items by (the filtering is yours): once typing pauses, the
   * open list announces how many options match, unless a Status part is rendered, and an Empty
   * part reads it. Default `''`.
   */
  query?: string;
  /**
   * What the result count announces (UI SDK's): `change.count` options for `change.query`. Return
   * `null` to say nothing, as the DS twin does. Default `describeList`'s "3 results".
   */
  announcement?: (change: ListAnnouncement) => string | null | undefined;
}

/** @experimental */
export interface SelectState extends OverlayState {
  value: string[][];
  /** The open path: one entry per open level, the last one the active descendant. */
  highlighted: string[];
  multiple: boolean;
  disabled: boolean;
  /** Inside a disabled `<fieldset>` (tracked from the hidden select, as Zag). */
  fieldsetDisabled: boolean;
  name: string | undefined;
  form: string | undefined;
  required: boolean;
  autoComplete: string | undefined;
  invalid: boolean;
  readOnly: boolean;
  /**
   * The open popup's uncommitted value while an apply part is mounted (apply mode): picks edit it,
   * Apply commits it, a dismissal drops it. `null` otherwise.
   */
  draft: string[][] | null;
  /** @internal Keys of the groups whose label is mounted. */
  labelled: string[];
  /**
   * @internal A List part is mounted: it is the listbox (or tree), the content only the popup.
   * `null` until the content binds: its first render names no list, so a List inside it is never a
   * listbox in a listbox; the content's bind (after its children's) settles it in that commit.
   */
  listed: boolean | null;
  /** @internal A Level part is mounted: the list is a tree of levels, not a listbox. */
  cascade: boolean;
  /** Lazy nodes whose load is running or failed. */
  loads: Record<string, 'loading' | 'error'>;
  /** Bumps on every load that resolves. */
  loaded: number;
  /** The committed content level's value (R77); undefined for any other value. */
  custom: unknown;
  /** @internal The draft's custom value in apply mode. */
  draftCustom: unknown;
  /** @internal The content node whose level Escape closed while its row stays highlighted. */
  levelClosed: string | null;
  /** @internal The resolved loads' children by value, grafted onto `items()`. */
  loadedChildren: Record<string, PathNode[]>;
  /**
   * @internal The last `results()`: a new `search` query lands here once the options commit, so
   * the parts that read `results()` render again.
   */
  searched: PathMatch[] | undefined;
  /**
   * @internal Bumps once per tick when the highlighted key's item mounts or unmounts, so the
   * content's idref, set only while that item is in the page (R84), renders again.
   */
  mounts: number;
  /** @internal The `status` option, so the parts render again when it changes. */
  listStatus: ListStatus | undefined;
  /** @internal Bumps when an option's icon registers, so the value icon renders again. */
  icons: number;
  /** The `query` option. */
  query: string;
}

/** @experimental */
export interface SelectApi {
  /**
   * Resolves once the content's enter or exit animation has finished; at once when nothing animates.
   * @experimental
   */
  settled(): Promise<void>;
  /** Opens or closes it through `onOpenChange`; false when canceled. */
  setOpen(open: boolean, reason?: SelectReason, event?: Event, close?: CloseOptions): boolean;
  /**
   * Opens it with `imperative` and resolves at the next close with its reason, source and
   * `returnValue`; `payload` is `payload()` until then.
   * @experimental
   */
  open(options?: OpenOptions): Promise<OpenResult<SelectReason>>;
  /** The payload of the `open()` that opened it, until the close. @experimental */
  payload(): unknown;
  /** Sets the value through `onValueChange`; false when canceled. */
  setValue(value: string[][], reason?: SelectReason, event?: Event): boolean;
  /** Picks item `value` as a click does: toggles it, and closes when `closeOnSelect`. */
  select(value: string, event?: Event): void;
  clear(event?: Event): void;
  /** Commits the draft (reason `'action'`) and closes; a refused value keeps it open. */
  apply(event?: Event): void;
  /** Drops the draft and closes (reason `'action'`). */
  cancel(event?: Event): void;
  highlight(value: string | null, reason?: SelectHighlightReason): void;
  /** The open select's layer: the logical parent of a popup opened from inside it. */
  layer(): Layer | null;
}

// The options an agent picks from: the leaves, since a branch opens a level and a content node
// commits through its level. A lazy branch's leaves come once it loads.
// ponytail: `allowParentSelection` branches stay out; list them when an agent needs to pick one.
const leavesOf = (nodes: PathNode[]): PathNode[] =>
  nodes.flatMap(node =>
    node.children
      ? leavesOf(node.children)
      : node.lazy || node.content || node.alias !== undefined || node.clears
        ? []
        : [node],
  );

/** Which option a keyboard or click open highlights once the options are in the page. */
type OpenOn = 'first' | 'last' | 'selected' | null;

/** What the parts reach besides `SelectApi`; not published from the root. */
export interface SelectInternals extends SelectApi {
  /**
   * The listbox engine behind a level's order and typeahead (R335): `null` the top level (or the
   * flat items and search results), a branch key its level. Created on first use. @internal
   */
  levelListbox(level: string | null): Listbox;
  /** The item at the end of each path in `value`, from `items()` (a bare value when not there). */
  leaves(value: string[][]): PathNode[];
  isDisabled(value: string): boolean;
  pressTrigger(event?: Event): void;
  pressClear(event: Event): void;
  /** An apply part is mounted: apply mode is on until every one unregisters. */
  registerApply(): () => void;
  bindClearTrigger(el: HTMLElement): () => void;
  bindHiddenSelect(el: HTMLSelectElement): () => void;
  triggerKeydown(event: KeyboardEvent): void;
  keydown(event: KeyboardEvent, content: HTMLElement): void;
  /** `tabStop` reads the trigger's `tabStop` prop. */
  bindTrigger(el: HTMLElement, tabStop?: () => boolean): () => void;
  bindPositioner(el: HTMLElement): () => void;
  bindContent(el: HTMLElement, parent: () => Layer | null): () => void;
  /** The List part: the listbox (or tree) inside the content, which then is only the popup. */
  bindList(el: HTMLElement): () => void;
  /**
   * A press on an item outside the List (a level in a panel of its own) keeps the focus in the
   * List, which the press would otherwise move to the page.
   */
  keepListFocus(event: Event, item: HTMLElement): void;
  /**
   * The content's update: once closed, a content that leaves the page at once (no exit animation)
   * with the focus in it gives the trigger the focus the close owes now, not a frame later from
   * the page (Zag's order).
   */
  leaving(content: HTMLElement): void;
  /**
   * A Level part is mounted: the open list is a cascade (a tree) until every one unregisters. A
   * level outside the List part is in its tree through the List's `aria-owns`.
   */
  registerLevel(el: HTMLElement, parent: string | null): () => void;
  /** The open levels: the top one, then one per highlighted branch, with its load's status. */
  levels(highlighted: string[], closed?: string | null): { levels: OpenLevel[] };
  /** `items()` with the loaded levels in place. */
  tree(): PathNode[];
  /** A lazy node's load: running, failed or done; undefined when not asked. */
  status(value: string): LoadStatus | undefined;
  /** Loads a failed lazy node again. */
  retry(value: string): void;
  isBranch(value: string): boolean;
  /** A content node: no children, it opens a content level (R76). */
  isContent(value: string): boolean;
  /**
   * The content of content node `key`'s level commits `custom` (R78): the value becomes the path to
   * `key` with `custom` beside it (reason `'content-commit'`), and the select closes with the focus
   * on the trigger. In apply mode it writes the draft and stays open.
   */
  commitContent(key: string, custom: unknown, event?: Event): void;
  bindContentLevel(el: HTMLElement, key: string): () => void;
  /** A level's `aria-level`: 1 for the top one. */
  depth(parent: string | null): number;
  /** An item's checkbox: a multiple select's branch is mixed while only some of its leaves are. */
  checked(value: string[][], multiple: boolean, key: string): CheckState;
  registerItem(key: string, el: HTMLElement, props: () => ItemProps): () => void;
  /** Whether item `key` is in the page. */
  isMounted(key: string): boolean;
  /** The nested search's matches in tree order, cached per tree and query; undefined with none. */
  results(): PathMatch[] | undefined;
  /**
   * A nested search runs: its matches are leaves wherever they render, a Level (`treeitem`s, as
   * FilterCascade's search list) or not, and only the top level is open. @internal
   */
  inSearch(): boolean;
  /**
   * A list's rows in visible order, disabled ones included: `undefined` the list outside the levels
   * (the flat items, or the search results while a search runs), `null` the top level, a key that
   * branch's level (its parent row first with `parentLabel`).
   */
  rows(level: string | null | undefined): readonly PathNode[];
  /** The top list's paging gate: the highlight, the keys and the content's scroll feed it. */
  loadMore: LoadMore;
  /**
   * The select-all option `key`'s state over `value`: checked, mixed or not, and disabled while
   * its list has no option it can select.
   */
  selectAllState(value: string[][], key: string): ListSelectAllState;
  /** How many enabled options the top list (or the search list) has. */
  resultCount(): number;
  /**
   * The highlighted option's element id while it's in the page: the content's
   * `aria-activedescendant`, for a field in the content that keeps the focus (a search).
   */
  activeId(state: SelectState): string | undefined;
  /**
   * The listbox's element id (the List part's while one is mounted, else the content's), for a
   * field in the content that names the list (`aria-controls`) or hands it the focus.
   */
  contentId(): string;
  /** An Empty or Status part is in the page: a Status says the count instead of the announcer. */
  bindCount(slot: 'empty' | 'status'): () => void;
  /** The item icons and the selected keys, for the shared icon parts. @internal */
  internal: { icons: ItemIcons; selection: { keys: () => string[] } };
}

type ItemProps = {
  value: string;
  disabled?: boolean;
  /** What typeahead matches; the item's label in `items`, else its text. */
  valueText?: string;
  /** @internal The enclosing Level's parent (`null` at the top); absent outside levels. */
  level?: string | null;
  /**
   * The item's place in its list's `rows()` (a window's row): sets `aria-posinset` and
   * `aria-setsize`, and while any mounted item has one the open list walks its data, not the page.
   */
  index?: number;
};
type ContentProps = { parentLayer?: () => Layer | null };
type TriggerProps = {
  /**
   * `false` for a host that isn't focusable on purpose (a `div` without a tabindex, like DS
   * `EditableSelectCell`'s): Tab skips it and the development focus check stays quiet, and a
   * close gives focus back to it only if it can take it (else the body, not a neighbour). The
   * trigger writes no tabindex either way. Default: a Tab stop.
   */
  tabStop?: boolean;
};
type ValueTextProps = {
  /** Shown while nothing is selected. */
  placeholder?: string;
  /** The selected items' labels as one text. Default: joined with commas, as DS Select. */
  formatValue?: (labels: string[]) => string;
};

const present = (flag: unknown) => (flag ? '' : undefined);
// A select-all option's key: the top list's (flat, search or the top level) or a branch's level.
const allKey = (level: string | null | undefined) => selectAllKey(level ?? undefined);
const isOff = (state: SelectState) => state.disabled || state.fieldsetDisabled;
// Zag `isInteractive`: a read-only select is enabled and focusable but never opens or changes.
const isInert = (state: SelectState) => isOff(state) || state.readOnly;
// What the options show: the draft in apply mode, else the value.
const shown = (state: SelectState) => state.draft ?? state.value;

// Keys an editable field in the content keeps for typing and its caret; ArrowUp/Down still move.
const FIELD_KEYS = new Set([' ', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);
const LIST_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Enter',
  ' ',
]);
const isField = (el: EventTarget | null) =>
  el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;
// A native activator inside the content, which Enter and Space click.
const isPressable = (target: EventTarget | null, content: HTMLElement) => {
  if (!(target instanceof Element)) return false;
  const pressable = target.closest('button, a[href], [role=button]');
  return pressable !== null && pressable !== content && content.contains(pressable);
};

const isScroller = (el: HTMLElement) =>
  el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY);

// The list's attributes, on the content or on the List part inside it: a listbox, or a tree of
// levels (a combobox's popup may be either), which holds the focus and names the highlight.
const listAttrs = (
  state: SelectState,
  view: { id: (slot: string) => string; api: SelectInternals },
) => ({
  role: state.cascade ? 'tree' : 'listbox',
  tabIndex: 0,
  'aria-labelledby': view.id('trigger'),
  // Only while that item is in the page (R84, UI SDK); a `mounts` bump renders this again.
  'aria-activedescendant': view.api.activeId(state),
  'aria-multiselectable': state.multiple ? 'true' : undefined,
  // The list holds the paged list, flat or a search's; with levels the top one too.
  'aria-busy': state.listStatus === 'loading' ? 'true' : undefined,
});

// In a level, every item on the open path is highlighted, as Zag's (FilterCascade marks the opener
// at every depth); elsewhere, and in a search list a Level holds, only the last.
const onPath = (state: SelectState, value: string, level: string | null | undefined) =>
  level === undefined || state.searched !== undefined
    ? state.highlighted.at(-1) === value
    : state.highlighted.includes(value);

// What an option's attributes read besides its own props and ids.
const itemReads = (
  state: SelectState,
  { props, api }: { props: ItemProps; api: SelectInternals },
) => {
  // A search result opens nothing, in a Level too.
  const inLevel = props.level !== undefined && !api.inSearch();
  return {
    check: api.checked(shown(state), state.multiple, props.value),
    // By its node in `items()`.
    disabled: api.isDisabled(props.value),
    highlighted: onPath(state, props.value, props.level),
    branch: inLevel && api.isBranch(props.value),
    // A content row opens a dialog level (R76, R80), closed by Escape while still highlighted.
    content: inLevel && api.isContent(props.value),
    closed: state.levelClosed === props.value,
    load: api.status(props.value),
    size: props.index === undefined ? undefined : api.rows(props.level).length,
  };
};

type ItemPartProps = { item: string; disabled?: boolean; level?: string | null };
// An option's own parts (text, indicator) carry its state, as Zag's; `off` is its disabled.
const itemPartAttrs = (
  state: SelectState,
  props: ItemPartProps,
  off: boolean,
  check: CheckState,
) => ({
  'data-state': check,
  'data-highlighted': present(onPath(state, props.item, props.level)),
  'data-disabled': present(props.disabled || off),
});
const itemPartProps = slotProps<ItemPartProps>({
  item: true,
  disabled: true,
  level: true,
});

/**
 * Select: a select-only combobox, as Ark's (Zag's) `select`. The trigger opens a listbox; DOM focus
 * moves into it (or onto a field in it) and `aria-activedescendant` names the highlighted option.
 * The value is a list of paths, flat items being the zero-depth case.
 * @experimental
 */
export const select = definePrimitive({
  name: 'select',
  state: (options: SelectOptions): SelectState => {
    const open = options.open ?? options.defaultOpen ?? false;
    return {
      open,
      mounted: open,
      value: options.value ?? options.defaultValue ?? [],
      highlighted: pathIn(
        indexTree(options.items()),
        options.highlightedValue ?? options.defaultHighlightedValue ?? null,
      ),
      multiple: options.multiple ?? false,
      disabled: options.disabled ?? false,
      fieldsetDisabled: false,
      name: options.name,
      form: options.form,
      required: options.required ?? false,
      autoComplete: options.autoComplete,
      invalid: options.invalid ?? false,
      readOnly: options.readOnly ?? false,
      draft: null,
      labelled: [],
      listed: null,
      cascade: false,
      loads: {},
      loaded: 0,
      loadedChildren: {},
      searched: undefined,
      mounts: 0,
      listStatus: options.status,
      icons: 0,
      query: options.query ?? '',
      custom: options.custom ?? options.defaultCustom,
      draftCustom: undefined,
      levelClosed: null,
    };
  },
  sync: (options: SelectOptions, stored: SelectState) => ({
    multiple: options.multiple ?? false,
    disabled: options.disabled ?? false,
    name: options.name,
    form: options.form,
    required: options.required ?? false,
    autoComplete: options.autoComplete,
    invalid: options.invalid ?? false,
    readOnly: options.readOnly ?? false,
    listStatus: options.status,
    query: options.query ?? '',
    ...(options.highlightedValue === undefined
      ? {}
      : {
          highlighted: keepPath(stored.highlighted, options.highlightedValue, () =>
            graft(options.items(), key => stored.loadedChildren[key], Boolean(options.parentLabel)),
          ),
        }),
    // Not a controlled key: it is undefined for every non-content value (R77), which the kernel
    // would read as uncontrolled and keep a stale range. A controlled value owns it instead.
    ...(options.value === undefined ? {} : { custom: options.custom }),
  }),
  controlled: ['open', 'value'],
  options: {
    onOpenChangeComplete: 'callback',
    finalFocus: 'action',
    items: 'action',
    allowParentSelection: 'boolean',
    highlightOnOpen: 'boolean',
    parentLabel: 'action',
    multiple: 'boolean',
    highlightedValue: 'string',
    defaultHighlightedValue: 'string',
    onHighlightChange: 'callback',
    onHighlight: 'callback',
    closeOnSelect: 'boolean',
    deselectable: 'boolean',
    disabled: 'boolean',
    loop: 'boolean',
    positioning: 'value',
    onSelect: 'callback',
    loadChildren: 'action',
    loadAnnouncement: 'action',
    search: 'action',
    onLoadMore: 'callback',
    status: 'string',
    query: 'string',
    announcement: 'action',
    open: 'boolean',
    value: 'value',
  },
  api: (ctx): SelectInternals => {
    const presence = trackPresence(ctx);
    const change = createChange(ctx);
    const { store, options } = ctx;
    let trigger: HTMLElement | null = null;
    let triggerTabStop: (() => boolean) | undefined;
    let clearTrigger: HTMLElement | null = null;
    // What a form reset goes back to: the first render's value (controlled or default), as Zag.
    const initial = store.get().value;
    const initialCustom = store.get().custom;
    let content: HTMLElement | null = null;
    // The List part: the listbox, and the focus while the list has it; the content without one.
    let list: HTMLElement | null = null;
    const levelEls = new Map<HTMLElement, string | null>();
    // The levels outside the List (another panel's) join its tree through `aria-owns`, top first.
    const syncOwns = () => {
      if (!list) return;
      const own = list;
      const ids = [...levelEls]
        .filter(([el]) => !own.contains(el))
        .sort(([, a], [, b]) => pathOf(a).length - pathOf(b).length)
        .map(([el]) => el.id);
      if (ids.length) own.setAttribute('aria-owns', ids.join(' '));
      else own.removeAttribute('aria-owns');
    };
    let layer: Layer | null = null;
    const items = new Map<string, { el: HTMLElement; props: () => ItemProps }>();
    // The same options in document order, sorted once and kept until one joins, leaves or moves.
    const itemOrder = createOrder<{ key: string; el: HTMLElement }>();
    // The closed trigger's typeahead; an open list's is its level engine's.
    const typeahead = createTypeahead(350);
    // Whether the close under way gives focus back to the trigger.
    let restore = true;
    // That give-back while its frame is pending: `leaving` runs it early.
    let owed: (() => void) | null = null;
    const opener = openedBy(ctx);
    const returns = createReturnFocus({
      trigger: () => trigger,
      content: () => content,
      finalFocus: () => options().finalFocus?.(),
    });
    let pending: OpenOn = null;
    // Mounted apply parts; apply mode is on while there is one.
    let applies = 0;
    // The value the draft started from: while the draft still equals it, a value change re-seeds it.
    let seed: string[][] = [];
    const startDraft = (value: string[][]) => {
      seed = value;
      store.set({ draft: value, draftCustom: store.get().custom });
    };
    // Mounted content levels by their content node, and the one a pointer is pressed in.
    const contentLevels = new Map<string, HTMLElement>();
    let pressedIn: string | null = null;
    // A keyboard open whose level is not in the page yet: its bind moves the focus in.
    let focusPending: string | null = null;
    const levelHolding = (target: EventTarget | null) => {
      for (const [key, el] of contentLevels) {
        if (target instanceof Node && el.contains(target)) return key;
      }
      return;
    };
    // R79: a level holding the focus or a pointer press stays open on hover-out.
    const holds = () =>
      pressedIn !== null ||
      levelHolding(trigger?.ownerDocument.activeElement ?? null) !== undefined;

    // The merged tree (`items()` with the loaded levels) and every node in it by value, rebuilt
    // when `items()` returns another array or a load resolves.
    let warnedMultiple = false;
    const hasContent = (list: PathNode[]): boolean =>
      list.some(item => item.content || (item.children && hasContent(item.children)));
    let merged:
      | {
          list: PathNode[];
          children: SelectState['loadedChildren'];
          keepEmpty: boolean;
          tree: PathNode[];
          map: TreeIndex;
        }
      | undefined;
    const merge = () => {
      const list = options().items();
      const { loadedChildren: children } = store.get();
      // A parent row keeps a branch loaded empty a branch: its level holds only that row (L7).
      const keepEmpty = Boolean(options().parentLabel);
      if (merged?.list !== list || merged.children !== children || merged.keepEmpty !== keepEmpty) {
        const tree = graft(list, key => children[key], keepEmpty);
        // ponytail: checked when the tree changes, not when `multiple` flips on an unchanged one.
        if (DEV && options().multiple && !warnedMultiple && hasContent(tree)) {
          warnedMultiple = true;
          devWarn(
            'WDS-B005',
            '[behaviors] select: a content node needs a single select; with `multiple` it renders disabled (R77).',
          );
        }
        merged = {
          list,
          children,
          keepEmpty,
          tree,
          map: tree === merged?.tree ? merged.map : indexTree(tree),
        };
      }
      return merged;
    };
    const nodes = () => merge().map;
    const node = (value: string) => nodes().get(value)?.node;
    // A select-all option sits in its list: the path to its branch, then its key.
    const pathOf = (value: string | null): string[] =>
      value !== null && isSelectAll(value)
        ? [
            ...pathIn(nodes(), value === SELECT_ALL ? null : value.slice(SELECT_ALL.length + 1)),
            value,
          ]
        : pathIn(nodes(), value);
    // An unloaded lazy node is a branch: it opens a level that loads.
    const isBranch = (value: string) => {
      const found = node(value);
      return Boolean(found?.children) || isUnloaded(found);
    };
    // An alias or a sentinel row: a row that's no item of its own.
    const isSpecial = (value: string) => {
      const found = node(value);
      return found?.alias !== undefined || Boolean(found?.clears);
    };
    const labelFor = (value: string) => node(value)?.label ?? value;
    const isContent = (value: string) => {
      const found = node(value);
      return Boolean(found?.content && !found.children);
    };
    const lazy = createLazyChildren<PathNode>({
      load: (value, details) => options().loadChildren?.(value, pathOf(value), details) ?? [],
      onChange: (value, status) => {
        const { loads, loadedChildren, loaded } = store.get();
        const { [value]: _done, ...rest } = loads;
        if (status === 'ready') {
          store.set({
            loads: rest,
            loaded: loaded + 1,
            loadedChildren: { ...loadedChildren, [value]: lazy.children(value) ?? [] },
          });
          return;
        }
        store.set({ loads: { ...rest, [value]: status } });
        // A load the closed select runs on its own (the value's path) is nobody's to hear.
        if (!store.get().open) return;
        const text = options().loadAnnouncement?.(status, labelFor(value));
        announce(text ?? (status === 'loading' ? 'Loading' : `Couldn’t load ${labelFor(value)}.`));
      },
    });
    // A parent row is disabled with its branch; a content node in a multiple select (R77).
    const nodeDisabled = (value: string, map = nodes()) => {
      const own = map.get(ownerOf(value))?.node;
      return Boolean(own?.disabled || (own?.content && options().multiple));
    };
    const isDisabled = (value: string, map = nodes()) =>
      Boolean(items.get(value)?.props().disabled) || nodeDisabled(value, map);
    // A branch row picks its branch, unless a parent row does that (R48).
    const picksBranch = () => Boolean(options().allowParentSelection && !options().parentLabel);
    // Mounted Level parts: while there is one, the open list is a cascade.
    let levelCount = 0;
    const checked = createChecks();
    // Enabled options in the page, in document order, as the menu orders them.
    const enabled = () => {
      const map = nodes();
      return itemOrder
        .list()
        .filter(({ key, el }) => el.isConnected && !isDisabled(key, map))
        .map(({ key }) => key);
    };
    const current = () => store.get().highlighted.at(-1) ?? null;

    // R86: the nested search, run once per tree and query.
    let found: { tree: PathNode[]; query: string; list: PathMatch[]; rows: PathNode[] } | undefined;
    const search = () => {
      const own = options().search?.();
      if (!own?.query) return;
      const { tree, map } = merge();
      if (found?.tree !== tree || found.query !== own.query) {
        const list = pathSearch(tree, own.query, { branches: true, match: own.match });
        const rows = list.map(
          match => map.get(match.value)?.node ?? { value: match.value, label: match.value },
        );
        found = { tree, query: own.query, list, rows };
      }
      return found;
    };
    const searching = () => search() !== undefined;
    // A branch's level with its parent row first, kept per children array.
    const withParent = new WeakMap<PathNode[], PathNode[]>();
    const rows = (level: string | null | undefined): readonly PathNode[] => {
      if (level === undefined) return search()?.rows ?? merge().tree;
      if (level === null) return merge().tree;
      const branch = node(level);
      const children = branch?.children ?? [];
      const label = options().parentLabel;
      if (!label || !branch) return children;
      let list = withParent.get(children);
      if (!list) {
        list = [{ value: parentKey(level), label: label(branch) }, ...children];
        withParent.set(children, list);
      }
      return list;
    };
    // R82: data order while any mounted item carries an index; the page's order otherwise.
    const dataMode = () => [...items.values()].some(item => item.props().index !== undefined);
    // The list a key sits in: a mounted item's own Level, else where its path puts it.
    const levelOf = (key: string | null): string | null | undefined => {
      const item = key === null ? undefined : items.get(key);
      if (item) return item.props().level;
      if (!levelCount || search()) return undefined;
      return key === null ? null : (pathOf(key).at(-2) ?? null);
    };
    // A level's rows as the engine's data, disabled as the tree says; a mounted row adds its own
    // prop through its registration. Kept per rows array, tree and `multiple`.
    const levelData = new WeakMap<
      readonly PathNode[],
      { map: TreeIndex; multiple: boolean; data: ListData }
    >();
    const dataOf = (level: string | null): ListData => {
      // Ours: the top engine also holds the flat items and the search results, as `order` did.
      const list = rows(level === null ? levelOf(null) : level);
      const map = nodes();
      const multiple = Boolean(options().multiple);
      const kept = levelData.get(list);
      if (kept?.map === map && kept.multiple === multiple) return kept.data;
      const data = list.map(row => ({
        value: row.value,
        label: row.label,
        disabled: nodeDisabled(row.value, map),
      }));
      levelData.set(list, { map, multiple, data });
      return data;
    };
    // R335: one engine per level, created on first use and kept while the select is open, so a
    // window that swaps out every row mid-search keeps its typeahead; dropped once closed with no
    // items left. R334: it orders and finds; it never writes, focuses or scrolls.
    const engines = new Map<string | null, { listbox: Listbox; mounted: number }>();
    const engineOf = (level: string | null) => {
      let own = engines.get(level);
      if (!own) {
        const depth = () => (level === null ? 0 : pathOf(level).length);
        const listbox = createListboxEngine(
          {
            store: {
              get: () => ({ highlighted: store.get().highlighted[depth()] ?? null }),
              set: () => {
                // R334: `highlight` writes the select's own state.
              },
            },
            focus: 'virtual',
            // R82: data order while any mounted item carries an index; the page's order otherwise.
            items: () => (dataMode() ? dataOf(level) : undefined),
            toKey: String,
            filter: () => false,
            query: () => '',
            loop: () => options().loop ?? false,
            skipDisabled: true,
            active: () => false,
            keepInView: () => false,
            // R349: Zag's measured typeahead window.
            typeaheadTimeout: 350,
          },
          noFiltering,
        );
        own = { listbox, mounted: 0 };
        engines.set(level, own);
      }
      return own;
    };
    const levelListbox = (level: string | null) => engineOf(level).listbox;
    // The enabled keys of a list, in data order or in the page's.
    const order = (level: string | null | undefined): string[] =>
      levelListbox(level ?? null)
        .entries()
        .filter(entry => !entry.disabled)
        .map(entry => entry.key);

    // R101: one gate for the top list, or the search list while a search runs (R103).
    const topOrder = () => order(levelOf(null));
    const loadMore = createLoadMore({
      count: () => topOrder().length,
      status: () => options().status,
      onLoadMore: () => options().onLoadMore,
      last: () => topOrder().at(-1),
    });
    // Without `onLoadMore` nothing walks the list: a highlight costs what it did.
    const isLastTop = (key: string | null) =>
      key !== null && options().onLoadMore !== undefined && key === topOrder().at(-1);

    // The key's place in its list's rows; -1 when not there (R83).
    const indexOf = (key: string | null) =>
      key === null ? -1 : rows(levelOf(key)).findIndex(row => row.value === key);
    // Reports the highlight first, so a virtualizer can mount an unmounted row, then scrolls a
    // mounted one into view.
    const scrollToHighlight = () => {
      const key = current();
      options().onHighlight?.(key, { index: indexOf(key) });
      const el = items.get(key ?? '')?.el;
      if (el?.isConnected && content) scrollToItem(el, content);
    };
    // A controlled highlight a pointer asked for: its store change reports nothing (R83).
    let pointed: string | null | undefined;

    // `hover`: a pointer moving over a row, which a disabled row or a held level refuses, never
    // scrolls and a controlled highlight answers silently. A press or an open that reports
    // `pointer` is not a hover.
    const highlight = (
      value: string | null,
      reason: SelectHighlightReason = 'imperative',
      hover = reason === 'item-hover',
    ) => {
      if (current() === value) {
        // Hovering a content row whose level Escape closed opens it again, as hovering a branch.
        if (hover && value !== null && store.get().levelClosed === value) {
          store.set({ levelClosed: null });
        }
        return;
      }
      if (hover && ((value !== null && isDisabled(value)) || holds())) return;
      const details = changeDetails(reason);
      options().onHighlightChange?.(value, details);
      if (details.canceled) return;
      if (options().highlightedValue !== undefined) {
        pointed = hover ? value : undefined;
        return;
      }
      store.set({ highlighted: pathOf(value), levelClosed: null });
      // Zag scrolls on every highlight change but a pointer's.
      if (!hover && store.get().open) scrollToHighlight();
    };

    const setOpen = (
      open: boolean,
      reason: SelectReason = 'imperative',
      event?: Event,
      close?: CloseOptions,
    ) => {
      // For the state it has or is changing to, like a view writing `open` back, nothing else moves.
      if (open === change.to('open')) return change('open', open, { reason, event, ...close });
      pending = null;
      // A trigger click that closes leaves the focus where the press put it (Zag's open
      // `TRIGGER.CLICK` has no `focusTriggerEl`): the trigger, or a chip in it.
      restore =
        open || (restoresFocus(reason, event) && !keepsFocus(content, reason, event, opener()));
      const done = change('open', open, { reason, event, ...close });
      if (!done) restore = true;
      return done;
    };

    // Equal paths are no change, as Zag's `isEqual`: a pick that lands on the value calls nothing.
    const samePaths = (a: string[][], b: string[][]) =>
      a.length === b.length &&
      a.every(
        (path, i) => path.length === b[i]?.length && path.every((key, j) => key === b[i]?.[j]),
      );
    // Every value change carries its custom value (R77): undefined but for a content commit.
    const setValue = (
      value: string[][],
      reason: SelectReason = 'imperative',
      event?: Event,
      custom?: unknown,
    ) => {
      const state = store.get();
      if (samePaths(state.value, value) && Object.is(state.custom, custom)) return true;
      // A variable, not a literal: `change` hands every field to `onValueChange` as its details.
      const details = { reason, event, custom };
      if (!change('value', value, details)) return false;
      change('custom', custom, details);
      return true;
    };

    // The options a select-all option covers: the enabled leaves of its list (UI SDK
    // `listbox.selectable(group)`), not branches, content nodes or parent rows.
    const coverage = (key: string) =>
      rows(key === SELECT_ALL ? levelOf(null) : key.slice(SELECT_ALL.length + 1))
        .map(row => row.value)
        .filter(
          value =>
            !isParentKey(value) &&
            !isBranch(value) &&
            !isContent(value) &&
            !isDisabled(value) &&
            !isSpecial(value),
        );
    const selectAllState = (value: string[][], key: string): ListSelectAllState => {
      const keys = coverage(key);
      const selected = keys.filter(item => isSelected(value, item)).length;
      const all = keys.length > 0 && selected === keys.length;
      return { checked: all ? true : selected > 0 ? 'mixed' : false, disabled: !keys.length };
    };
    // UI SDK `toggledAll`: adds the covered options, or removes them once they all are selected.
    const toggleAll = (key: string, event?: Event) => {
      const now = shown(store.get());
      const keys = coverage(key);
      if (!keys.length) return;
      const all = keys.every(item => isSelected(now, item));
      const covered = new Set(keys);
      const next = all
        ? now.filter(path => !covered.has(path.at(-1) ?? ''))
        : [...now, ...keys.filter(item => !isSelected(now, item)).map(item => pathOf(item))];
      if (store.get().draft !== null) store.set({ draft: next, draftCustom: undefined });
      else setValue(next, 'item-press', event);
    };

    const select = (value: string, event?: Event) => {
      if (isDisabled(value) || (!items.has(value) && !node(ownerOf(value)))) return;
      if (isSelectAll(value)) return toggleAll(value, event);
      const own = node(value);
      // An alias row picks the item it stands for (DS FilterDropdown's "Selected").
      if (own?.alias !== undefined) return select(own.alias, event);
      // A sentinel row clears the value (DS FilterDropdown's "All").
      if (own?.clears) {
        if (store.get().draft !== null) store.set({ draft: [], draftCustom: undefined });
        else if (!setValue([], 'item-press', event)) return;
        if (closesOnSelect()) setOpen(false, 'item-press', event);
        return;
      }
      // The press that picked names the highlight it moves (R221); it behaves as before, no hover.
      const pressed: SelectHighlightReason = event ? 'item-press' : 'imperative';
      // A content row only opens its level; its content commits the value (R78).
      if (isContent(value)) return highlight(value, pressed, false);
      // A search result (an option outside the levels) is a leaf, as FilterCascade's search list.
      const item = items.get(value);
      const branch =
        isBranch(value) &&
        !searching() &&
        !(item?.el.isConnected && item.props().level === undefined);
      // A branch only opens, unless it can be picked (Zag `canSelectItem`).
      if (branch && !picksBranch()) return highlight(value, pressed, false);
      if (dispatch(ctx, 'onSelect', value, { reason: 'item-press', event })) return;
      const { draft, multiple } = store.get();
      const now = shown(store.get());
      // A parent row stands for its branch: it picks the branch's path (R48).
      const key = ownerOf(value);
      const has = isSelected(now, key);
      // The full path from the tree, also for a search result (Zag's one-element value: a bug).
      const path = pathOf(key);
      // Zag `selectItem` (cascade-select.machine.mjs:654-690): with `allowParentSelection`, a
      // multiple pick replaces every selected path above or below it (itself included).
      const related = (other: string[]) =>
        (other.length < path.length ? other : path).every(
          (key, i) => key === (other.length < path.length ? path : other)[i],
        );
      // Otherwise a multiple pick toggles its path, and adding one drops the related ones (a parent
      // row's branch above or below a picked path; leaves alone never relate).
      const next = multiple
        ? picksBranch()
          ? [...now.filter(other => !related(other)), path]
          : has
            ? now.filter(item => item.at(-1) !== key)
            : [...now.filter(other => !related(other)), path]
        : has
          ? options().deselectable
            ? []
            : null
          : [path];
      // A picked branch stays highlighted and never closes (Zag `shouldCloseOnSelect`).
      if (branch) highlight(value, pressed, false);
      // Apply mode: the pick edits the draft, and the popup stays open whatever `closeOnSelect`.
      if (draft !== null) {
        if (next) store.set({ draft: next, draftCustom: undefined });
        return;
      }
      // A refused value keeps the popup open, so another item can be picked.
      if (next && !setValue(next, 'item-press', event)) return;
      if (!branch && closesOnSelect()) setOpen(false, 'item-press', event);
    };
    const closesOnSelect = () => {
      const { draft, multiple } = store.get();
      return draft === null && (options().closeOnSelect ?? !multiple);
    };

    const apply = (event?: Event) => {
      const { draft, draftCustom } = store.get();
      if (draft !== null && !setValue(draft, 'action', event, draftCustom)) return;
      setOpen(false, 'action', event);
    };
    // Clearing commits at once; an open draft empties with it.
    const clear = (event?: Event) => {
      if (setValue([], 'clear-press', event) && store.get().draft !== null) startDraft([]);
    };

    // Enter or Space clicks the highlighted option a microtask later, so its `onClick` and document
    // click capture run and the click selects (Zag `clickHighlightedItem`). With none, it closes
    // without picking, as Zag's `ITEM.CLICK` (measured).
    // A branch's level: its first enabled item takes the highlight (Zag `highlightFirstChild`).
    // With parent rows, the branch's parent row, in the page even while the level loads (R43, R44).
    const enterLevel = (key: string) => {
      // A content level takes the DOM focus (R79), now or once its bind runs.
      if (isContent(key)) {
        highlight(key, 'list-navigation');
        if (store.get().levelClosed === key) store.set({ levelClosed: null });
        const el = contentLevels.get(key);
        if (el) initialFocus(el).focus({ preventScroll: true });
        else focusPending = key;
        return;
      }
      if (options().parentLabel) return highlight(parentKey(key), 'list-navigation');
      const first = node(key)?.children?.find(child => !isDisabled(child.value));
      if (first) highlight(first.value, 'list-navigation');
    };
    const rtl = () => (trigger ? getComputedStyle(trigger).direction === 'rtl' : false);

    const activate = (event: KeyboardEvent) => {
      const key = current();
      const item = key === null ? undefined : items.get(key);
      if (key !== null && isDisabled(key)) return;
      if (key !== null && isContent(key)) return enterLevel(key);
      // In a level, a branch that cannot be picked opens as ArrowRight does. With parent rows it
      // stays highlighted, as FilterCascade: its parent row is the pick.
      if (key !== null && levelCount && !searching() && isBranch(key) && !picksBranch()) {
        if (!options().parentLabel) enterLevel(key);
        return;
      }
      if (item?.el.isConnected) {
        clickForKey(item.el, event, true);
        return;
      }
      // A row a window unmounted is still in the data: pick it there.
      if (key !== null && dataMode() && node(ownerOf(key))) return select(key, event);
      if (closesOnSelect()) setOpen(false, 'item-press', event);
    };

    // Tab stops in the popup in the DS order: the fields above the options, the list itself, then
    // the rest (a footer).
    const stops = (el: HTMLElement) => {
      // The List part, when there is one, is the list's stop wherever it sits.
      const all = tabbables(el).filter(stop => stop !== list);
      // The first in document order: options a search hid and showed again register last.
      const first = el.querySelector<HTMLElement>('[role=option],[role=treeitem]');
      // The list starts at the List part, or at the first option's group, if any: Ark's List wraps
      // the group labels, so a button in one (a clear trigger) comes after it.
      const group = first?.parentElement?.closest('[role=group]');
      const start = list && el.contains(list) ? list : group && el.contains(group) ? group : first;
      const after = Node.DOCUMENT_POSITION_FOLLOWING | Node.DOCUMENT_POSITION_CONTAINED_BY;
      const split = start ? all.findIndex(stop => start.compareDocumentPosition(stop) & after) : -1;
      const at = split === -1 ? all.length : split;
      // A list that scrolls with no stop inside is a stop of its own right after the list:
      // Chromium makes such a scroller keyboard-focusable, as Ark's ScrollArea viewport (measured
      // in Chromium only; Firefox and Safari not checked). Where it refuses focus, `tab` skips it.
      let scroller: HTMLElement | null = first?.parentElement ?? null;
      while (scroller && scroller !== el && !isScroller(scroller)) {
        scroller = scroller.parentElement;
      }
      // Not a scroller around the List part: holding a stop, it isn't one of its own.
      const own =
        scroller &&
        scroller !== el &&
        !(list && scroller.contains(list)) &&
        !all.some(stop => scroller?.contains(stop))
          ? [scroller]
          : [];
      return [...all.slice(0, at), list ?? el, ...own, ...all.slice(at)];
    };
    // Tab moves along them and stops at either end (measured: it never closes the popup).
    const tab = (event: KeyboardEvent, el: HTMLElement) => {
      const doc = el.ownerDocument;
      const from = doc.activeElement;
      const step = event.shiftKey ? -1 : 1;
      // Inside a content level Tab is native (R79), until it would leave the level.
      const held = contentLevels.get(levelHolding(from) ?? '');
      if (held) {
        const own = tabbables(held);
        const index = own.findIndex(stop => stop === from);
        const at = index + step;
        if (index >= 0 && at >= 0 && at < own.length) return;
      }
      event.preventDefault();
      const list = stops(el);
      const index = list.findIndex(stop => stop === from);
      // A stop can refuse focus (the scroller stop in Safari, which keeps a scroller with no
      // tabIndex unfocusable): skip it and go on in the same direction, never trapping the focus.
      // From outside the stops (index -1) either key goes to the first one, as before.
      for (let at = index === -1 ? 0 : index + step; at >= 0 && at < list.length; at += step) {
        list[at]?.focus({ preventScroll: true });
        if (doc.activeElement !== from) return;
      }
    };
    // Zag `setInitialFocus`: an `[autofocus]` element, else the first stop (a search field above
    // the options, else the list).
    const focusIn = (el: HTMLElement) => {
      const target =
        el.querySelector<HTMLElement>('[data-autofocus],[autofocus]') ??
        stops(el).find(stop => !stop.hasAttribute('data-no-autofocus')) ??
        el;
      focusInto(el, target);
    };

    const keydown = (event: KeyboardEvent, el: HTMLElement) => {
      const { target } = event;
      if (event.key === 'Tab') return tab(event, el);
      // The content level's keys are its content's (R79); its own listener takes Escape.
      if (levelHolding(target) !== undefined) return;
      if (isField(target) && FIELD_KEYS.has(event.key)) return;
      // Enter and Space on a button in the content (Apply, Cancel) press it, not the option. Any
      // other focusable (a scroll viewport) keeps Zag's keymap, which picks the option.
      if ((event.key === 'Enter' || event.key === ' ') && isPressable(target, el)) return;
      // Zag stops the keys it maps at the content; Escape and Tab bubble on.
      if (LIST_KEYS.has(event.key)) event.stopPropagation();
      // The arrows walk the current level: the items that share the highlighted one's Level.
      const own = current();
      const level = levelOf(own);
      const list = order(level);
      const index = own === null ? -1 : list.indexOf(own);
      const move = (next: number) => {
        event.preventDefault();
        if (!list.length) return;
        const at = options().loop
          ? (next + list.length) % list.length
          : Math.max(0, Math.min(list.length - 1, next));
        const target = list[at] ?? null;
        // R104: pressing against the end of the top list asks again, so a keyboard user can retry
        // after an error; a move onto the last row asks through the highlight.
        if (target === own && isLastTop(own)) loadMore.reached();
        highlight(target, 'list-navigation');
      };
      switch (event.key) {
        case 'ArrowDown':
          return move(index === -1 ? 0 : index + 1);
        case 'ArrowUp':
          return move(index === -1 ? list.length - 1 : index - 1);
        // R85: the page keys go to the ends of the list, also from a search field (UI SDK).
        case 'Home':
        case 'PageUp':
          return move(0);
        case 'End':
        case 'PageDown':
          return move(list.length - 1);
        case 'Enter':
          event.preventDefault();
          return activate(event);
        default:
          break;
      }
      if (levelCount && side(event, level ?? null)) return;
      if (isField(target) || !isTypeaheadKey(event)) return;
      // A cascade has no typeahead (measured), and Space does what Enter does (R9: Zag's cascade
      // maps `" "`, which `getEventKey` never gives, so Space does nothing: a bug, not copied).
      if (levelCount) {
        if (event.key === ' ') {
          event.preventDefault();
          activate(event);
        }
        return;
      }
      // Space continues a search under way; otherwise it selects, as Enter. Zag reads whether a
      // search is under way at render time, so a stale one swallows Space: a bug, not copied.
      const listbox = levelListbox(level ?? null);
      if (event.key === ' ' && !listbox.typing()) {
        event.preventDefault();
        return activate(event);
      }
      event.preventDefault();
      // Labels read live, as Zag's: an item's text or valueText may change while open.
      for (const key of list) listbox.labelOf(key);
      const hit = listbox.search(event.key, own)?.key;
      if (hit !== undefined) highlight(hit, 'list-navigation');
    };

    // In a cascade, the arrow toward a level (ArrowRight; ArrowLeft right to left) opens the
    // highlighted branch's, and the arrow back goes to the parent, or closes at the top (Zag).
    const side = (event: KeyboardEvent, level: string | null) => {
      const [toward, back] = rtl() ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
      if (event.key !== toward && event.key !== back) return false;
      event.preventDefault();
      event.stopPropagation();
      const own = current();
      if (event.key === toward) {
        // A search result opens no level (FilterCascade's search list).
        if (own !== null && !searching() && (isBranch(own) || isContent(own))) enterLevel(own);
      } else if (level !== null) highlight(level, 'list-navigation');
      else setOpen(false, 'escape-key', event);
      return true;
    };

    const openOn = (at: OpenOn, reason: SelectReason, event?: Event) => {
      // Set after: the open subscriber reads it a frame later, and `setOpen` clears it.
      if (setOpen(true, reason, event)) pending = at;
    };

    // Closed and single: the trigger's keys change the value directly, as Zag (M:270-298).
    const closedKey = (event: KeyboardEvent) => {
      // The leaves at every depth, in tree order: nested, the trigger keys are flat's (R8).
      const list = [...nodes().values()].filter(
        ({ node }) => !node.disabled && !node.children && !isUnloaded(node) && !node.content,
      );
      const [first] = store.get().value;
      const index = first ? list.findIndex(({ node }) => node.value === first.at(-1)) : -1;
      const pick = (at: number, reason: SelectReason) => {
        event.preventDefault();
        const item = list[at];
        if (item) setValue([item.path], reason, event);
      };
      const reversed = rtl();
      switch (event.key) {
        // Right to left swaps the two, as Zag `getEventKey` does. No loop, as Zag's.
        case reversed ? 'ArrowLeft' : 'ArrowRight':
          return pick(index === -1 ? 0 : index + 1, 'list-navigation');
        case reversed ? 'ArrowRight' : 'ArrowLeft':
          return pick(index === -1 ? list.length - 1 : index - 1, 'list-navigation');
        case 'Home':
          return pick(0, 'list-navigation');
        case 'End':
          return pick(list.length - 1, 'list-navigation');
        default:
          break;
      }
      if (!isTypeaheadKey(event)) return;
      event.preventDefault();
      const found = typeahead(
        event.key,
        list.map(({ node }) => node.label),
        index,
      );
      if (found !== -1) pick(found, 'list-navigation');
    };

    const triggerKeydown = (event: KeyboardEvent) => {
      const state = store.get();
      if (state.open || isInert(state)) return;
      // Space during a typeahead is one more character (measured).
      const typing = event.key === ' ' && typeahead.active();
      if (event.key === 'ArrowDown' && event.altKey) {
        event.preventDefault();
        return openOn(null, 'trigger-press', event);
      }
      if (['Enter', 'ArrowDown', 'ArrowUp'].includes(event.key) || (event.key === ' ' && !typing)) {
        event.preventDefault();
        return openOn(event.key === 'ArrowUp' ? 'last' : 'first', 'trigger-press', event);
      }
      if (!state.multiple) closedKey(event);
    };

    // When the search drops the highlighted option, the first visible one takes the highlight,
    // so Enter and the arrows act on what is shown. Zag keeps the hidden one and goes dead: a bug.
    // In data mode unmounting is not removal (R88): a row a window scrolled out keeps it while its
    // key is in its list's rows. Without an index the page is the list (R82), as before.
    const recover = () => {
      const key = current();
      if (!store.get().open || key === null || items.get(key)?.el.isConnected) return;
      const data = dataMode();
      if (data && indexOf(key) !== -1) return;
      const first = data ? order(levelOf(null))[0] : enabled()[0];
      highlight(first ?? null, 'item-removed');
    };
    // Once per tick however many options unmount, and not once the content is gone (the Root
    // unmounting while open), so an unmounted consumer hears nothing.
    let recovering = false;
    // Once per tick however many highlighted items mount or unmount (R84).
    let bumping = false;
    const bumpMounts = () => {
      if (bumping) return;
      bumping = true;
      queueMicrotask(() => {
        bumping = false;
        store.set({ mounts: store.get().mounts + 1 });
      });
    };
    const scheduleRecover = () => {
      if (recovering) return;
      recovering = true;
      queueMicrotask(() => {
        recovering = false;
        if (!content) return;
        recover();
        // A search result that unmounts may leave its key highlighted in a level now.
        reloadPaths();
      });
    };

    // A search result (an option outside the levels) opens no level, as FilterCascade's list.
    const isResult = (key: string) => {
      const item = items.get(key);
      return searching() || Boolean(item?.el.isConnected && item.props().level === undefined);
    };
    let reloadPaths = (): void => undefined;
    // Loads every unloaded lazy node on the open path, and the first one on each selected path,
    // so a picked deep path loads level by level (R47). Unmounting aborts the running loads (R41).
    ctx.onConnect(() => {
      let seen: unknown[] = [];
      const loadPaths = (force = false) => {
        const { highlighted, value } = store.get();
        // The merged tree changes with `items()` and with every resolved load.
        const { tree } = merge();
        if (!force && seen[0] === highlighted && seen[1] === value && seen[2] === tree) return;
        seen = [highlighted, value, tree];
        const unloaded = (key: string) => isUnloaded(node(key));
        for (const key of highlighted) if (unloaded(key) && !isResult(key)) lazy.load(key);
        for (const path of value) {
          const key = path.find(unloaded);
          if (key !== undefined) lazy.load(key);
        }
      };
      loadPaths();
      reloadPaths = () => loadPaths(true);
      const stop = store.subscribe(() => loadPaths());
      // A tree that arrives after mount may put an unloaded node on a selected path.
      const stopOptions = ctx.onOptions(() => loadPaths());
      return () => {
        reloadPaths = () => undefined;
        stop();
        stopOptions();
        lazy.abort();
        // The aborted loads are forgotten, so `loads` keeps only the failed ones.
        const { loads } = store.get();
        const failed = Object.fromEntries(
          Object.entries(loads).filter(([, status]) => status === 'error'),
        );
        if (Object.keys(failed).length < Object.keys(loads).length) store.set({ loads: failed });
      };
    });

    // R86: the options commit after the render that read `results()`.
    ctx.onConnect(() => {
      const sync = () => {
        const list = search()?.list;
        if (store.get().searched !== list) store.set({ searched: list });
      };
      sync();
      return ctx.onOptions(sync);
    });

    // The enabled options of the top list (or the search list), from its data.
    const resultCount = () =>
      rows(levelOf(null)).filter(
        row => !isParentKey(row.value) && !nodeDisabled(row.value) && !isSpecial(row.value),
      ).length;
    const bound = { empty: 0, status: 0 };
    ctx.onConnect(() =>
      announceResults({
        store,
        query: () => store.get().query,
        count: resultCount,
        loading: () => store.get().listStatus === 'loading',
        shown: () => store.get().open,
        silent: () => bound.status > 0,
        empty: () => bound.empty > 0,
        announcement: () => options().announcement,
      }),
    );
    const icons = createItemIcons(store);

    // R108: a page loading or failing is announced, politely, while the list is open.
    ctx.onConnect(() => {
      let last = store.get().listStatus;
      return store.subscribe(() => {
        const { listStatus, open } = store.get();
        if (listStatus === last) return;
        last = listStatus;
        if (!open) return;
        if (listStatus === 'loading') announce('Loading');
        else if (listStatus === 'error') announce('Couldn’t load more.');
      });
    });

    // A controlled highlight reports itself once its store change lands (R83), and data that drops
    // the highlighted key recovers, though no item unmounts (R88): data mode only, DOM mode
    // recovers on unregister (R82).
    ctx.onConnect(() => {
      let last = current();
      const stop = store.subscribe(() => {
        const key = current();
        if (key === last) return;
        last = key;
        // Any highlight on the top list's last row pages it, a pointer's and a controlled one too.
        if (store.get().open && isLastTop(key)) loadMore.reached();
        const asked = pointed;
        pointed = undefined;
        if (options().highlightedValue === undefined || !store.get().open || asked === key) return;
        scrollToHighlight();
      });
      const stopOptions = ctx.onOptions(() => {
        const key = current();
        if (key !== null && dataMode() && !items.get(key)?.el.isConnected) scheduleRecover();
      });
      return () => {
        stop();
        stopOptions();
      };
    });

    ctx.onConnect(() => {
      let { open, value } = store.get();
      return store.subscribe(() => {
        const state = store.get();
        // A controlled value change carries into an untouched draft (R52).
        if (state.value !== value) {
          value = state.value;
          if (state.draft !== null && samePaths(state.draft, seed)) startDraft(value);
        }
        if (state.open === open) return;
        open = state.open;
        if (open) returns.opened();
        else returns.closed();
        if (open && !state.mounted) store.set({ mounted: true });
        if (open && applies) startDraft(state.value);
        const back = restore;
        restore = true;
        if (!open) {
          pending = null;
          // Whatever closed it, an uncommitted draft is dropped; the next open starts from value.
          if (state.draft !== null) store.set({ draft: null, draftCustom: undefined });
          if (state.levelClosed !== null) store.set({ levelClosed: null });
          focusPending = null;
          typeahead.reset();
          for (const [level, own] of engines) {
            own.listbox.resetTyping();
            if (!own.mounted) engines.delete(level);
          }
          highlight(null, 'close');
          // A frame later, as Zag `focusTriggerEl` (`raf`): a double-click's second press, on the
          // closing content, then cannot take the focus back into it.
          if (back) {
            const give = () => {
              owed = null;
              if (store.get().open) return;
              if (!trigger || triggerTabStop?.() !== false) {
                returns.restore();
                return;
              }
              // A trigger that isn't a Tab stop on purpose takes the focus only if it can, as Zag
              // `focusTriggerEl`; else focus leaves the content for the body, not a neighbour.
              trigger.focus({ preventScroll: true });
              const active = document.activeElement;
              if (active instanceof HTMLElement && content?.contains(active)) active.blur();
            };
            owed = give;
            requestAnimationFrame(() => owed === give && give());
          }
          return;
        }
        // A frame later, once the content and its options are in the page, as in Ark.
        requestAnimationFrame(() => {
          if (!store.get().open) return;
          // Not when an agent opened it: the person's focus stays where it was (R265).
          if (content && !content.contains(document.activeElement) && opener() !== 'agent') {
            focusIn(content);
          }
          // The first list's keys: the top level, the flat items or the search results.
          const list = dataMode() ? order(levelOf(null)) : enabled();
          // The first item on a selected path takes that whole path, so its levels open.
          const { value } = store.get();
          // An alias row stands for its item, and a sentinel row is chosen while none is: each
          // opens on itself, as Zag's internal value doubled with them did (DS FilterDropdown).
          const special = (key: string) => node(key)?.alias !== undefined || node(key)?.clears;
          const chosen = list.find(key =>
            node(key)?.clears
              ? !value.length
              : value.some(path => path.includes(node(key)?.alias ?? key)),
          );
          const end =
            chosen && special(chosen)
              ? chosen
              : chosen && value.find(path => path.includes(chosen))?.at(-1);
          // A picked branch reopens on its parent row (P2).
          const selected =
            end !== undefined && options().parentLabel && isBranch(end) ? parentKey(end) : end;
          const at =
            pending === null
              ? undefined
              : (selected ??
                (options().highlightOnOpen === false
                  ? undefined
                  : pending === 'first'
                    ? list[0]
                    : pending === 'last'
                      ? list.at(-1)
                      : undefined));
          pending = null;

          const before = current();
          // Only a trigger key (`first` / `last`) or the trigger press (`selected`) sets pending.
          if (at) highlight(at, 'trigger-press', false);
          // A highlight that landed reported itself; else the one already there (controlled).
          if (current() === before && before !== null) scrollToHighlight();
        });
      });
    });

    return {
      setOpen,
      ...overlayOpen<SelectReason>(ctx, setOpen, SELECT_REASONS),
      setValue,
      select,
      clear,
      apply,
      cancel: event => {
        setOpen(false, 'action', event);
      },
      highlight,
      settled: presence.settled,
      layer: () => layer,
      leaves: value =>
        value.map(path => {
          const key = path.at(-1) ?? '';
          return node(key) ?? { value: key, label: key };
        }),
      registerLevel: (el, parent) => {
        levelCount += 1;
        levelEls.set(el, parent);
        store.set({ cascade: true });
        syncOwns();
        return () => {
          levelCount -= 1;
          levelEls.delete(el);
          store.set({ cascade: levelCount > 0 });
          syncOwns();
        };
      },
      // A search's highlighted path opens nothing: only the top level, which lists the matches.
      levels: (highlighted, closed) =>
        openLevels(
          merge().tree,
          nodes(),
          searching() ? [] : highlighted,
          lazy.status,
          options().parentLabel,
          closed,
        ),
      tree: () => merge().tree,
      results: () => search()?.list,
      inSearch: searching,
      rows,
      status: lazy.status,
      retry: value => {
        lazy.retry(value);
      },
      isBranch,
      isContent,
      commitContent: (key, custom, event) => {
        const path = [pathOf(key)];
        if (store.get().draft !== null) {
          store.set({ draft: path, draftCustom: custom });
          return;
        }
        if (setValue(path, 'content-commit', event, custom)) {
          setOpen(false, 'content-commit', event);
        }
      },
      bindContentLevel: (el, key) => {
        contentLevels.set(key, el);
        if (focusPending === key) {
          focusPending = null;
          initialFocus(el).focus({ preventScroll: true });
        }
        const doc = el.ownerDocument;
        const onDown = () => {
          pressedIn = key;
        };
        const onUp = () => {
          if (pressedIn === key) pressedIn = null;
        };
        // Escape closes the level only (R79): the focus goes back to the list, the row still
        // highlighted. On the level itself, as the layer refused the key and so prevented it,
        // which skips the content's handler; a popup inside it is a layer of its own and takes it.
        const onKey = (event: KeyboardEvent) => {
          if (event.key !== 'Escape' || isComposing(event)) return;
          event.preventDefault();
          event.stopPropagation();
          (list ?? content)?.focus({ preventScroll: true });
          store.set({ levelClosed: key });
        };
        el.addEventListener('keydown', onKey);
        el.addEventListener('pointerdown', onDown);
        doc.addEventListener('pointerup', onUp, true);
        doc.addEventListener('pointercancel', onUp, true);
        return () => {
          if (contentLevels.get(key) === el) contentLevels.delete(key);
          onUp();
          el.removeEventListener('keydown', onKey);
          el.removeEventListener('pointerdown', onDown);
          doc.removeEventListener('pointerup', onUp, true);
          doc.removeEventListener('pointercancel', onUp, true);
        };
      },
      depth: parent => pathOf(parent).length + 1,
      levelListbox,
      // A parent row shows its branch's state; with parent rows a single select's branch row is
      // never checked (P3: the picked branch's parent row is).
      // An alias row reads the item it stands for; a sentinel row is checked while none is.
      checked: (value, multiple, own) => {
        const found = node(own);
        if (found?.clears) return value.length ? 'unchecked' : 'checked';
        const key = found?.alias ?? own;
        // With parent rows a branch's row only opens, so its parent row reads the pick; a search
        // match is a leaf and reads its own (FilterCascade's search list).
        return !multiple && options().parentLabel && isBranch(key) && !searching()
          ? 'unchecked'
          : checked(nodes(), value, multiple, ownerOf(key));
      },
      isDisabled: value => isDisabled(value),
      pressTrigger: event => {
        const state = store.get();
        if (isInert(state)) return;
        if (state.open) setOpen(false, 'trigger-press', event);
        else openOn('selected', 'trigger-press', event);
      },
      // Zag `CLEAR.CLICK`: clears, then focuses the trigger.
      pressClear: event => {
        // Zag clears a read-only select; that changes a value it must keep, so it is not copied.
        if (event.defaultPrevented || isInert(store.get())) return;
        clear(event);
        trigger?.focus({ preventScroll: true });
      },
      // The apply parts mount with the content, after the open, so the draft starts here too.
      // Unmounting the last one while open drops the draft: picks commit at once again.
      registerApply: () => {
        applies += 1;
        const { open, draft, value } = store.get();
        if (open && draft === null) startDraft(value);
        return () => {
          applies -= 1;
          if (!applies && store.get().draft !== null) store.set({ draft: null });
        };
      },
      bindClearTrigger: el => {
        clearTrigger = el;
        return () => {
          if (clearTrigger === el) clearTrigger = null;
        };
      },
      // Zag `trackFormControl`: a form reset goes back to the first value, and a disabled
      // fieldset disables the select.
      bindHiddenSelect: el => {
        const onFocus = () => trigger?.focus({ preventScroll: true });
        el.addEventListener('focus', onFocus);
        const { form } = el;
        // No `defaultPrevented` check, as Zag: the listeners' order decides it, so it says nothing.
        const onReset = (event: Event) => setValue(initial, 'reset', event, initialCustom);
        form?.addEventListener('reset', onReset);
        const unwatchFieldsets = watchFieldsets(el, fieldsetDisabled =>
          store.set({ fieldsetDisabled }),
        );
        return () => {
          el.removeEventListener('focus', onFocus);
          form?.removeEventListener('reset', onReset);
          unwatchFieldsets();
          store.set({ fieldsetDisabled: false });
        };
      },
      triggerKeydown,
      keydown,
      bindTrigger: (el, tabStop) => {
        trigger = el;
        triggerTabStop = tabStop;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindPositioner: el => {
        // The keys read the trigger's direction: the positioner carries it into the portal, so
        // the levels open on the side the arrow points to (as the menu), read again on every open
        // (the positioner outlives a close while it animates out). A given `dir` wins.
        const given = el.getAttribute('dir');
        return whileOpen(store, () => {
          el.dir = given ?? (rtl() ? 'rtl' : 'ltr');
          return trigger ? autoPosition(trigger, el, options().positioning) : () => undefined;
        });
      },
      leaving: el => {
        // Only between a close and its frame: no reads on the renders of an open list.
        if (owed && el.contains(document.activeElement) && !animates(el)) owed();
      },
      bindContent: (el, parent) => {
        presence.see(el);
        content = el;
        // Children bind first: a List inside has said so already.
        store.set({ listed: list !== null });
        const stop = whileOpen(store, () => {
          returns.opened();
          const own = pushLayer({
            preset: 'popover',
            owner: 'select',
            element: el,
            parent,
            // The clear trigger too, as Zag: pressing it clears without closing.
            inside: () => [trigger, clearTrigger].filter(item => item !== null),
            // Escape in a content level closes only the level: `keydown` takes it (R79).
            dismissOnEscape: () => levelHolding(el.ownerDocument.activeElement) === undefined,
            onDismiss: (reason: LayerDismissReason, event) => setOpen(false, reason, event),
          });
          layer = own;
          // Children that bound first in this commit find their parent only now.
          own.sync();
          const unreturn = returns.bind(own);
          // R103: only the scroller marked as the top list's pages, never a deeper panel.
          const unbind = loadMore.bind(el, target => target.matches('[data-load-more]'));
          return () => {
            unbind();
            own.remove();
            unreturn();
            if (layer === own) layer = null;
          };
        });
        return () => {
          stop();
          stopExit(el);
          if (content === el) {
            content = null;
            store.set({ listed: null });
          }
        };
      },
      bindList: el => {
        list = el;
        store.set({ listed: true });
        syncOwns();
        // The content held the focus as the listbox (a first render opened): the List takes it.
        if (content && el.ownerDocument.activeElement === content) {
          el.focus({ preventScroll: true });
        }
        return () => {
          // A List that leaves on the close (its levels gone) with the focus in it gives the
          // trigger the focus the close owes now, as `leaving` does for the content.
          if (owed && el.contains(el.ownerDocument.activeElement)) owed();
          if (list === el) list = null;
          el.removeAttribute('aria-owns');
          // Unknown again once the content left too (a close unbinds it first).
          store.set({ listed: content ? false : null });
        };
      },
      keepListFocus: (event, item) => {
        if (list && !list.contains(item)) event.preventDefault();
      },
      registerItem: (key, el, props) => {
        const entry = { el, props };
        items.set(key, entry);
        const unorder = itemOrder.add({ key, el });
        const level = props().level ?? null;
        const engine = engineOf(level);
        engine.mounted++;
        const leave = engine.listbox.register(key, el, () => ({
          value: key,
          label: props().valueText ?? node(key)?.label,
          // The page's order skips a row that left the page; data order keeps it (R88).
          disabled: isDisabled(key) || (!dataMode() && !el.isConnected),
        }));
        if (key === current()) bumpMounts();
        return () => {
          leave();
          unorder();
          engine.mounted--;
          if (!engine.mounted && !store.get().open && engines.get(level) === engine) {
            engines.delete(level);
          }
          if (items.get(key) === entry) items.delete(key);
          if (key === current()) bumpMounts();
          // After the commit, once the options that replace it (if any) are registered.
          scheduleRecover();
        };
      },
      isMounted: key => Boolean(items.get(key)?.el.isConnected),
      loadMore,
      selectAllState,
      resultCount,
      activeId: state => {
        const key = state.highlighted.at(-1);
        return key === undefined || !items.get(key)?.el.isConnected
          ? undefined
          : slotId(ctx.id, options(), 'item', key);
      },
      contentId: () => slotId(ctx.id, options(), store.get().listed ? 'list' : 'content'),
      bindCount: (slot: 'empty' | 'status') => {
        bound[slot]++;
        return () => {
          bound[slot]--;
        };
      },
      internal: {
        icons,
        selection: { keys: () => store.get().value.map(path => path.at(-1) ?? '') },
      },
    };
  },
  agent: {
    actions: {
      setValue: (api, value: string | string[] | null) => {
        const index = indexTree(api.tree());
        const leaves = value === null ? [] : [value].flat();
        return api.setValue(
          leaves.map(leaf => pathIn(index, leaf)),
          'imperative',
        );
      },
      setOpen: (api, open: boolean) => api.setOpen(open, 'imperative'),
    },
    closed: true,
    // None while it has no data, so the bridge opens it to read the options it renders.
    items: api => {
      const leaves = leavesOf(api.tree());
      return leaves.length ? leaves : undefined;
    },
    // The value as its leaves' labels (D3); the draft and the highlight stay out.
    read: (state, api) => {
      const labels = api.leaves(state.value).map(leaf => leaf.label);
      return { value: state.multiple ? labels : (labels[0] ?? null) };
    },
  },
  slots: {
    root: {},
    // The box around the trigger and its clear button (Ark's `Control`): no role, the trigger's
    // states. The positioner still anchors to the trigger, as Zag's.
    control: {
      attrs: state => ({
        'data-state': state.open ? 'open' : 'closed',
        'data-disabled': present(isOff(state)),
        'data-invalid': present(state.invalid),
      }),
    },
    trigger: {
      role: 'combobox',
      focus: (_state, view) =>
        view.props.tabStop === false ? { none: '`tabStop: false`' } : 'tab-stop',
      props: slotProps<TriggerProps>({ tabStop: true }),
      attrs: (state, view) => ({
        type: 'button',
        id: view.id('trigger'),
        disabled: isOff(state) || undefined,
        'aria-haspopup': state.cascade ? 'tree' : 'listbox',
        'aria-expanded': state.open,
        // Only while the content is in the page: the List part, or the content without one.
        'aria-controls':
          state.open || state.mounted ? view.id(state.listed ? 'list' : 'content') : undefined,
        'data-state': state.open ? 'open' : 'closed',
        'data-disabled': present(isOff(state)),
        'data-placeholder-shown': present(!state.value.length),
        'aria-invalid': state.invalid || undefined,
        'aria-required': state.required || undefined,
        'data-invalid': present(state.invalid),
        'data-readonly': present(state.readOnly),
      }),
      press: (ctx, event) => ctx.api.pressTrigger(event),
      on: { keydown: (event, ctx) => ctx.api.triggerKeydown(event) },
      bind: (el, ctx) => ctx.api.bindTrigger(el, () => ctx.props.tabStop !== false),
    },
    positioner: {
      present: state => state.open || state.mounted,
      bind: (el, ctx) => ctx.api.bindPositioner(el),
    },
    // The popup. It is the listbox (a tree with levels) until a List part renders inside it,
    // next to what a listbox may not hold: a search field, a footer, a content level.
    content: {
      props: slotProps<ContentProps>({ parentLayer: true }),
      present: state => state.open || state.mounted,
      attrs: (state, view) => ({
        id: view.id('content'),
        ...(state.listed
          ? { role: 'presentation' }
          : state.listed === null
            ? {}
            : listAttrs(state, view)),
        'data-state': state.open ? 'open' : 'closed',
      }),
      on: {
        keydown: (event, ctx) => {
          ctx.api.keydown(event, ctx.el);
          // Escape closes it before its ancestors hear the key (UI SDK f29cbc41).
          escapeLayer(ctx.el, event);
        },
      },
      bind: (el, ctx) => ctx.api.bindContent(el, () => ctx.props.parentLayer?.() ?? null),
      update: (el, ctx) => {
        ctx.api.leaving(el);
        contentUpdate(el, ctx);
      },
    },
    // The listbox (a tree with levels) inside a content that holds more than the list.
    list: {
      attrs: (state, view) => ({ id: view.id('list'), ...listAttrs(state, view) }),
      bind: (el, ctx) => ctx.api.bindList(el),
    },
    // An option; in a Level, a treeitem, and a branch says which level it opens (Zag cascade).
    item: {
      focus: 'active-descendant',
      props: slotProps<ItemProps>({
        value: true,
        disabled: true,
        valueText: true,
        level: true,
        index: 'number',
      }),
      attrs: (state, view) => {
        const { id, props } = view;
        const { check, highlighted, branch, content, closed, load, size, ...own } = itemReads(
          state,
          view,
        );
        const disabled = props.disabled || own.disabled;
        const inLevel = props.level !== undefined;
        // A leaf gets no `aria-expanded`: Zag's `false` says it could expand, a bug not copied.
        const opens = branch || content;
        return {
          role: inLevel ? 'treeitem' : 'option',
          id: id('item', props.value),
          // A tree's levels are on its items, not on the groups (ARIA treeitem).
          'aria-level': inLevel ? view.api.depth(props.level ?? null) : undefined,
          // A single cascade's treeitem says nothing of being picked, as Zag's (DS FilterCascade):
          // the trigger names the value. `data-state` still does.
          'aria-selected': inLevel && !state.multiple ? undefined : check === 'checked',
          'aria-disabled': disabled ? 'true' : undefined,
          'aria-haspopup': branch ? 'menu' : content ? 'dialog' : undefined,
          'aria-expanded': opens ? highlighted && !closed : undefined,
          'aria-controls': opens ? id('level', props.value) : undefined,
          // UI SDK `positionAttrs`: only for an item given its place in `rows()`.
          'aria-posinset': props.index === undefined ? undefined : props.index + 1,
          'aria-setsize': size,
          'data-state': check,
          'data-disabled': present(disabled),
          'data-highlighted': present(highlighted),
          'data-value': props.value,
          // Zag cascade's `branch` / `leaf`, in a level only (Zag select sets none); the parent row is a leaf (P5).
          'data-type': inLevel ? (branch ? 'branch' : content ? 'content' : 'leaf') : undefined,
          // `"true"`, as FilterCascadeItem (P5).
          'data-parent': isParentKey(props.value) ? 'true' : undefined,
          'data-loading': present(load === 'loading'),
          'data-failed': present(load === 'error'),
        };
      },
      // `multiple`: whether a treeitem carries `aria-selected`.
      reads: (state, view) => `${Object.values(itemReads(state, view)).join()},${state.multiple}`,
      on: {
        // Mouse only, as Zag; leaving keeps the highlight (DS `persistFocus`, measured). In a
        // level a leaf keeps its parent highlighted (measured), and only a branch or a content row
        // opens one.
        pointermove: (event, ctx) => {
          const { value, level } = ctx.props;
          if (event.pointerType !== 'mouse' || ctx.api.isDisabled(value)) return;
          const keep =
            level === undefined ||
            ctx.api.inSearch() ||
            ctx.api.isBranch(value) ||
            ctx.api.isContent(value);
          ctx.api.highlight(keep ? value : level, 'item-hover');
        },
        mousedown: (event, ctx) => ctx.api.keepListFocus(event, ctx.el),
        click: (event, ctx) => ctx.api.select(ctx.props.value, event),
        // A cascade's item closes on a double-click (Zag cascade `onDoubleClick`, measured).
        dblclick: (event, ctx) => {
          const { value, level } = ctx.props;
          if (level !== undefined && !ctx.api.isDisabled(value)) {
            ctx.api.setOpen(false, 'item-press', event);
          }
        },
      },
      bind: (el, ctx) => ctx.api.registerItem(ctx.props.value, el, () => ctx.props),
    },
    'value-text': {
      props: slotProps<ValueTextProps>({ placeholder: true, formatValue: true }),
      attrs: state => ({
        'data-disabled': present(isOff(state)),
        'data-invalid': present(state.invalid),
      }),
    },
    // Ark's: a button labelled "Clear value", `hidden` while there is no value.
    'clear-trigger': {
      attrs: state => ({
        type: 'button',
        'aria-label': 'Clear value',
        hidden: !state.value.length,
        disabled: isOff(state) || undefined,
        'data-invalid': present(state.invalid),
      }),
      on: { click: (event, ctx) => ctx.api.pressClear(event) },
      bind: (el, ctx) => ctx.api.bindClearTrigger(el),
    },
    // The form value: one selected `<option>` per selected value, or an empty one while there is
    // none, as Ark's, so a single select sends `name=` (the React part renders them from
    // `leaves`, never from the options in the page, so a value the search hides is still sent).
    // Zag renders `collection.items`, the filtered ones: a bug, not copied.
    'hidden-select': {
      // Visually hidden, not `hidden`: the browser focuses an invalid required control to show its
      // message, and the focus goes on to the trigger (Zag `visuallyHiddenStyle`, `onFocus`). In
      // the markup, so it is hidden before hydration too.
      attrs: state => ({
        style: VISUALLY_HIDDEN,
        'aria-hidden': true,
        tabIndex: -1,
        name: state.name,
        form: state.form,
        multiple: state.multiple,
        required: state.required,
        disabled: state.disabled || undefined,
        autoComplete: state.autoComplete,
      }),
      bind: (el, ctx) =>
        el instanceof viewOf(el).HTMLSelectElement ? ctx.api.bindHiddenSelect(el) : undefined,
    },
    // Apply and Cancel buttons (a footer's). Rendering an Apply part turns apply mode on.
    'apply-trigger': {
      attrs: () => ({ type: 'button' }),
      on: {
        click: (event, ctx) => {
          if (!event.defaultPrevented) ctx.api.apply(event);
        },
      },
      bind: (_el, ctx) => ctx.api.registerApply(),
    },
    'cancel-trigger': {
      attrs: () => ({ type: 'button' }),
      on: {
        click: (event, ctx) => {
          if (!event.defaultPrevented) ctx.api.cancel(event);
        },
      },
    },
    'item-text': {
      props: itemPartProps,
      attrs: (state, { props, api }) =>
        itemPartAttrs(
          state,
          props,
          api.isDisabled(props.item),
          api.checked(shown(state), state.multiple, props.item),
        ),
    },
    // Ark's: `hidden` while its option is not selected (or, a branch, partly).
    'item-indicator': {
      props: itemPartProps,
      attrs: (state, { props, api }) => {
        const check = api.checked(shown(state), state.multiple, props.item);
        return {
          ...itemPartAttrs(state, props, api.isDisabled(props.item), check),
          hidden: check === 'unchecked',
        };
      },
    },
    // One level of a cascade: the top one (`parent` null) or a highlighted branch's, a group of
    // the tree. Its items carry `aria-level` (from 1): ARIA allows none on a group, where Zag puts
    // one, counted from 0 (two bugs, not copied).
    level: {
      role: 'group',
      props: slotProps<{ parent: string | null }>({ parent: true }),
      attrs: (state, { id, props, api }) => {
        const load = props.parent === null ? state.listStatus : api.status(props.parent);
        return {
          id: id('level', props.parent ?? ''),
          // On the group, not an inner element as FilterCascade's (R45).
          'aria-busy': load === 'loading' ? 'true' : undefined,
          'data-loading': present(load === 'loading'),
          'data-failed': present(load === 'error'),
        };
      },
      bind: (el, ctx) => ctx.api.registerLevel(el, ctx.props.parent),
    },
    // A content node's level (R76, R80): a non-modal dialog named by its row, whose content owns
    // its keys but Escape (R79).
    'content-level': {
      role: 'dialog',
      props: slotProps<{ parent: string }>({ parent: true }),
      attrs: (_state, { id, props }) => ({
        id: id('level', props.parent),
        'aria-labelledby': id('item', props.parent),
        tabIndex: -1,
      }),
      bind: (el, ctx) => ctx.api.bindContentLevel(el, ctx.props.parent),
    },
    // Loads a failed level again; with no `parent`, the top list's failed page.
    'retry-trigger': {
      props: slotProps<{ parent?: string }>({ parent: true }),
      attrs: () => ({ type: 'button' }),
      on: {
        click: (event, ctx) => {
          if (event.defaultPrevented) return;
          const { parent } = ctx.props;
          if (parent === undefined) ctx.api.loadMore.reached();
          else ctx.api.retry(parent);
        },
      },
    },
    // UI SDK `optionSeparatorPart`: a listbox holds only options and groups, so a separator is
    // hidden from assistive technology.
    separator: {
      role: 'none',
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
    // An option's icon, remembered by its option's key for the value icon.
    'item-icon': itemIconPart<SelectState, SelectInternals>({
      item: '[role="option"],[role="treeitem"]',
      list: '[role="listbox"],[role="tree"]',
      register: rememberIcon,
    }),
    // The selected option's icon, in the trigger: rendered while one option is selected and has one.
    'value-icon': valueIconPart<SelectState, SelectInternals>(),
    // UI SDK `selectAllFeature`, multiple only: selects every option it covers (its list's enabled
    // leaves, `level` the Level it's in), or unselects them once they all are. A registered item,
    // so the arrows, Enter and a hover reach it.
    'select-all': {
      focus: 'active-descendant',
      props: slotProps<{ level?: string | null }>({ level: true }),
      present: state => state.multiple,
      state: (state, { api, props }) => api.selectAllState(shown(state), allKey(props.level)),
      attrs: (state, { id, api, props }) => {
        const key = allKey(props.level);
        const { checked, disabled } = api.selectAllState(shown(state), key);
        return {
          role: props.level === undefined ? 'option' : 'treeitem',
          id: id('item', key),
          'aria-level': props.level === undefined ? undefined : api.depth(props.level ?? null),
          'aria-selected': checked === true,
          'aria-checked': String(checked),
          'aria-disabled': disabled ? 'true' : undefined,
          'data-disabled': present(disabled),
          'data-checked': present(checked === true),
          'data-unchecked': present(checked === false),
          'data-indeterminate': present(checked === 'mixed'),
          'data-highlighted': present(onPath(state, key, props.level)),
        };
      },
      on: {
        pointermove: (event, ctx) => {
          if (event.pointerType === 'mouse') {
            ctx.api.highlight(allKey(ctx.props.level), 'item-hover');
          }
        },
        mousedown: (event, ctx) => ctx.api.keepListFocus(event, ctx.el),
        click: (event, ctx) => ctx.api.select(allKey(ctx.props.level), event),
      },
      bind: (el, ctx) =>
        ctx.api.registerItem(allKey(ctx.props.level), el, () => ({
          value: allKey(ctx.props.level),
          level: ctx.props.level,
          disabled: ctx.api.selectAllState(shown(ctx.store.get()), allKey(ctx.props.level))
            .disabled,
        })),
    },
    // UI SDK `emptyPart`: in the page all along, so its message is announced when it appears;
    // `data-empty` while the list has no enabled option and isn't loading.
    empty: {
      role: 'status',
      state: (state, { api }) => ({
        loading: state.listStatus === 'loading',
        empty: !api.resultCount() && state.listStatus !== 'loading',
        query: state.query,
      }),
      attrs: (state, { api }) => ({
        'aria-live': 'polite',
        'aria-atomic': 'true',
        'data-empty': present(!api.resultCount() && state.listStatus !== 'loading'),
        'data-loading': present(state.listStatus === 'loading'),
      }),
      bind: (_el, { api }) => api.bindCount('empty'),
    },
    // UI SDK `statusPart`: a polite live region for loading and the result count, whose content is
    // yours; while one is in the page, the count isn't announced.
    status: {
      role: 'status',
      state: (state, { api }) => ({
        status: state.listStatus ?? 'idle',
        loading: state.listStatus === 'loading',
        count: api.resultCount(),
      }),
      attrs: state => ({
        'aria-live': 'polite',
        'aria-atomic': 'true',
        'data-loading': present(state.listStatus === 'loading'),
      }),
      bind: (_el, { api }) => api.bindCount('status'),
    },
    'item-group': {
      role: 'group',
      attrs: (state, view) => ({
        'aria-labelledby': state.labelled.includes(String(view.key))
          ? view.id('item-group-label', view.key)
          : undefined,
      }),
    },
    'item-group-label': {
      role: 'presentation',
      attrs: (_state, view) => ({ id: view.id('item-group-label', view.key) }),
      bind: (_el, ctx) => {
        const key = String(ctx.key);
        const { store } = ctx;
        store.set({ labelled: [...store.get().labelled, key] });
        return () => store.set({ labelled: store.get().labelled.filter(item => item !== key) });
      },
    },
  },
});
