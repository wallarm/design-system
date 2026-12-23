// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Upstream `components/combobox/{combobox,combobox-api,combobox-parts}.ts` in one file. Ours:
// string values (R333; no `itemToValue`, `itemToLabel`, `isItemEqualToValue` or generic `T`);
// positional writes (`setValue(value, reason = 'imperative', event?)`, `setQuery`, `setOpen`,
// R337); the popup is our overlay, wired as `autocompletePrimitive.ts` wires it (R338):
// `pushLayer`, `autoPosition` (bottom start, 4px off the field), `trackPresence`, `whileOpen`,
// `overlayOpen`; no `createPopup`, sheets, `modal`, `presentation`, `prepare`, `arrow`, `viewport`
// or `header`. The parts are flat slots (no features): `create`'s Promise handling and the item
// parts live in the api. Without a derive pass, a value or items from options show their label
// from store subscribers in the same write (`deriveFromOptions`), and a close's clean-up runs from
// the open subscriber with the reason `setOpen` closed for. The text field writes its text in
// `bind`, so React leaves it uncontrolled (no `takeTypedText`, C10); the hidden `form-input` is
// the form control (no `bindInternals`, C10). The chip parts (upstream's `comboboxChips` feature)
// are flat slots too; a chips toolbar inside a Field also takes the ids of the input's native
// labels, since our Field names a native input with `<label for>` (Ark), not `aria-labelledby`.
// The item text, item icon, value icon and select-all parts (upstream's `comboboxItemText`,
// `comboboxItemIcons` and `comboboxSelectAll` features) are flat slots too; select-all's press
// goes through `choose`, which applies `toggledAll` (R339).
// Combobox: a text input that filters a list of options and holds the
// chosen one, with chips for several, on the listbox engine and the
// selection model Select shares.

import { closeToFields } from '../../behaviors/fields-and-forms/fieldRoot';
import { afterReset, watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { VISUALLY_HIDDEN } from '../../behaviors/fields-and-forms/formControl';
import type { AsyncOptionsStatus } from '../../behaviors/lists/asyncOptions';
import { announce } from '../../behaviors/platform/announce';
import {
  escapeLayer,
  type Layer,
  type LayerDismissReason,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';

type ContentProps = { parentLayer?: () => Layer | null };

import { autoPosition } from '../../behaviors/popups-and-layers/position';
import type { SearchFilter } from '../../collections/autocompleteCore';
import { composingInput, endComposition } from '../../collections/composition';
import { bindFieldName, type FieldName, listName } from '../../collections/fieldName';
import {
  createItemIcons,
  itemIconPart,
  optionIcon,
  rememberIcon,
  valueIconPart,
} from '../../collections/itemIcon';
import {
  createListControl,
  initialListControlState,
  type ListControlState,
  syncListControlState,
} from '../../collections/listboxControl';
import {
  flattenData,
  highlightFromCode,
  itemKey,
  type ListEntry,
} from '../../collections/listboxEngine';
import { isSelectAll } from '../../collections/listboxKeys';
import { keepListing } from '../../collections/listboxListing';
import {
  bindTouchPress,
  createTouchPress,
  emptyPart,
  flagWhileBound,
  formAttrs,
  groupLabelPart,
  inputState,
  isDisabled,
  isLocked,
  leaveField,
  listId,
  listPart,
  optionGroupPart,
  optionReads,
  optionSeparatorPart,
  positionAttrs,
  registerItem,
  statusPart,
} from '../../collections/listboxParts';
import {
  announceResults,
  describeList,
  itemTextPart,
  type ListAnnouncement,
  opensIntoList,
} from '../../collections/listboxSearch';
import { selectAllId, selectAllPart, toggledAll } from '../../collections/listboxSelectAll';
import { formatLabels, listOf } from '../../collections/listboxValue';
import type { ListData } from '../../collections/listData';
import { labelElements } from '../../kernel/accessibleName';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { restoreFocus } from '../../kernel/modality';
import { viewOf } from '../../kernel/narrow';
import type {
  ChangeDetails,
  ListHighlightDetails,
  PrimitiveContext,
  TextChangeDetails,
} from '../../kernel/types';
import { fuzzyFilter } from '../../text/fuzzy';
import { bindPageLocale, localeOf } from '../../text/locale';
import { normalize } from '../../text/typeahead';
import {
  contentUpdate,
  type OverlayState,
  overlayOpen,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay/overlay';
import { bindChipsOverflow } from './comboboxChips';
import { createComboboxKeyboard, isRTL } from './comboboxKeyboard';

/**
 * Why a combobox's value wants to change.
 * @experimental
 */
export type ComboboxValueChangeReason =
  | 'item-press'
  | 'input-change'
  | 'clear-press'
  | 'remove-press'
  | 'escape-key'
  | 'reset'
  | 'restore'
  | 'imperative';

/**
 * Why a combobox's text wants to change. Closing the list puts back text nobody chose, with the
 * reason it closed (upstream's, minus the sheet's `back` and `swipe`).
 * @experimental
 */
export type ComboboxQueryChangeReason =
  | 'trigger-press'
  | 'input-change'
  | 'item-press'
  | 'clear-press'
  | 'escape-key'
  | 'close-press'
  | 'outside-press'
  | 'back'
  | 'focus-out'
  | 'window-blur'
  | 'reset'
  | 'anchor-hidden'
  | 'imperative';

/**
 * Why a combobox opened or closed (upstream's, minus the sheet's `back` and `swipe`).
 * @experimental
 */
export type ComboboxOpenChangeReason =
  | 'trigger-press'
  | 'input-change'
  | 'item-press'
  | 'outside-press'
  | 'escape-key'
  /** Android's back gesture. */
  | 'back'
  | 'close-press'
  | 'focus-out'
  | 'window-blur'
  | 'anchor-hidden'
  | 'imperative';

// Every reason an open can close with, so `open()` resolves with one of them.
const COMBOBOX_OPEN_CHANGE_REASONS = {
  'trigger-press': 0,
  'input-change': 0,
  'item-press': 0,
  'outside-press': 0,
  'escape-key': 0,
  back: 0,
  'close-press': 0,
  'focus-out': 0,
  'window-blur': 0,
  'anchor-hidden': 0,
  imperative: 0,
} satisfies Record<ComboboxOpenChangeReason, 0>;

/**
 * The options `combobox` takes. A component takes them as props on its root.
 * @experimental
 */
export interface ComboboxOptions {
  /** Whether several items can be selected. The value is then a list, the list stays open as items toggle, and the input empties after each choice. Defaults to false. */
  multiple?: boolean;
  /** The selected value: one item's value or `null`, or a list with `multiple`. Pass it to control the combobox. */
  value?: string | string[] | null;
  /** The value selected at first, when uncontrolled. A form reset returns to it. */
  defaultValue?: string | string[] | null;
  /** Runs when a user, a form reset or the api wants to change the value. `details.reason` says why, and `details.cancel()` stops it. */
  onValueChange?: (
    value: string | string[] | null,
    details: ChangeDetails<ComboboxValueChangeReason>,
  ) => void;
  /** The input's text, which filters the list. Pass it to control it. Choosing an item sets it to the item's label, or empties it with `multiple`. */
  query?: string;
  /** The input's text at first, when uncontrolled. Defaults to the selected item's label. */
  defaultQuery?: string;
  /** Runs when the input's text wants to change: typing, choosing an item, or closing with text that wasn't chosen. While an input method composes, `details.composing` is `true`; search once it's `false`. */
  onQueryChange?: (query: string, details: TextChangeDetails<ComboboxQueryChangeReason>) => void;
  /** Whether the list is open. Pass it to control it. */
  open?: boolean;
  /** Whether the list starts open, when uncontrolled. Defaults to false. */
  defaultOpen?: boolean;
  /** Runs when the list wants to open or close. `details.reason` says why, and `details.cancel()` stops it. */
  onOpenChange?: (open: boolean, details: ChangeDetails<ComboboxOpenChangeReason>) => void;
  /** Runs once the list has finished opening or closing, after any animation. */
  onOpenChangeComplete?: (open: boolean) => void;
  /** With `multiple`, how many items can be selected. Once reached, the other items are disabled. */
  maxSelected?: number;
  /** The items as data, filtered without rendering every item. */
  items?: ListData;
  /** Items shown instead of `items` while the input is empty, like recent choices. Needs `items`. */
  emptyItems?: ListData;
  /**
   * How typing narrows the list: `"contains"`, `"startsWith"`, `"fuzzy"`, a function of the item
   * and the text, whose numeric result also sorts data items, or `false` to keep every item.
   * Defaults to `"contains"`.
   */
  filter?: SearchFilter;
  /**
   * Whether the first matching item is highlighted while typing, so Enter chooses it. `"always"`
   * also highlights the selected item, or the first, when the list opens. `"selected"` highlights
   * only the selected item when the list opens. Defaults to false.
   */
  autoHighlight?: boolean | 'always' | 'selected';
  /** With `multiple`, whether the input keeps its text after an item is chosen. Defaults to false. */
  keepQuery?: boolean;
  /** What screen readers hear once the Create part's `onCreate` has been pending for a second. An empty string says nothing. Defaults to "Loading". */
  pendingAnnouncement?: string;
  /** Whether text that matches no item becomes the value, when Enter is pressed with nothing highlighted, or, without `multiple`, when the list closes. Defaults to false. */
  allowCustomValue?: boolean;
  /** Whether results are loading or failed, for the status and empty parts. Sets `aria-busy` on the list while loading. Defaults to `"idle"`. */
  status?: AsyncOptionsStatus;
  /** Runs when the highlight moves, with the item's index among the visible items, so a virtualized list can scroll to it. */
  onHighlight?: (value: string | null, details: ListHighlightDetails) => void;
  /** Runs when the highlight or scrolling reaches the last item, so the next page can load. */
  onLoadMore?: () => void;
  /** What screen readers hear after typing pauses, when no `ComboboxStatus` is rendered, and when a value is removed. Return null for nothing. */
  announcement?: (change: ListAnnouncement) => string | null | undefined;
  /** Whether arrow keys wrap from the last item to the first. Defaults to true. */
  loop?: boolean;
  /** Disables the combobox like a native input: it can't be focused or changed, and the value isn't submitted. */
  disabled?: boolean;
  /** Keeps the combobox focusable and its value submitted, but stops changes. */
  readOnly?: boolean;
  /** Blocks form submission until a value is selected, with the browser's own message. */
  required?: boolean;
  /** The name the value submits under. Without one, the combobox submits nothing. */
  name?: string;
  /** The id of a form to belong to, when the combobox isn't inside that form. */
  form?: string;
}

/** @experimental */
export type ComboboxState = OverlayState &
  ListControlState & {
    /** The selected value: one, `null`, or a list with `multiple`. */
    value: string | string[] | null;
    /** @internal The value a form reset returns to. */
    initial: string | string[] | null;
    /** Typed since the last choice, so the list filters. A single combobox shows its value's label without filtering until the user types. */
    dirty: boolean;
    /** @internal Whether the label part is in the page. */
    labeled: boolean;
    /** @internal How the field is named when no label part names it. */
    fieldName: FieldName;
    /** @internal The input sits outside the content, so a trigger beside it can leave the tab order. */
    inlineInput: boolean;
    maxSelected: number | undefined;
    /** Whether the Create part's `onCreate` Promise is running. */
    pending: boolean;
    /** Why the last `onCreate` failed, until the next try. */
    error: unknown;
    /** How many chips fit before the rest collapse into an overflow part, or null for all. */
    visibleChips: number | null;
  };

/**
 * `combobox`'s api.
 * @experimental
 */
export interface ComboboxApi {
  /** Selects a value, as a user would. A disabled or read-only combobox ignores it. Returns false when canceled or nothing changed. */
  setValue(
    value: string | string[] | null,
    reason?: ComboboxValueChangeReason,
    event?: Event,
  ): boolean;
  /** Changes the input's text, which filters the list. Returns false when canceled. */
  setQuery(query: string, reason?: ComboboxQueryChangeReason, event?: Event): boolean;
  /** Opens or closes the list. Returns false when canceled or already so. */
  setOpen(open: boolean, reason?: ComboboxOpenChangeReason, event?: Event): boolean;
  /** Selects nothing and empties the input. */
  clear(event?: Event): void;
  /** Highlights the item with this value in the open list, or none with null. */
  highlight(value: string | null): void;
}

// The create option's key in the highlight. Never a real item's.
const CREATE = '\u0000create';

// The parts that make up the control around the list. Presses on them don't
// dismiss it, and focus moving among them doesn't close it.
const controlSlots = ['control', 'input', 'chips', 'trigger', 'clear', 'label'];

// What an item part registers with: its props, and the group it's in.
type ComboboxItemMeta = {
  value: string;
  label?: string;
  keywords?: string[];
  disabled?: boolean;
  group?: string;
  index?: number;
};

type CreateProps = {
  /** Runs with the input's text when the create option is chosen. Return a Promise to mark the option pending until it settles. */
  onCreate?: (query: string) => unknown;
  /** How many characters the text needs before the option shows. Defaults to 1. */
  minLength?: number;
};

// Whether a handler returned a Promise, which marks its part pending (upstream `kernel/action`).
const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  (typeof value === 'object' || typeof value === 'function') &&
  !!value &&
  'then' in value &&
  typeof value.then === 'function';

const toKey = (value: unknown) => itemKey(value);

// The element as the input it is meant to be, of its own frame, else undefined.
const inputOf = (el: HTMLElement | undefined) =>
  el instanceof viewOf(el).HTMLInputElement ? el : undefined;

// A single combobox's text for its value, on the server too: from the items
// data, the items rendered so far, then the value itself.
function initialQuery(
  options: ComboboxOptions,
  value: unknown,
  rendered?: (key: string) => string | undefined,
) {
  const first = listOf(value)[0];
  if (first === undefined || options.multiple) {
    return '';
  }
  const key = toKey(first);
  return (
    (options.items && flattenData(options.items, toKey).find(entry => entry.key === key)?.label) ??
    rendered?.(key) ??
    (typeof first === 'string' ? first : key)
  );
}

type ComboboxValue = ComboboxState['value'];

// The list control's value, typed for a combobox: its options hold strings (`initialListControlState`).
const emptyValue = (multiple?: boolean): ComboboxValue => (multiple ? [] : null);

// `shapedForMultiple`'s shape for a combobox's string values: a list with `multiple`, else one.
const shapedValue = (multiple: boolean, value: ComboboxValue): ComboboxValue =>
  multiple
    ? Array.isArray(value)
      ? value
      : value === null
        ? []
        : [value]
    : Array.isArray(value)
      ? (value[0] ?? null)
      : value;

function initialComboboxState(options: ComboboxOptions): ComboboxState {
  const base = initialListControlState(options);
  const value =
    options.value !== undefined
      ? options.value
      : (options.defaultValue ?? emptyValue(options.multiple));
  return {
    ...base,
    open: options.open ?? options.defaultOpen ?? false,
    value,
    initial: options.defaultValue ?? emptyValue(options.multiple),
    query: options.query ?? options.defaultQuery ?? initialQuery(options, value),
    dirty: false,
    labeled: false,
    fieldName: null,
    inlineInput: false,
    maxSelected: options.maxSelected,
    pending: false,
    error: undefined,
    visibleChips: null,
  };
}

function syncComboboxState(
  options: ComboboxOptions,
  stored: ComboboxState,
): Partial<ComboboxState> {
  // The list control's value and initial, typed from the options they come from.
  const { value: _value, initial: _initial, ...synced } = syncListControlState(options);
  const multiple = !!options.multiple;
  return {
    ...synced,
    ...(options.defaultValue === undefined ? {} : { initial: options.defaultValue }),
    ...(options.value === undefined ? {} : { value: options.value }),
    // Ours (upstream `deriveFromOptions`): a `multiple` flip keeps the value in its new shape.
    ...(multiple !== stored.multiple && {
      initial: shapedValue(multiple, stored.initial),
      ...(options.value === undefined && { value: shapedValue(multiple, stored.value) }),
    }),
    maxSelected: options.maxSelected,
    // A controlled close clears the highlight in the same pass (upstream `deriveOpen`).
    ...(options.open === false ? { highlighted: null, focusInList: false } : {}),
  };
}

// Says that a value was removed, like a chip, which leaves the screen with no other trace.
function announceRemoved(
  label: string,
  announcement: ((change: ListAnnouncement) => string | null | undefined) | undefined,
) {
  const message = (announcement ?? describeList)({ type: 'removed', label });
  if (message) {
    announce(message);
  }
}

// What a pending part says by default, once it has been pending for a second (upstream `announcePending`).
const DEFAULT_PENDING_ANNOUNCEMENT = 'Loading';
const PENDING_ANNOUNCE_DELAY = 1000;

function comboboxApi(ctx: PrimitiveContext<ComboboxOptions, ComboboxState>) {
  const { store, options } = ctx;
  const presence = trackPresence(ctx);
  // Ours (upstream `elements`): each slot's bound elements.
  const bound = new Map<string, Set<HTMLElement>>();
  const element = (slot: string) => [...(bound.get(slot) ?? [])][0];
  const elementsOf = (slot: string) => [...(bound.get(slot) ?? [])];
  // Ours: the chips in page order, which is value order, since they bind in no set order.
  const chipElements = () =>
    elementsOf('chip').sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1,
    );
  // Chips collapsed into an overflow part can't be reached.
  const visibleChips = () => chipElements().filter(el => !el.hidden);
  let content: HTMLElement | null = null;
  // Ours: each item's latest props, from its part's `bind` and `update`.
  const itemProps = new Map<string, ComboboxItemMeta>();
  // Ours: the create part's latest props.
  let createProps: CreateProps = {};

  // A choice is setting the value, and sets the text itself with its own reason.
  let committing = false;
  // The highlight to place once the list has mounted, after an arrow key opened it.
  let pendingHighlight: 'first' | 'last' | null = null;
  // The highlight `autoHighlight` placed last, until anything else moves it.
  let placed: string | null = null;
  let settling = false;
  // Counts closes, so an onCreate Promise that settles after the list closed
  // doesn't close it again once it's reopened.
  let session = 0;
  // The value deleting the text emptied while the list is open, which Escape brings back.
  let clearedValue: { value: unknown } | null = null;
  // Ours: why the list is closing, for the clean-up the open subscriber runs.
  let closing: ComboboxOpenChangeReason | null = null;

  const inputElement = () => inputOf(element('input'));
  // The list aligns with the whole box around the input when there is one, as Ark's positioner does.
  const anchorElement = () => element('control') ?? element('chips') ?? inputElement();
  const contentElement = () => content ?? undefined;
  const editable = () => {
    const state = store.get();
    return !isDisabled(state) && !state.readOnly;
  };

  // Whether the list showed `emptyItems` when a composition began. Composing
  // over a value's label filters by nothing, but the list keeps its items.
  let emptyBeforeComposition = false;

  // A single combobox showing its value's label shows every item until the user
  // types, and `emptyItems` show while the input is empty, not while it shows the label.
  const listView = () => {
    const { query, dirty, multiple, composingFrom } = store.get();
    return {
      query: composingFrom ?? (multiple || dirty ? query : ''),
      empty: composingFrom === null ? !query.trim() : emptyBeforeComposition,
    };
  };
  // The input's text goes back as the list closes, but the list keeps what it
  // showed until its exit animation ends. The listing first reads it as `open`
  // turns false, before the close puts the text back.
  let exitView: ReturnType<typeof listView> | null = null;
  let choiceView: ReturnType<typeof listView> | null = null;
  const shownView = () => {
    const { open, mounted } = store.get();
    if (open || !mounted) {
      exitView = null;
      return listView();
    }
    exitView ??= choiceView ?? listView();
    return exitView;
  };
  const filterQuery = () => shownView().query;

  const listControl = createListControl<ComboboxOptions, ComboboxState, ComboboxValueChangeReason>(
    ctx,
    {
      focus: () => (store.get().focusInList ? 'real' : 'virtual'),
      showEmpty: () => shownView().empty,
      // Ours: `'fuzzy'` is the fuzzy scorer, as in `autocompleteCore`.
      filter: () => {
        const filter = options().filter ?? 'contains';
        return filter === 'fuzzy' ? fuzzyFilter : filter;
      },
      query: filterQuery,
      contentElement,
      element,
      blocked: (entry, selection) => {
        const { multiple, maxSelected } = store.get();
        return (
          !entry.pinned &&
          multiple &&
          maxSelected !== undefined &&
          selection.values().length >= maxSelected &&
          !selection.isSelected(entry.key, entry.value)
        );
      },
      skip: key => key.startsWith('\u0000'),
    },
  );
  const { change, listbox, selection } = listControl;
  const setValue = listControl.setValue;
  // The icons of items, for the value icon (upstream's `comboboxItemIcons` feature).
  const icons = createItemIcons(store);
  // How many values may be selected, for select-all.
  const limit = () => (store.get().multiple ? store.get().maxSelected : undefined);

  const maxReached = () => {
    const { multiple, maxSelected } = store.get();
    return multiple && maxSelected !== undefined && selection.values().length >= maxSelected;
  };
  keepListing(ctx, listbox, {
    entry: (key, value) => (selection.isSelected(key, value) ? 's' : maxReached() ? 'f' : ''),
    selectedKeys: () => (maxReached() ? undefined : selection.keys()),
    inputs: () => [store.get().value, store.get().multiple, store.get().maxSelected],
  });

  // A touch press on the list, whose field may blur before the tap's click (2b8c1074).
  const touchPress = createTouchPress();
  function ownsElement(target: Node) {
    return controlSlots.some(slot => elementsOf(slot).some(el => el.contains(target)));
  }

  // Ours (upstream `createPopup`): opens or closes through `onOpenChange`.
  const setOpen = (
    open: boolean,
    reason: ComboboxOpenChangeReason = 'imperative',
    event?: Event,
  ): boolean => {
    if (open === store.get().open) {
      return false;
    }
    if (open) {
      if (!editable()) {
        return false;
      }
      // A touch screen reader's tap on a trigger moves real focus into the list,
      // since it ignores aria-activedescendant. A tap on the input is for typing.
      store.set({ focusInList: opensIntoList(event) && event?.target !== inputElement() });
      return change('open', true, { reason, event });
    }
    // Unless focus left, or a screen reader moved it into the list, which hands it back to the input.
    const inList = store.get().focusInList && !!contentElement()?.contains(document.activeElement);
    closing = reason;
    let done: boolean;
    try {
      done = change('open', false, { reason, event });
    } finally {
      closing = null;
    }
    const input = inputElement();
    if (done && inList && input && !store.get().open) {
      restoreFocus(input);
    }
    return done;
  };
  const show = (event?: Event, reason?: ComboboxOpenChangeReason) =>
    setOpen(true, reason ?? (event ? 'trigger-press' : 'imperative'), event);
  const hide = (reason: ComboboxOpenChangeReason, event?: Event) => setOpen(false, reason, event);

  // The open state's side effects: the content mounts as it opens, and a close
  // drops the highlight and puts back text nobody chose (upstream `onOpenChange`).
  let wasOpen = store.get().open;
  store.subscribe(() => {
    const state = store.get();
    if (state.open === wasOpen) {
      return;
    }
    wasOpen = state.open;
    if (wasOpen) {
      if (!state.mounted) {
        store.set({ mounted: true });
      }
      return;
    }
    // Ours: the listing reads lazily, so the view the list exits on is frozen here,
    // before `revertQuery` puts the text back.
    shownView();
    session++;
    pendingHighlight = placed = null;
    store.set({ highlighted: null, focusInList: false });
    if (closing) {
      revertQuery(closing);
    }
  });

  function setQuery(
    query: string,
    {
      reason = 'imperative',
      event,
      dirty = false,
      composing = false,
    }: {
      reason?: ComboboxQueryChangeReason;
      event?: Event;
      dirty?: boolean;
      composing?: boolean;
    } = {},
  ) {
    store.set({ dirty });
    return change('query', query, { reason, event, composing });
  }

  // Sets the value for a choice. The caller sets the text, so the value
  // subscriber below doesn't put the label in with `imperative`.
  function commit(value: unknown, reason: ComboboxValueChangeReason, event?: Event) {
    committing = true;
    try {
      return setValue(value, reason, event);
    } finally {
      committing = false;
    }
  }

  function selectedLabel() {
    const value = selection.values()[0];
    return value === undefined ? '' : selection.labelOf(value);
  }

  // Text nobody chose becomes the value, with `allowCustomValue`.
  function commitCustom(reason: ComboboxQueryChangeReason, event?: Event) {
    const query = store.get().query.trim();
    if (!query) {
      return false;
    }
    listbox.remember(toKey(query), query, query);
    if (store.get().multiple) {
      if (!selection.isSelected(toKey(query), query) && !maxReached()) {
        setValue([...selection.values(), query], 'input-change', event);
      }
      if (!options().keepQuery) {
        setQuery('', { reason, event });
      }
      return true;
    }
    if (commit(query, 'input-change', event)) {
      store.set({ dirty: false });
    } else {
      setQuery(selectedLabel(), { reason, event });
    }
    return true;
  }

  // Closing with text nobody chose puts the input back: the value's label, or
  // nothing. With `allowCustomValue`, a single combobox keeps the text as its value.
  function revertQuery(reason: ComboboxOpenChangeReason) {
    const cleared = clearedValue;
    clearedValue = null;
    const { dirty, multiple } = store.get();
    if (!multiple && dirty && options().allowCustomValue && commitCustom(reason)) {
      return;
    }
    if (multiple) {
      if (!options().keepQuery && store.get().query) {
        setQuery('', { reason });
      }
      return;
    }
    if (!dirty) {
      return;
    }
    if (cleared && reason === 'escape-key' && !selection.values().length) {
      commit(cleared.value, 'escape-key');
    }
    setQuery(selectedLabel(), { reason });
  }

  // What `autoHighlight` highlights: the first match while there's text, an
  // item over a create option, and without text the selected item, or with
  // "always" the first. Undefined when it highlights nothing of its own.
  function autoTarget() {
    const mode = options().autoHighlight;
    const list = listbox.entries().filter(entry => !isSelectAll(entry.key) && !entry.disabled);
    const items = list.filter(entry => !entry.pinned);
    if (filterQuery()) {
      return mode ? ((items[0] ?? list[0])?.key ?? null) : undefined;
    }
    if (mode !== 'always' && mode !== 'selected') {
      return undefined;
    }
    const selected = items.find(entry => selection.isSelected(entry.key, entry.value));
    if (mode === 'selected') {
      return selected?.key;
    }
    return (selected ?? items[0])?.key ?? null;
  }

  // After the text or the list changed. A highlight the user moved stays while
  // its item is there, like through more items loading at the end, and one
  // `autoHighlight` placed follows the list, like async results arriving.
  function settleHighlight(fresh = true) {
    const current = store.get().highlighted;
    const kept = current !== null && listbox.entries().some(entry => entry.key === current);
    const target = autoTarget();
    const follows = target !== undefined && (fresh || !kept || current === placed);
    const next = follows ? target : kept ? current : null;
    settling = true;
    try {
      if (next !== current) {
        listbox.highlight(next);
      }
    } finally {
      settling = false;
    }
    if (follows) {
      placed = target;
    }
  }

  function choose(key: string, event?: Event) {
    if (key === CREATE) {
      return create(event);
    }
    // Ours (upstream's `comboboxSelectAll` hook): every matching item, or none once all are.
    if (isSelectAll(key)) {
      const value = editable()
        ? toggledAll({ listbox, internal: { selection, limit } }, key)
        : undefined;
      if (value) {
        setValue(value, 'item-press', event);
      }
      return;
    }
    const entry = listbox.find(key);
    const state = store.get();
    if (!entry || listbox.disabled(entry) || !editable()) {
      return;
    }
    listbox.remember(key, entry.label, entry.value);
    if (state.multiple) {
      // A canceled choice leaves the text, which is what the user is filtering with.
      if (!setValue(selection.toggled(key, entry.value), 'item-press', event)) {
        return;
      }
      if (!options().keepQuery && state.query) {
        setQuery('', { reason: 'item-press', event });
      } else {
        store.set({ dirty: false });
      }
      return;
    }
    // The label goes in while the list is still open, so it closes on the view from before.
    choiceView = listView();
    try {
      const chosen = commit(entry.value, 'item-press', event);
      setQuery(chosen ? entry.label : selectedLabel(), { reason: 'item-press', event });
      hide('item-press', event);
    } finally {
      choiceView = null;
    }
  }

  function remove(value: unknown, event?: Event) {
    if (!editable()) {
      return;
    }
    // A chip leaves no trace on screen, so screen readers hear it went.
    if (setValue(selection.without(toKey(value)), 'remove-press', event)) {
      announceRemoved(selection.labelOf(value), options().announcement);
    }
  }

  // The item among `candidates` whose label is the text, ignoring case and accents.
  function itemLabelled(query: string, candidates: ListEntry[]) {
    const needle = normalize(query);
    return candidates.find(entry => !entry.pinned && normalize(entry.label) === needle);
  }

  // The user typed: the text filters, the list opens, and an emptied single combobox selects nothing.
  // Text typed before the script ran, in an input that already lost focus,
  // settles as a blur would instead of opening the list.
  function typed(text: string, event?: Event, focused = true) {
    const state = store.get();
    if (!editable()) {
      return;
    }
    const input = inputElement();
    if (store.get().composingFrom === null) {
      emptyBeforeComposition = !store.get().query.trim();
    }
    const composing = composingInput(store, event, () => listView().query);
    if (
      !setQuery(text, { reason: 'input-change', event, dirty: true, composing }) &&
      input &&
      input.value !== store.get().query
    ) {
      // Canceled: the input shows the text it had.
      input.value = store.get().query;
    }
    const selected = selection.values()[0];
    // An input in the popup searches instead of showing the value.
    const searches = !!input && !!contentElement()?.contains(input);
    if (
      !state.multiple &&
      !searches &&
      text === '' &&
      selected !== undefined &&
      setValue(null, 'input-change', event)
    ) {
      clearedValue = { value: selected };
    }
    if (!focused) {
      revertQuery('focus-out');
    } else if (!store.get().open) {
      // Items that mount with the list get the first highlight once they have.
      if (options().autoHighlight && text) {
        pendingHighlight = 'first';
      }
      show(event, 'input-change');
    }
    settleHighlight();
  }

  // The create option: shown while the text names no item.
  function createShown(state: ComboboxState, props: CreateProps = createProps) {
    const query = state.query.trim();
    if (isDisabled(state) || state.readOnly) {
      return false;
    }
    if (query.length < Math.max(1, props.minLength ?? 1)) {
      return false;
    }
    if (!state.multiple && !state.dirty) {
      return false;
    }
    return !itemLabelled(query, listbox.dataItems() ?? listbox.entries());
  }

  function create(event?: Event) {
    const state = store.get();
    if (state.pending || !createShown(state)) {
      return;
    }
    const started = session;
    const result = createProps.onCreate?.(state.query.trim());
    const done = () => {
      if (!store.get().multiple) {
        if (started === session) {
          hide('item-press', event);
        }
      } else if (!options().keepQuery && store.get().query === state.query) {
        setQuery('', { reason: 'item-press', event });
      }
    };
    if (!isPromise(result)) {
      store.set({ error: undefined });
      return done();
    }
    store.set({ pending: true, error: undefined });
    result.then(
      () => {
        store.set({ pending: false });
        done();
      },
      error => store.set({ pending: false, error }),
    );
  }

  // Upstream `announcePending`: a create that has been pending for a second says so.
  ctx.onConnect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wasPending = false;
    const unsubscribe = store.subscribe(() => {
      const { pending } = store.get();
      if (pending === wasPending) {
        return;
      }
      wasPending = pending;
      clearTimeout(timer);
      if (pending) {
        timer = setTimeout(() => {
          const text = options().pendingAnnouncement ?? DEFAULT_PENDING_ANNOUNCEMENT;
          if (wasPending && text) {
            announce(text);
          }
        }, PENDING_ANNOUNCE_DELAY);
      }
    });
    return () => {
      wasPending = false;
      clearTimeout(timer);
      unsubscribe();
    };
  });

  const keyboard = createComboboxKeyboard({
    store,
    listbox,
    selection,
    show: event => show(event),
    hide,
    choose,
    create,
    remove,
    itemLabelled,
    commitCustom,
    hasCreate: () => elementsOf('create').length > 0,
    focusInput: () => {
      store.set({ focusInList: false });
      inputElement()?.focus({ preventScroll: true });
    },
    allowCustomValue: () => !!options().allowCustomValue,
    chips: visibleChips,
    inputElement,
    highlightOnOpen: target => {
      pendingHighlight = target;
    },
  });

  ctx.onConnect(() =>
    announceResults({
      store,
      query: filterQuery,
      count: () => listbox.count(),
      loading: () => store.get().status === 'loading',
      shown: () => store.get().open,
      silent: () => elementsOf('status').length > 0,
      empty: () => elementsOf('empty').length > 0,
      announcement: () => options().announcement,
    }),
  );

  // Where focus goes once the list opens: it stays in the input, unless a
  // screen reader's tap moved it into the list, to the selected item or the first.
  function initialFocus() {
    const target = pendingHighlight;
    pendingHighlight = null;
    if (!store.get().focusInList) {
      const mode = options().autoHighlight;
      if (mode === 'always' || (mode === 'selected' && autoTarget() !== undefined)) {
        settleHighlight(false);
      } else if (target === 'first' && options().autoHighlight && filterQuery()) {
        settleHighlight();
      } else if (target) {
        listbox.move(target);
      }
      return;
    }
    const list = listbox.entries().filter(entry => !entry.pinned && !entry.disabled);
    const item = list.find(entry => selection.isSelected(entry.key, entry.value)) ?? list[0];
    if (!item) {
      contentElement()?.focus({ preventScroll: true });
      return;
    }
    listbox.highlight(item.key, { focus: false });
    (listbox.element(item.key) ?? contentElement())?.focus({ preventScroll: true });
  }

  // A form reset puts the default value back, and its label in the input.
  function reset(event?: Event) {
    // Ours (upstream `keepsValueOnReset`): a controlled value stays the owner's.
    if (options().value !== undefined) {
      return;
    }
    const initial = store.get().initial;
    setValue(initial, 'reset', event);
    const first = listOf(initial)[0];
    setQuery(store.get().multiple || first === undefined ? '' : selection.labelOf(first), {
      reason: 'reset',
      event,
    });
  }

  // A label that arrives after the value, like from items that mount later or
  // load from a request, replaces the raw value an uncontrolled input showed.
  // New items, like ones a request loads or that rename the value, put its label in place of the
  // raw value or the old label (from `before`, the items it replaced) the input showed.
  function showArrivedLabel(before?: ComboboxState['items']) {
    const { value, multiple, dirty, query } = store.get();
    const first = listOf(value)[0];
    if (multiple || dirty || first === undefined || options().query !== undefined) {
      return;
    }
    const label = selection.labelOf(first);
    if (
      label !== query &&
      (query === toKey(first) ||
        (before !== undefined && query === initialQuery({ ...options(), items: before }, first)))
    ) {
      store.set({ query: label });
    }
  }

  let highlighted = store.get().highlighted;
  store.subscribe(() => {
    if (store.get().highlighted === highlighted) {
      return;
    }
    highlighted = store.get().highlighted;
    if (!settling) {
      placed = null;
    }
  });

  // Turned on after typing, `autoHighlight` highlights the best match once
  // the options are handed over.
  let autoMode = options().autoHighlight;
  ctx.onConnect(() =>
    ctx.onOptions(() => {
      const next = options().autoHighlight;
      if (next === autoMode) {
        return;
      }
      autoMode = next;
      queueMicrotask(() => {
        if (store.get().open) {
          settleHighlight(false);
        }
      });
    }),
  );

  let listed = {
    items: store.get().items,
    mounts: store.get().mounts,
    query: store.get().query,
  };
  store.subscribe(() => {
    const { items, mounts, query } = store.get();
    if (items === listed.items && mounts === listed.mounts && query === listed.query) {
      return;
    }
    const before = listed.items;
    listed = { items, mounts, query };
    // Items that load after the value or rename it (upstream `deriveFromOptions`).
    if (items !== before) {
      showArrivedLabel(before);
    }
    // After the options that brought the items or a controlled query are
    // handed over, so the highlight isn't written beside them.
    queueMicrotask(() => {
      if (store.get().open) {
        settleHighlight(false);
      }
    });
  });

  // A value set from outside, like the api or a controlled prop, shows its
  // label in a single combobox's input, unless the user is typing.
  let previousValue = store.get().value;
  let previousLabels = store.get().labels;
  store.subscribe(() => {
    const { value, multiple, dirty, labels } = store.get();
    if (labels !== previousLabels) {
      previousLabels = labels;
      showArrivedLabel();
    }
    if (value === previousValue) {
      return;
    }
    previousValue = value;
    if (multiple || dirty || committing) {
      return;
    }
    const first = listOf(value)[0];
    const label = first === undefined ? '' : selection.labelOf(first);
    if (store.get().query === label) {
      return;
    }
    // A restore's late items show their label as quietly as the restore itself.
    if (selection.isFilling() && options().query === undefined) {
      store.set({ query: label, dirty: false });
    } else {
      setQuery(label, { reason: 'imperative' });
    }
  });

  // The pointer highlights what it moves onto. Touch never does, since a finger scrolling past isn't choosing.
  function hover(key: string, event: PointerEvent) {
    if (event.pointerType === 'touch' || !store.get().open || listbox.isItemDisabled(key)) {
      return;
    }
    if (store.get().highlighted !== key) {
      listbox.highlight(key, { event });
    }
  }

  // Ours: the id the input's aria-activedescendant names, through the slot id builder.
  function activeDescendant(view: { id: (slot: string, key?: string) => string }) {
    const state = store.get();
    const { highlighted } = state;
    if (!state.open || state.focusInList || highlighted === null) {
      return undefined;
    }
    if (!listbox.element(highlighted)?.isConnected) {
      return undefined;
    }
    if (isSelectAll(highlighted)) {
      return selectAllId(view.id, highlighted);
    }
    return highlighted === CREATE ? view.id('create') : view.id('item', highlighted);
  }

  return {
    listbox,
    setValue: (
      value: string | string[] | null,
      reason: ComboboxValueChangeReason = 'imperative',
      event?: Event,
    ) => !Object.is(value, store.get().value) && setValue(value, reason, event),
    setQuery: (query: string, reason: ComboboxQueryChangeReason = 'imperative', event?: Event) => {
      const changed = setQuery(query, { reason, event, dirty: true });
      settleHighlight();
      return changed;
    },
    setOpen,
    ...overlayOpen<ComboboxOpenChangeReason>(ctx, setOpen, COMBOBOX_OPEN_CHANGE_REASONS),
    clear: (event?: Event) => {
      if (!editable()) {
        return;
      }
      const reason = event ? 'clear-press' : 'imperative';
      const selected = listOf(store.get().value).length > 0;
      // A canceled change keeps the value, and the input keeps its label.
      if (selected && !setValue(selection.empty(), reason, event)) {
        return;
      }
      clearedValue = null;
      setQuery('', { reason, event });
    },
    highlight: (value: string | null) => {
      if (store.get().open) {
        highlightFromCode(listbox, value === null ? null : toKey(value), store.get().highlighted);
      }
    },
    /** @internal Used by slots and adapters. */
    internal: {
      ...listControl.internal,
      // Read by the agent bridge, which takes text that isn't an item only with it.
      allowCustomValue: () => !!options().allowCustomValue,
      show,
      hide,
      choose,
      remove,
      create,
      createShown,
      setQuery,
      itemLabelled,
      maxReached,
      typed,
      reset,
      session: () => session,
      highlightOnOpen: (target: 'first' | 'last') => {
        pendingHighlight = target;
      },
      onCompositionEnd: (input: HTMLInputElement, event: Event) => {
        const text = input.value;
        if (text === store.get().query) {
          endComposition(
            store,
            (_key, value, details, force) => change('query', value, details, force),
            'query',
            text,
            event,
          );
          settleHighlight();
        } else {
          typed(text, event);
        }
      },
      onInputKeyDown: keyboard.onInputKeyDown,
      onListKeyDown: keyboard.onListKeyDown,
      hover,
      icons,
      limit,
      matchQuery: filterQuery,
      ownsElement,
      touchPress,
      inputElement,
      keyOf: toKey,
      chipsElement: () => element('chips'),
      chipElements,
      visibleChips,
      setVisibleChips: (count: number | null) => {
        if (store.get().visibleChips !== count) {
          store.set({ visibleChips: count });
        }
      },
      contentElement,
      anchorElement,
      filterQuery,
      activeDescendant,
      labelOf: selection.labelOf,
      itemProps: (key: string) => itemProps.get(key),
      setItemProps: (key: string, props: ComboboxItemMeta) => {
        itemProps.set(key, props);
      },
      forgetItem: (key: string) => {
        itemProps.delete(key);
      },
      setCreateProps: (props: CreateProps) => {
        createProps = props;
      },
      // Ours (upstream `elements`): a part's element while it's bound.
      bindElement(slot: string, el: HTMLElement) {
        let set = bound.get(slot);
        if (!set) {
          set = new Set();
          bound.set(slot, set);
        }
        set.add(el);
        return () => {
          bound.get(slot)?.delete(el);
        };
      },
      // A disabled `<fieldset>` around the input disables it.
      bindFieldset(el: HTMLElement) {
        const unwatch = watchFieldsets(el, formDisabled => store.set({ formDisabled }));
        return () => {
          unwatch();
          store.set({ formDisabled: false });
        };
      },
      bindContent(el: HTMLElement, parent: () => Layer | null = () => null) {
        presence.see(el);
        content = el;
        const untouch = bindTouchPress(el, touchPress);
        const stop = whileOpen(store, () => {
          const anchor = anchorElement();
          const unposition = anchor
            ? autoPosition(anchor, el, { placement: 'bottom-start', gutter: 4 })
            : () => undefined;
          const layer = pushLayer({
            preset: 'popover',
            owner: 'combobox',
            element: el,
            // The overlay it renders in, like a popover around the field (`useLayerParent`).
            parent,
            inside: () =>
              [...bound.entries()].flatMap(([slot, set]) =>
                controlSlots.includes(slot) ? [...set] : [],
              ),
            onDismiss: (reason: LayerDismissReason, event?: Event) =>
              hide(dismissed(reason), event),
          });
          const unloading = listControl.loadMore.bind(el);
          // Items bind in the same commit as the content. A microtask later, an
          // empty list is really empty, and an arrow key that opened the list highlights now.
          let active = true;
          queueMicrotask(() => {
            if (!active) return;
            store.set({ settled: true });
            initialFocus();
          });
          return () => {
            active = false;
            unloading();
            layer.remove();
            unposition();
            store.set({ settled: false });
          };
        });
        return () => {
          stop();
          stopExit(el);
          untouch();
          if (content === el) content = null;
        };
      },
    },
  };
}

// Our layers' dismissals as upstream's reasons: only a parent's close has none of its own.
const dismissed = (reason: LayerDismissReason) =>
  reason === 'parent-close' ? 'imperative' : reason;

/**
 * The api with the listbox engine and the slots' helpers (R351).
 * @internal
 */
export type ComboboxInternals = ComboboxApi & ReturnType<typeof comboboxApi>;

// The data list the content shows while there are no items, one array so its identity never changes.
const NO_ITEMS: ListData = [];

type Api = ComboboxInternals;
type State = ComboboxState;

// Upstream `pressKeepsFocus`: a press takes no focus, so typing goes on in the input.
// Firefox moves focus on mousedown even when pointerdown was canceled, so both are held.
const keepFocus = (event: Event) => event.preventDefault();
const bindElement = (slot: string) => (el: HTMLElement, ctx: { api: Api }) =>
  ctx.api.internal.bindElement(slot, el);

// Inputs a native label just passed a click on to, for this task.
const labelClicked = new WeakSet<Element>();

function itemState(key: string, props: ComboboxItemMeta, api: Api, state: State) {
  const selected = api.internal.selection.isSelected(key, props.value);
  const maxReached = !selected && api.internal.maxReached();
  return {
    highlighted: state.highlighted === key,
    selected,
    disabled: !!props.disabled || maxReached,
    maxReached,
  };
}

// Whether a chip collapsed into the overflow part: it's past the ones that fit.
function collapsed(state: State, api: Api, value: string) {
  if (state.visibleChips === null) {
    return false;
  }
  return api.internal.selection.keys().indexOf(api.internal.keyOf(value)) >= state.visibleChips;
}

// The chips that don't fit. Ours: no memo, since no renderer reads a slot's state by identity.
function overflowState(state: State, api: Api) {
  const all = api.internal.selection.labels();
  const labels = state.visibleChips === null ? [] : all.slice(state.visibleChips);
  return { count: labels.length, labels };
}

const contentState = (state: State, view: { api: Api }) => ({
  open: state.open,
  multiple: state.multiple,
  status: state.status,
  items: view.api.listbox.visibleData()?.list ?? NO_ITEMS,
});

/**
 * Combobox (APG combobox with list autocomplete): a text input that filters a list of options
 * and holds the chosen one. Focus stays in the input while the arrows move a highlight named by
 * `aria-activedescendant`; Enter or a press chooses the highlighted item, and the input shows its
 * label. Closing with text nobody chose puts the value's label back, unless `allowCustomValue`.
 * @experimental
 */
export const combobox = definePrimitive({
  name: 'combobox',
  state: initialComboboxState,
  sync: syncComboboxState,
  controlled: ['open', 'value', 'query'],
  options: {
    value: 'value',
    query: 'string',
    open: 'boolean',
    onOpenChangeComplete: 'callback',
    multiple: 'boolean',
    maxSelected: 'number',
    pendingAnnouncement: 'string',
    items: 'value',
    emptyItems: 'value',
    filter: 'value',
    autoHighlight: 'value',
    keepQuery: 'boolean',
    allowCustomValue: 'boolean',
    status: 'string',
    onHighlight: 'callback',
    onLoadMore: 'callback',
    announcement: 'action',
    loop: 'boolean',
    disabled: 'boolean',
    readOnly: 'boolean',
    required: 'boolean',
    name: 'string',
    form: 'string',
  },
  api: (ctx: PrimitiveContext<ComboboxOptions, ComboboxState>): ComboboxInternals =>
    comboboxApi(ctx),
  agent: {
    actions: {
      setValue: (api, value: string | string[] | null) => api.setValue(value),
      setOpen: (api, open: boolean) => api.setOpen(open),
      setQuery: (api, query: string) => api.setQuery(query),
      clear: api => api.clear(),
    },
    closed: true,
  },
  slots: {
    root: {
      attrs: state => ({ ...formAttrs(state), 'data-state': state.open ? 'open' : 'closed' }),
    },
    label: {
      attrs: (state, view) => ({
        id: view.id('label'),
        htmlFor: view.id('input'),
        ...formAttrs(state),
      }),
      // A label that isn't a native one for the input focuses it all the same.
      press: ({ api, el }) => {
        if (el instanceof HTMLLabelElement && el.control) {
          return;
        }
        api.internal.inputElement()?.focus();
      },
      bind: (el, ctx) => {
        const unflag = flagWhileBound(ctx.store, 'labeled');
        const unbind = bindElement('label')(el, ctx);
        return () => {
          unflag();
          unbind();
        };
      },
    },
    // The box around the input, its buttons and chips (Ark's `Control`): no role, the root's states.
    control: {
      attrs: state => ({ ...formAttrs(state), 'data-state': state.open ? 'open' : 'closed' }),
      bind: bindElement('control'),
    },
    input: {
      role: 'combobox',
      focus: 'native',
      state: inputState,
      attrs: (state, view) => {
        const active = view.api.internal.activeDescendant(view);
        return {
          id: view.id('input'),
          type: 'text',
          autoComplete: 'off',
          autoCapitalize: 'none',
          spellCheck: 'false',
          'aria-autocomplete': 'list',
          'aria-expanded': String(state.open),
          'aria-controls': state.mounted ? listId(state, view.id) : undefined,
          'aria-labelledby': state.labeled ? view.id('label') : undefined,
          'aria-required': state.required ? 'true' : undefined,
          'aria-activedescendant': active,
          readOnly: state.readOnly || undefined,
          disabled: isDisabled(state) || undefined,
          'data-state': state.open ? 'open' : 'closed',
          ...formAttrs(state),
        };
      },
      on: {
        input: (event, { api, el }) => {
          const input = inputOf(el);
          if (input) api.internal.typed(input.value, event);
        },
        // Browsers differ on whether an `input` follows the end of a composition.
        compositionend: (event, { api, el }) => {
          const input = inputOf(el);
          if (input) api.internal.onCompositionEnd(input, event);
        },
        keydown: (event, { api }) => {
          api.internal.onInputKeyDown(event);
          // Escape closes the list before the field's ancestors hear the key (UI SDK f29cbc41).
          const list = api.internal.contentElement();
          if (list) escapeLayer(list, event);
        },
        focusout: leaveField,
      },
      press: ({ api, el, store }, event) => {
        if (store.get().open || (el && labelClicked.has(el))) {
          return;
        }
        api.internal.show(event, 'trigger-press');
      },
      bind: (el, ctx) => {
        const { api, store, id } = ctx;
        const input = inputOf(el);
        bindPageLocale(el, pageLocale => store.set({ pageLocale }));
        const offFieldName = bindFieldName(el, store, id('label'));
        // The DOM property, since an input's value attribute stops applying once someone types.
        // Only a query that changed: text on its way into the store is ahead of it, and writing
        // the old text back moves the caret to the end.
        let shown: string | undefined;
        const write = () => {
          const { query } = store.get();
          if (query === shown) {
            return;
          }
          shown = query;
          if (input && input.value !== query) {
            input.value = query;
          }
        };
        write();
        const off = store.subscribe(write);
        // Inside the content, like in a popup a button opens, the input can't open the list itself.
        let active = true;
        queueMicrotask(() => {
          if (active && !api.internal.contentElement()?.contains(el)) {
            store.set({ inlineInput: true });
          }
        });
        // A native label's click reaches the input as a click of its own, which only focuses, like a select.
        const doc = el.ownerDocument;
        const onClick = (event: Event) => {
          const [target] = event.composedPath();
          if (
            target !== el &&
            target instanceof viewOf(el).Element &&
            target.closest('label')?.control === el
          ) {
            labelClicked.add(el);
            setTimeout(() => labelClicked.delete(el));
          }
        };
        doc.addEventListener('click', onClick, { capture: true });
        // A form reset puts the default value back.
        const onReset = (event: Event) => {
          if (event.target !== input?.form) {
            return;
          }
          afterReset(event, () => api.internal.reset(event));
        };
        doc.addEventListener('reset', onReset, { capture: true });
        const cleanups = [
          bindElement('input')(el, ctx),
          api.internal.bindFieldset(el),
          offFieldName,
        ];
        return () => {
          active = false;
          off();
          doc.removeEventListener('click', onClick, { capture: true });
          doc.removeEventListener('reset', onReset, { capture: true });
          if (store.get().inlineInput) {
            store.set({ inlineInput: false });
          }
          for (const cleanup of cleanups) cleanup();
        };
      },
    },
    // A button that opens and closes the list. Out of the tab order beside an
    // input, since the input already does it, and in it when the input is in the popup.
    trigger: {
      state: inputState,
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: state.inlineInput ? -1 : undefined,
        'aria-expanded': String(state.open),
        'aria-controls': state.mounted ? listId(state, view.id) : undefined,
        disabled: isDisabled(state) || undefined,
        'data-state': state.open ? 'open' : 'closed',
        ...formAttrs(state),
      }),
      typeOnButtonHost: true,
      on: {
        pointerdown: keepFocus,
        mousedown: keepFocus,
        keydown: (event, { api, store }) => {
          const { key } = event;
          if (store.get().open || (key !== 'ArrowDown' && key !== 'ArrowUp')) {
            return;
          }
          event.preventDefault();
          api.internal.highlightOnOpen(key === 'ArrowUp' ? 'last' : 'first');
          api.internal.show(event);
        },
      },
      press: ({ api, store }, event) => {
        api.internal.inputElement()?.focus({ preventScroll: true });
        if (store.get().open) {
          api.internal.hide('trigger-press', event);
        } else {
          api.internal.show(event, 'trigger-press');
        }
      },
      // A field around the combobox takes the trigger as its control unless the input sits beside
      // it, which the input says a microtask after binding (UI SDK 6eb12cca; ours: `inlineInput`,
      // with no sheet to move the input, and two microtasks for `afterBind`, so the input's comes
      // first).
      bind: (el, ctx) => {
        const { store } = ctx;
        let bound = true;
        let settled = false;
        let release: (() => void) | undefined = closeToFields(el);
        const sync = () => {
          if (!bound) return;
          if (store.get().inlineInput) {
            release ??= closeToFields(el);
          } else if (settled) {
            release?.();
            release = undefined;
          }
        };
        queueMicrotask(() =>
          queueMicrotask(() => {
            settled = true;
            sync();
          }),
        );
        const off = store.subscribe(sync);
        const unbind = bindElement('trigger')(el, ctx);
        return () => {
          bound = false;
          off();
          release?.();
          unbind();
        };
      },
    },
    // A button that selects nothing and empties the input. Shown while there's something to clear.
    clear: {
      props: slotProps<{ keepMounted?: boolean }>({ keepMounted: true }),
      present: (state, view) =>
        !!view.props.keepMounted ||
        ((listOf(state.value).length > 0 || state.query !== '') && !isLocked(state)),
      state: state => ({ disabled: isLocked(state) }),
      attrs: state => ({
        type: 'button',
        tabIndex: -1,
        disabled: isDisabled(state) || undefined,
        'data-disabled': isLocked(state) ? '' : undefined,
      }),
      typeOnButtonHost: true,
      on: { pointerdown: keepFocus, mousedown: keepFocus },
      press: ({ api }, event) => {
        api.clear(event);
        api.internal.inputElement()?.focus({ preventScroll: true });
      },
      bind: bindElement('clear'),
    },
    // The popup the list opens in. It's the listbox itself until a list part
    // renders inside it, next to a status.
    content: {
      present: state => state.open || state.mounted,
      state: contentState,
      attrs: (state, view) => ({
        id: view.id('content'),
        role: state.listed ? 'presentation' : 'listbox',
        ...(state.listed ? { 'aria-labelledby': undefined } : listName(state, view.id)),
        'aria-multiselectable': !state.listed && state.multiple ? 'true' : undefined,
        'aria-busy': !state.listed && state.status === 'loading' ? 'true' : undefined,
        'data-state': state.open ? 'open' : 'closed',
      }),
      on: {
        pointerdown: keepFocus,
        mousedown: keepFocus,
        keydown: (event, { api, el }) => {
          api.internal.onListKeyDown(event);
          escapeLayer(el, event);
        },
      },
      props: slotProps<ContentProps>({ parentLayer: true }),
      // A field around the combobox doesn't reach into its popup: an input there searches the list
      // (UI SDK 0129097e; no sheet moves the input beside the trigger in, so nothing is let through).
      bind: (el, ctx) => {
        const unbind = ctx.api.internal.bindContent(el, () => ctx.props.parentLayer?.() ?? null);
        const release = closeToFields(el);
        return () => {
          unbind();
          release();
        };
      },
      update: contentUpdate,
    },
    list: {
      ...listPart<State, Api>(),
      state: contentState,
      attrs: (state, view) => ({
        ...listPart<State, Api>().attrs?.(state, view),
        'aria-multiselectable': state.multiple ? 'true' : undefined,
      }),
    },
    item: {
      props: slotProps<ComboboxItemMeta>({
        value: true,
        label: true,
        keywords: 'list',
        disabled: true,
        index: 'number',
        group: { kind: 'string', from: 'group.id' },
      }),
      role: 'option',
      focus: 'active-descendant',
      state: (state, view) => itemState(String(view.key), view.props, view.api, state),
      attrs: (state, view) => {
        const key = String(view.key);
        const { props, api } = view;
        const { selected, disabled } = itemState(key, props, api, state);
        return {
          id: view.id('item', key),
          // Real focus reaches items only after a screen reader's tap moved it into the list.
          tabIndex: state.focusInList ? -1 : undefined,
          'aria-selected': String(selected),
          'aria-disabled': disabled ? 'true' : undefined,
          ...positionAttrs(props.index, api.listbox),
          hidden: api.listbox.matches(key, props) ? undefined : true,
          'data-selected': selected ? '' : undefined,
          'data-disabled': disabled ? '' : undefined,
          'data-highlighted': state.highlighted === key ? '' : undefined,
        };
      },
      reads: (state, { api, key, props }) => {
        const own = String(key);
        const { selected, maxReached } = itemState(own, props, api, state);
        return `${optionReads(state, own, props, api.listbox)},${selected},${maxReached}`;
      },
      on: {
        pointerdown: keepFocus,
        mousedown: keepFocus,
        pointermove: (event, { api, key }) => api.internal.hover(String(key), event),
      },
      press: ({ api, key }, event) => api.internal.choose(String(key), event),
      bind: (el, { api, key, props }) => {
        const own = String(key);
        api.internal.setItemProps(own, props);
        const unregister = registerItem(el, { api, key: own, props });
        if (api.internal.selection.isSelected(own, props.value)) {
          api.internal.selection.queueLabels();
        }
        return () => {
          unregister();
          api.internal.forgetItem(own);
        };
      },
      update: (_el, { api, key, props }) => api.internal.setItemProps(String(key), props),
    },
    // The check inside a selected item.
    'item-indicator': {
      props: slotProps<{ item?: string; keepMounted?: boolean }>({
        item: { kind: 'string', from: 'item.value', required: true },
        keepMounted: true,
      }),
      present: (_state, view) =>
        !!view.props.keepMounted || view.api.internal.selection.isSelected(String(view.props.item)),
      state: (_state, view) => ({
        selected: view.api.internal.selection.isSelected(String(view.props.item)),
      }),
      attrs: (_state, view) => ({
        'aria-hidden': 'true',
        'data-selected': view.api.internal.selection.isSelected(String(view.props.item))
          ? ''
          : undefined,
      }),
    },
    // The item's text, with what the input's text matched in `<mark>`.
    'item-text': itemTextPart<State, Api>(),
    // An icon inside an item, remembered for the value icon after its item leaves.
    'item-icon': itemIconPart<State, Api>({ ...optionIcon, register: rememberIcon }),
    // The selected item's icon, next to the input: a copy of its item's icon.
    'value-icon': {
      ...valueIconPart<State, Api>(),
      bind: (el, ctx) => {
        const unwrite = valueIconPart<State, Api>().bind?.(el, ctx);
        const unbind = bindElement('value-icon')(el, ctx);
        return () => {
          unwrite?.();
          unbind();
        };
      },
    },
    // An option that selects every item that matches, in its group or in the whole list, with `multiple`.
    'select-all': selectAllPart<State, Api>(),
    group: optionGroupPart<State, Api>(),
    'group-label': groupLabelPart<State, Api>(),
    separator: optionSeparatorPart<State, Api>(),
    empty: { ...emptyPart<State, Api>(), bind: bindElement('empty') },
    status: { ...statusPart<State, Api>(), bind: bindElement('status') },
    // An option that creates an item from the input's text.
    create: {
      props: slotProps<CreateProps>({ onCreate: true, minLength: 'number' }),
      present: (state, view) => view.api.internal.createShown(state, view.props),
      role: 'option',
      focus: 'active-descendant',
      state: state => ({
        query: state.query.trim(),
        highlighted: state.highlighted === CREATE,
        pending: state.pending,
        error: state.error,
      }),
      attrs: (state, view) => ({
        id: view.id('create'),
        'aria-selected': 'false',
        'aria-disabled': state.pending ? 'true' : undefined,
        'aria-busy': state.pending ? 'true' : undefined,
        'data-pending': state.pending ? '' : undefined,
        'data-highlighted': state.highlighted === CREATE ? '' : undefined,
      }),
      on: {
        pointerdown: keepFocus,
        mousedown: keepFocus,
        pointermove: (event, { api, store }) => {
          if (event.pointerType === 'touch' || store.get().highlighted === CREATE) {
            return;
          }
          api.listbox.highlight(CREATE, { event });
        },
      },
      press: ({ api }, event) => api.internal.create(event),
      bind: (el, ctx) => {
        const { api, props } = ctx;
        api.internal.setCreateProps(props);
        const unregister = api.listbox.register(CREATE, el, () => ({
          value: CREATE,
          label: el.textContent ?? '',
          pinned: true,
        }));
        const unbind = bindElement('create')(el, ctx);
        return () => {
          unregister();
          unbind();
        };
      },
      update: (_el, { api, props }) => api.internal.setCreateProps(props),
    },
    // The selected value, for rendering a summary: its labels, and them joined.
    value: {
      props: slotProps<{ maxLabels?: number; getMoreLabel?: (count: number) => string }>({
        maxLabels: 'number',
        getMoreLabel: true,
      }),
      state: (state, view) => {
        const labels = view.api.internal.selection.labels();
        return {
          value: state.value,
          labels,
          label: formatLabels(labels, view.props, localeOf(state)),
        };
      },
    },
    // The selected values as chips, around the input. Pressing the empty space focuses the input.
    // Each chip handles the arrows that move between chips.
    chips: {
      role: 'toolbar',
      // Named by the combobox's label, like the input the chips sit around.
      attrs: (state, view) => ({
        'aria-orientation': 'horizontal',
        // Ours: no key at all without a label part, so a renderer leaves the name `bind` wrote.
        ...(state.labeled ? { 'aria-labelledby': view.id('label') } : {}),
        ...formAttrs(state),
      }),
      on: {
        pointerdown: (event, { api, el }) => {
          if (event.target !== el) {
            return;
          }
          event.preventDefault();
          api.internal.inputElement()?.focus();
        },
      },
      // The chips take the input's name, from a Field's label or the input's
      // own `aria-label`, unless the combobox's label or the author names them.
      bind: (el, ctx) => {
        const { api, store } = ctx;
        let wrote: { name: string; value: string } | undefined;
        const ours = (name: string) => (wrote?.name === name ? wrote.value : undefined);
        const write = () => {
          const reference = el.getAttribute('aria-labelledby') ?? undefined;
          if (store.get().labeled || reference !== ours('aria-labelledby')) {
            return;
          }
          const input = api.internal.inputElement();
          // Ours: or the ids of the input's native labels, which is how our Field names it.
          const labels = input
            ? labelElements(input)
                .map(label => label.id)
                .filter(Boolean)
                .join(' ')
            : '';
          const fromField = input?.getAttribute('aria-labelledby');
          const own = input?.getAttribute('aria-label');
          const fromAuthor = own?.trim() ? own : undefined;
          // Ours: the native labels after the input's own `aria-label`, which wins over them.
          const next =
            (el.getAttribute('aria-label') ?? undefined) !== ours('aria-label')
              ? undefined
              : fromField
                ? { name: 'aria-labelledby', value: fromField }
                : fromAuthor
                  ? { name: 'aria-label', value: fromAuthor }
                  : labels
                    ? { name: 'aria-labelledby', value: labels }
                    : undefined;
          if (next?.name === wrote?.name && next?.value === wrote?.value) {
            return;
          }
          if (wrote && el.getAttribute(wrote.name) === wrote.value) {
            el.removeAttribute(wrote.name);
          }
          wrote = next;
          if (next) {
            el.setAttribute(next.name, next.value);
          }
        };
        write();
        const unsubscribe = store.subscribe(write);
        const observer =
          typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(write);
        observer?.observe(el, {
          attributeFilter: ['aria-labelledby', 'aria-label'],
          childList: true,
          subtree: true,
        });
        const unbind = bindElement('chips')(el, ctx);
        return () => {
          unsubscribe();
          observer?.disconnect();
          unbind();
        };
      },
    },
    // A group named by its value's label alone, around its remove button.
    // Delete or Backspace removes it.
    chip: {
      role: 'group',
      props: slotProps<{ value: string }>({ value: true }),
      state: (state, view) => ({
        value: view.props.value,
        label: view.api.internal.selection.labelOf(view.props.value),
        disabled: isLocked(state),
      }),
      attrs: (state, view) => ({
        // Collapsed into the overflow part, past the chips that fit.
        hidden: collapsed(state, view.api, view.props.value) || undefined,
        'aria-label': view.api.internal.selection.labelOf(view.props.value) || undefined,
        tabIndex: -1,
        'aria-disabled': isDisabled(state) ? 'true' : undefined,
        'data-disabled': isLocked(state) ? '' : undefined,
        'data-value': view.api.internal.keyOf(view.props.value),
      }),
      on: {
        keydown: (event, { api, el, props }) => {
          const list = api.internal.visibleChips();
          const index = list.indexOf(el);
          const input = api.internal.inputElement();
          switch (event.key) {
            case 'ArrowLeft':
            case 'ArrowRight': {
              event.preventDefault();
              const previous = (event.key === 'ArrowLeft') !== isRTL(el);
              const next = list[index + (previous ? -1 : 1)];
              if (next) {
                next.focus();
              } else if (!previous) {
                input?.focus();
              }
              return;
            }
            case 'Backspace':
            case 'Delete': {
              event.preventDefault();
              const neighbour = list[index - 1] ?? list[index + 1];
              api.internal.remove(props.value, event);
              (neighbour ?? input)?.focus();
              return;
            }
            case 'Escape':
              event.preventDefault();
              input?.focus();
              return;
            default:
          }
        },
      },
      bind: bindElement('chip'),
    },
    // Removes the chip it's inside.
    'chip-remove': {
      props: slotProps<{ value?: string }>({ value: { kind: 'string', from: 'chip' } }),
      state: state => ({ disabled: isLocked(state) }),
      attrs: state => ({
        type: 'button',
        tabIndex: -1,
        disabled: isDisabled(state) || undefined,
        'data-disabled': isLocked(state) ? '' : undefined,
      }),
      typeOnButtonHost: true,
      on: { pointerdown: keepFocus, mousedown: keepFocus },
      press: ({ api, props }, event) => {
        if (props.value === undefined) {
          return;
        }
        api.internal.remove(props.value, event);
        api.internal.inputElement()?.focus({ preventScroll: true });
      },
    },
    // How many chips don't fit, once some collapse: "+2 more". It's always in
    // the page, hidden while every chip fits, so its width is known.
    'chips-overflow': {
      // `text` writes "+N more" as its text, for a part without content of its own.
      props: slotProps<{ text?: boolean }>({ text: 'boolean' }),
      state: (state, view) => overflowState(state, view.api),
      attrs: state => ({
        hidden: state.visibleChips === null || undefined,
      }),
      bind: (el, { api, store, props }) => {
        // The chips around it bind after it in some frameworks, so measuring starts a microtask later.
        let unbind: () => void = () => undefined;
        let active = true;
        queueMicrotask(() => {
          const container = api.internal.chipsElement();
          if (!active || !container) {
            return;
          }
          unbind = bindChipsOverflow(container, {
            chips: api.internal.chipElements,
            overflow: el,
            input: api.internal.inputElement,
            report: api.internal.setVisibleChips,
            subscribe: store.subscribe,
          });
        });
        const write = () => {
          const text = `+${overflowState(store.get(), api).count} more`;
          if (el.textContent !== text) {
            el.textContent = text;
          }
        };
        if (props.text) {
          write();
        }
        const unsubscribe = props.text ? store.subscribe(write) : undefined;
        return () => {
          active = false;
          unsubscribe?.();
          unbind();
          api.internal.setVisibleChips(null);
        };
      },
    },
    // A visually hidden input that submits, resets and validates the value, as keys.
    'form-input': {
      attrs: (state, view) => ({
        id: view.id('form-input'),
        name: state.multiple ? undefined : state.name,
        form: state.form,
        required: state.required || undefined,
        disabled: state.disabled || undefined,
        'aria-hidden': 'true',
        tabIndex: -1,
        style: VISUALLY_HIDDEN,
      }),
      bind: (el, ctx) => {
        const { api, store } = ctx;
        const input = inputOf(el);
        // Ours (upstream `bindValueInput`): the DOM property, so React leaves it uncontrolled.
        const write = () => {
          const keys = api.internal.selection.keys();
          const value = store.get().multiple ? keys.join(',') : (keys[0] ?? '');
          if (input && input.value !== value) {
            input.value = value;
          }
        };
        write();
        const off = store.subscribe(write);
        // The browser focuses an invalid required control to show its message; focus goes on to the input.
        const onFocus = () => api.internal.inputElement()?.focus({ preventScroll: true });
        el.addEventListener('focus', onFocus);
        const unbind = bindElement('form-input')(el, ctx);
        return () => {
          off();
          el.removeEventListener('focus', onFocus);
          unbind();
        };
      },
    },
    // One hidden input per selected value with `multiple`, keyed by the value.
    'value-input': {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'hidden',
        name: state.name,
        value: view.props.value,
        form: state.form,
        disabled: isDisabled(state) || undefined,
      }),
    },
  },
});
