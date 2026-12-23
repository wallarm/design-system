// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Upstream `components/trigger-menu/{trigger-menu,trigger-menu-api,trigger-menu-parts}.ts` in one
// file. Ours: string values (R333); positional writes (`setOpen(open, reason = 'imperative',
// event?)`, R337); the popup is our overlay (R338): `change('open', …)` through `createChange`,
// `pushLayer`, `autoPosition` on the text's rectangle, `trackPresence`, `whileOpen`; no
// `createPopup`, presets, `modal`, `arrow`, `container` or `anchor` props, no controller option
// (the api has upstream's methods; `createParts` hands it out) and no `dismissible`. `whenKept` is
// `onConnect`; `deriveOpen` is `sync` plus a store subscriber; `context.props` and `elements` are
// the props and elements the parts hand over in `bind`/`update`; `live`, `direct`, `selects` and
// `keys` are plain `attrs`; `applyAttrs` on an editor without a part is a local helper that puts
// back what it changed; `announcePending` is a local timer on `behaviors/announce.ts`; ids come
// from `slotId`/`view.id`. The parts are flat slots in one map, with a `root` that renders nothing.
// TriggerMenu: suggestions anchored in text, opened by a trigger like "@", "/"
// or "#". It owns a range inside someone else's text, so it reads and writes
// through an editor adapter: a native field, a TokenInput or any editor a
// recipe wraps.

import { matchesShortcut } from '../../behaviors/focus-and-keys/shortcut';
import {
  type AsyncOptionsContext,
  type AsyncOptionsStatus,
  createAsyncOptions,
} from '../../behaviors/lists/asyncOptions';
import { announce } from '../../behaviors/platform/announce';
import {
  escapeLayer,
  type Layer,
  type LayerDismissReason,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';
import { autoPosition, type Placement } from '../../behaviors/popups-and-layers/position';
import { itemIconPart, optionIcon } from '../../collections/itemIcon';
import type { Listbox, ListFilter } from '../../collections/listboxEngine';
import { createFilteredListbox } from '../../collections/listboxFilter';
import { keepListing, type Listing, noListing } from '../../collections/listboxListing';
import {
  flagWhileBound,
  groupLabelPart,
  optionGroupPart,
  positionAttrs,
} from '../../collections/listboxParts';
import type { ListItemData } from '../../collections/listData';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isComposing } from '../../kernel/events';
import { slotId } from '../../kernel/ids';
import { viewOf } from '../../kernel/narrow';
import { changeSource, createDetails } from '../../kernel/source';
import type {
  ChangeDetails,
  ChangeSource,
  ListHighlightDetails,
  PrimitiveContext,
  SlotDefinition,
} from '../../kernel/types';
import { textFieldAdapter } from '../../text/caret';
import { fuzzyFilter } from '../../text/fuzzy';
import type { TextEditorAdapter, TextRect, TokenInsert } from '../../text/textEditor';
import {
  contentUpdate,
  type OpenResult,
  type OverlayState,
  openResult,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay/overlay';
import type { TriggerMatch, TriggerRule } from './triggerMatch';
import { createTriggerMenuKeyboard } from './triggerMenuKeyboard';
import { argumentOf, createTriggerLevels, type TriggerLevel } from './triggerMenuLevels';
import { createTriggerSelect } from './triggerMenuSelect';

/**
 * What an item does once it, and any arguments it asks for, are chosen.
 * @experimental
 */
export type TriggerAfter = 'compose' | 'continue' | 'submit';

/**
 * A suggestion, as data.
 * @experimental
 */
export type TriggerMenuDataItem = ListItemData & {
  /**
   * After choosing it: `"compose"` closes the menu, `"continue"` keeps it open and lists the same
   * trigger's items for the text typed after it, and `"submit"` asks the editor to send. Tab never
   * submits. Defaults to `"compose"`.
   */
  after?: TriggerAfter;
  /** Typed arguments asked for in order once it's chosen, like `/model <name>`. */
  arguments?: TriggerArgument[];
};

/**
 * Suggestions as data: items, plain strings, groups and separators (groups nest, R350).
 * @experimental
 */
export type TriggerMenuData = (
  | string
  | TriggerMenuDataItem
  | { type: 'separator' }
  | { type: 'group'; label?: string; items: TriggerMenuData }
)[];

/**
 * Loads suggestions for a query. Aborted when a newer query replaces it.
 * @experimental
 */
export type TriggerItemsLoader = (
  query: string,
  context: AsyncOptionsContext,
) => Promise<TriggerMenuData> | TriggerMenuData;

/**
 * An argument an item asks for once chosen, like Discord's options.
 * @experimental
 */
export type TriggerArgument = {
  /** The name it's reported under in `details.arguments`. */
  name: string;
  /** Ghost text shown at the caret until it's typed. Defaults to `<name>`. */
  hint?: string;
  /** Whether Enter can finish the command without it. Defaults to false. */
  required?: boolean;
  /** Suggestions for it, as data or a loader. Without them, it's free text and no list shows. */
  items?: TriggerMenuData | TriggerItemsLoader;
  /** Whether text that matches no suggestion is accepted, like a combobox's custom value. Defaults to true. */
  allowCustomValue?: boolean;
};

/**
 * A trigger: where it matches, what it lists and what choosing inserts.
 * @experimental
 */
export type TriggerDefinition = TriggerRule & {
  /** The kind of token choosing an item inserts, where the editor takes tokens. Defaults to `"mention"`. */
  type?: string;
  /** Suggestions as data, or a loader given the query and an AbortSignal. Without them, the composed items show. */
  items?: TriggerMenuData | TriggerItemsLoader;
  /**
   * How typing narrows data items: `"contains"`, `"startsWith"`, `"fuzzy"`, a function of the item
   * and the query that returns a score or a boolean, or `false`. Loaded items aren't filtered.
   * Defaults to `"contains"`.
   */
  filter?: ListFilter | 'fuzzy';
  /** What replaces the trigger and query. Defaults to a token where the editor takes tokens, else the trigger, the label and a space. */
  insert?: (
    item: TriggerMenuDataItem,
    details: { match: TriggerMatch; arguments: Record<string, string> },
  ) => string | TokenInsert;
};

/**
 * Why a trigger menu opened or closed.
 * @experimental
 */
export type TriggerMenuOpenChangeReason =
  | 'input-change'
  | 'caret-move'
  | 'item-press'
  | 'escape-key'
  | 'close-press'
  | 'outside-press'
  | 'focus-out'
  | 'window-blur'
  | 'anchor-hidden'
  | 'imperative'
  | 'shortcut';

// Every reason an open can close with, so `open()` resolves with one of them.
const TRIGGER_MENU_OPEN_CHANGE_REASONS = {
  'input-change': 0,
  'caret-move': 0,
  'item-press': 0,
  'escape-key': 0,
  'close-press': 0,
  'outside-press': 0,
  'focus-out': 0,
  'window-blur': 0,
  'anchor-hidden': 0,
  imperative: 0,
  shortcut: 0,
} satisfies Record<TriggerMenuOpenChangeReason, 0>;

/**
 * Why a trigger menu's query changed.
 * @experimental
 */
export type TriggerMenuQueryChangeReason = 'input-change' | 'item-press' | 'imperative';

/**
 * What `onSelect` receives besides the value.
 * @experimental
 */
export type TriggerMenuSelectDetails = {
  /** The trigger that opened the menu, like `"@"`. */
  trigger: string;
  /** The trigger, the query and their range in the text, which the insertion replaces. */
  match: TriggerMatch;
  /** The chosen item. */
  item: TriggerMenuDataItem;
  /** The arguments typed or chosen for it, by name. */
  arguments: Record<string, string>;
  /** Replaces the match with your own text or token now, instead of the default insertion. */
  insert: (content: string | TokenInsert) => void;
  /** Inserts the token as pending until `promise` settles, like returning it. */
  waitUntil: (promise: PromiseLike<void | Partial<TokenInsert>>) => void;
  /** The key or click that chose it. */
  event?: KeyboardEvent | MouseEvent;
  /** How the user chose it. */
  source: ChangeSource;
  /** Skips the default insertion. */
  preventDefault: () => void;
  /** Whether `preventDefault()` was called, or `insert()` replaced the match. */
  readonly defaultPrevented: boolean;
};

/**
 * The props an item takes.
 * @experimental
 */
export type TriggerMenuItemProps = {
  /** What `onSelect` receives when the item is chosen. */
  value: string;
  /** The text inserted and matched, when the content isn't plain text. */
  label?: string;
  /** More words filtering matches. */
  keywords?: string[];
  /** Keeps the item from being chosen. It can still be highlighted, as the listbox pattern asks. */
  disabled?: boolean;
  /** The item's position among all items, for virtualized lists that render only some. Sets `aria-posinset` and `aria-setsize`. */
  index?: number;
  /** Runs before the menu's `onSelect`. `details.preventDefault()` skips the default insertion. */
  onSelect?: (
    value: string,
    details: TriggerMenuSelectDetails,
  ) => void | Promise<void | Partial<TokenInsert>>;
};

/**
 * The options `triggerMenu` takes. A component takes them as props on its root.
 * @experimental
 */
export interface TriggerMenuOptions {
  /** The texts that open the menu, and what each one lists. */
  triggers: TriggerDefinition[];
  /** The editor the menu reads and writes, for editors without a part of their own. TriggerMenuInput sets it for you, and a `TokenInputEditor`'s comes from `api.editor()`. */
  editor?: TextEditorAdapter;
  /** Whether the menu is open. Pass it to control it; it shows only while there's a match. */
  open?: boolean;
  /** Runs when the menu wants to open or close. `details.reason` says why, `details.trigger` which trigger, and `details.cancel()` stops it. */
  onOpenChange?: (
    open: boolean,
    details: ChangeDetails<TriggerMenuOpenChangeReason> & { trigger: string | null },
  ) => void;
  /** Runs once the menu has finished opening or closing, after any animation. */
  onOpenChangeComplete?: (open: boolean) => void;
  /** Runs when the text after the trigger changes. Read-only: it's the editor's text. `details.argument` names the argument being typed. */
  onQueryChange?: (
    query: string,
    details: ChangeDetails<TriggerMenuQueryChangeReason> & { trigger: string; argument?: string },
  ) => void;
  /**
   * Runs when an item, with every required argument, is chosen. The default insertion follows
   * unless `details.preventDefault()`. Return a Promise and a token is inserted at once as pending,
   * updated with what it resolves to and removed if it rejects; the menu closes either way.
   */
  onSelect?: (
    value: string,
    details: TriggerMenuSelectDetails,
  ) => void | Promise<void | Partial<TokenInsert>>;
  /** What screen readers hear once an `onSelect` Promise has been pending for a second. An empty string says nothing. Defaults to `"Loading"`. */
  pendingAnnouncement?: string;
  /** Whether items that come from outside are loading or failed. Loaders report their own. Defaults to `"idle"`. */
  status?: AsyncOptionsStatus;
  /** Whether the first match is highlighted so Enter and Tab choose it. Visual only until an arrow key moves it. Defaults to true. */
  autoHighlight?: boolean;
  /** Runs when the highlight moves, with the item's index among the visible items, so a virtualized list can scroll to it. */
  onHighlight?: (value: string | null, details: ListHighlightDetails) => void;
  /** Whether arrow keys wrap from the last item to the first. Defaults to true. */
  loop?: boolean;
  /** Reopens a match dismissed with Escape, with the caret in it. Defaults to `"ctrl+space"`. */
  shortcut?: string;
}

/**
 * A trigger menu's state.
 * @experimental
 */
export type TriggerMenuState = OverlayState & {
  /** The trigger of the current match, like `"@"`, or null. */
  trigger: string | null;
  highlighted: string | null;
  /** @internal An arrow key moved the highlight since the last edit, so screen readers hear about it. */
  navigated: boolean;
  /** The text after the trigger, or after the current argument's start. */
  query: string;
  /** The argument being typed, by name, or null at the first level. */
  argument: string | null;
  /** The ghost text: the hints of the arguments still to type. */
  hint: string;
  /** @internal The current level's data items. */
  items: TriggerMenuData | undefined;
  /** @internal A loader's state, unless the `status` option says otherwise. */
  loading: AsyncOptionsStatus;
  /** @internal */
  editor: TextEditorAdapter | undefined;
  /** @internal What kind of field the menu writes ARIA to: an <input> takes the combobox role. */
  field: 'input' | 'multiline';
  /** @internal */
  listed: boolean;
  /** @internal Rendering an empty part keeps the menu open with no matches. */
  hasEmpty: boolean;
  /** @internal */
  settled: boolean;
  /** @internal */
  mounts: number;
  /** @internal The groups whose label is in the page. */
  groupLabels: readonly string[];
  /** @internal */
  listing: Listing;
  /** @internal `onSelect` Promises that haven't settled. */
  pending: number;
};

/**
 * `triggerMenu`'s api. Ours: upstream's controller methods, with positional writes (R337).
 * @experimental
 */
export interface TriggerMenuApi {
  /** Whether the menu is open. */
  isOpen(): boolean;
  /** Opens or closes the menu. Opening needs a match at the caret. Returns false when canceled or already so. */
  setOpen(open: boolean, reason?: TriggerMenuOpenChangeReason, event?: Event): boolean;
  /** Opens the menu for `trigger`, typing it at the caret first unless a match for it is there, and resolves once it closes. */
  open(options?: {
    trigger?: string;
    signal?: AbortSignal;
  }): Promise<OpenResult<TriggerMenuOpenChangeReason>>;
  /** Closes the menu. The match isn't dismissed, so typing in it opens it again. */
  close(reason?: TriggerMenuOpenChangeReason, event?: Event): boolean;
  /** The text after the trigger, or after the current argument's start. Empty while closed. */
  getQuery(): string;
  /** The current match, or null. */
  getMatch(): TriggerMatch | null;
  /**
   * Replaces the current match with text or a token, or inserts at the caret without one. An
   * editor with no caret gets focus first. Returns false when it still has none.
   */
  insert(content: string | TokenInsert): boolean;
  /**
   * Chooses an item of the open menu by its value, as Enter on it does: the item's `onSelect`,
   * the menu's, then the insertion. Returns false when the menu is closed or the item is missing
   * or disabled.
   */
  choose(value: string): boolean;
  /** Moves focus to the editor. */
  focus(): void;
}

type ItemMeta = TriggerMenuItemProps & { group?: string };
type TextProps = { text?: boolean };
type ListProps = {
  /** Props for each data item's part, e.g. a `className`. Read by renderers. */
  itemProps?: (item: TriggerMenuDataItem | string) => Record<string, unknown>;
};
type ContentProps = {
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  keepMounted?: boolean;
  /** The layer of the overlay it renders in (`useLayerParent`). */
  parentLayer?: () => Layer | null;
};

const initialTriggerMenuState = (options: TriggerMenuOptions): TriggerMenuState => ({
  // It opens only once a trigger is typed.
  open: false,
  mounted: false,
  trigger: null,
  highlighted: null,
  navigated: false,
  query: '',
  argument: null,
  hint: '',
  items: undefined,
  loading: 'idle',
  editor: options.editor,
  field: 'multiline',
  listed: false,
  hasEmpty: false,
  settled: false,
  mounts: 0,
  groupLabels: [],
  listing: noListing,
  pending: 0,
});

const syncTriggerMenuState = (options: TriggerMenuOptions): Partial<TriggerMenuState> => ({
  editor: options.editor,
  // A controlled close clears the highlight in the same pass (upstream `deriveOpen`).
  ...(options.open === false ? { highlighted: null, navigated: false } : {}),
});

const isLoader = (items: unknown): items is TriggerItemsLoader => typeof items === 'function';

// The arguments' hints still to type, like "<name> <effort>".
function hintFor(level: TriggerLevel, query: string) {
  const list = level.item?.arguments;
  if (!list) {
    return '';
  }
  const index = level.starts.length - 1;
  return list
    .slice(query ? index + 1 : index)
    .map(argument => argument.hint ?? `<${argument.name}>`)
    .join(' ');
}

const sameLevel = (a: TriggerLevel | null, b: TriggerLevel) =>
  !!a &&
  a.rule === b.rule &&
  a.item === b.item &&
  a.starts.length === b.starts.length &&
  a.queryStart === b.queryStart;

// Ours (upstream `kernel/action` `PENDING_ANNOUNCE_DELAY`, `DEFAULT_PENDING_ANNOUNCEMENT`).
const PENDING_ANNOUNCE_DELAY = 1000;
const DEFAULT_PENDING_ANNOUNCEMENT = 'Loading';

// Ours (upstream `applyAttrs`/`releaseAttrs`): writes attributes on an element the menu doesn't
// render, and puts back what it changed.
function attrWriter(el: HTMLElement) {
  const before = new Map<string, string | null>();
  return {
    write(attrs: Record<string, string | undefined>) {
      for (const [name, value] of Object.entries(attrs)) {
        if (!before.has(name)) before.set(name, el.getAttribute(name));
        if (value === undefined) el.removeAttribute(name);
        else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
      }
    },
    release() {
      for (const [name, value] of before) {
        if (value === null) el.removeAttribute(name);
        else el.setAttribute(name, value);
      }
      before.clear();
    },
  };
}

// Ours: a rectangle as `autoPosition` reads a reference.
const asRect = (r: { x: number; y: number; width: number; height: number }) => ({
  ...r,
  top: r.y,
  left: r.x,
  right: r.x + r.width,
  bottom: r.y + r.height,
});

function triggerMenuApi(ctx: PrimitiveContext<TriggerMenuOptions, TriggerMenuState>) {
  const { id, store, options } = ctx;
  const change = createChange(ctx);
  const presence = trackPresence(ctx);
  const ref = (slot: string, key?: string) => slotId(id, options(), slot, key);
  // The editor a TriggerMenuInput built. It wins over the `editor` option.
  let ownEditor: TextEditorAdapter | undefined;
  // Whether the instance is connected, which is while it follows its editor.
  let kept = false;
  let connected: { editor: TextEditorAdapter; cleanup: () => void } | undefined;
  let mountsQueued = false;
  // The query a loader is loading for, so results for anything else never land.
  let requested: string | null = null;
  // The level shown last, to tell a new level from a new query.
  let shown: TriggerLevel | null = null;
  // Ours (upstream `element`, `context.props`, `elements`): what the parts hand over.
  let contentEl: HTMLElement | undefined;
  let listEl: HTMLElement | undefined;
  let statusEl: HTMLElement | undefined;
  let statusText = false;
  const itemPropsByKey = new Map<string, ItemMeta>();

  const toKey = (value: unknown) => String(value ?? '');
  const editor = () => ownEditor ?? store.get().editor;
  const rules = () => options().triggers ?? [];
  const loadingStatus = () => options().status ?? store.get().loading;
  // What the current level lists: an argument's items, else the trigger's.
  const levelItems = () => {
    const level = levels.current();
    return level?.item ? argumentOf(level)?.items : level ? rules()[level.rule]?.items : undefined;
  };
  // A free-text argument shows no list.
  const isFreeText = () => {
    const level = levels.current();
    return !!level?.item && !argumentOf(level)?.items;
  };

  // Ours: `'fuzzy'` is the fuzzy scorer and scores rank, as in combobox and autocomplete.
  const levelFilter = (): ListFilter => {
    const level = levels.current();
    const own = (level && rules()[level.rule]?.filter) ?? 'contains';
    return isLoader(levelItems()) ? false : own === 'fuzzy' ? fuzzyFilter : own;
  };
  // The level ends as the menu closes, but the list keeps what it showed
  // until its exit animation ends, or another level starts.
  let exit: { query: string; filter: ListFilter } | null = null;
  const exiting = () => {
    const { open, mounted } = store.get();
    if (open || !mounted || shown) {
      exit = null;
    }
    return exit;
  };
  const listQuery = () => exiting()?.query ?? store.get().query;
  const filter = (): ListFilter => {
    const view = exiting();
    return view ? view.filter : levelFilter();
  };

  const listbox: Listbox = createFilteredListbox({
    store,
    // Ours: upstream's `onDestroy` is an `onConnect` cleanup.
    onDestroy: cleanup => ctx.onConnect(() => cleanup),
    focus: 'virtual',
    items: () => store.get().items,
    toKey,
    filter,
    rank: () => typeof filter() === 'function',
    query: listQuery,
    loop: () => options().loop ?? true,
    active: () => store.get().open,
    onHighlight: (key, index, event) =>
      options().onHighlight?.(key === null ? null : String(listbox.valueOf(key) ?? key), {
        index,
        event,
      }),
    container: () => listEl ?? contentEl,
    scrollRoot: () => contentEl,
    onRegister() {
      refreshListing();
      if (mountsQueued) {
        return;
      }
      mountsQueued = true;
      queueMicrotask(() => {
        mountsQueued = false;
        store.set({ mounts: store.get().mounts + 1 });
      });
    },
  });

  const loader = createAsyncOptions<TriggerMenuData[number]>(
    async (query, loadContext) => {
      const items = levelItems();
      return isLoader(items) ? await items(query, loadContext) : [];
    },
    { debounce: 150 },
  );
  loader.subscribe(() => {
    const state = loader.getState();
    // Results for a level or query that's gone never land.
    if (!levels.current() || state.query !== requested || state.status === 'loading') {
      return;
    }
    store.set({ items: state.items, loading: state.status });
    settle('input-change');
  });

  // The api's writes reach the open state through the match levels, so they read the outcome here.
  let moved = false;

  // Ours (upstream `control.attempt`/`control.hide`).
  function show(reason: TriggerMenuOpenChangeReason, event?: Event) {
    if (!store.get().open) {
      moved = change('open', true, { reason, event, trigger: store.get().trigger });
    }
  }

  function hide(reason: TriggerMenuOpenChangeReason, event?: Event) {
    moved = store.get().open
      ? change('open', false, { reason, event, trigger: store.get().trigger })
      : false;
  }

  function moving(write: () => unknown) {
    moved = false;
    write();
    return moved;
  }

  function setQuery(query: string, reason: TriggerMenuQueryChangeReason, event?: Event) {
    if (store.get().query === query) {
      return;
    }
    store.set({ query });
    const level = levels.current();
    if (level) {
      options().onQueryChange?.(
        query,
        createDetails(
          { reason, event, trigger: level.match.trigger, argument: argumentOf(level)?.name },
          changeSource(reason, event),
        ),
      );
    }
  }

  // What a level lists. Data shows at once; a loader starts loading, keeping
  // the previous items within the same level.
  function loadLevel(query: string, levelChanged: boolean) {
    const items = levelItems();
    if (!isLoader(items)) {
      loader.cancel();
      requested = null;
      return store.set({
        items: isFreeText() ? [] : items,
        loading: 'idle',
      });
    }
    if (levelChanged) {
      loader.cancel();
      store.set({ items: [] });
    }
    requested = query;
    store.set({ loading: 'loading' });
    loader.setQuery(query);
  }

  const levels = createTriggerLevels({
    editor,
    rules,
    isWriting: () => select.isWriting(),
    apply(level, query, reason, open, event) {
      const levelChanged = !sameLevel(shown, level);
      shown = level;
      store.set({
        trigger: level.match.trigger,
        argument: argumentOf(level)?.name ?? null,
        hint: hintFor(level, query),
        navigated: false,
      });
      setQuery(query, reason, event);
      if (levelChanged || isLoader(levelItems())) {
        loadLevel(query, levelChanged);
      }
      settle(open, event);
    },
    close(reason, event) {
      if (store.get().open) {
        exit = { query: store.get().query, filter: levelFilter() };
      }
      shown = null;
      requested = null;
      loader.cancel();
      hide(reason, event);
      // The query empties without `onQueryChange`, which reports only while a
      // level is current, and the level has ended.
      store.set({
        trigger: null,
        argument: null,
        hint: '',
        navigated: false,
        loading: 'idle',
        query: '',
      });
      announceState();
    },
  });

  const select = createTriggerSelect({
    levels,
    editor,
    options,
    items: () => store.get().items,
    find: key => listbox.find(key),
    highlighted: () => (store.get().open ? store.get().highlighted : null),
    itemProps: key => itemPropsByKey.get(key),
    toKey,
    waiting(promise) {
      store.set({ pending: store.get().pending + 1 });
      const settled = () => store.set({ pending: store.get().pending - 1 });
      promise.then(settled, settled);
    },
  });

  // Ours: after the levels, which the filter reads (upstream's derive runs later).
  const refreshListing = keepListing(ctx, listbox);

  // Ours (upstream `announcePending`): a pending `onSelect` is said after a second.
  ctx.onConnect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wasPending = false;
    const unsubscribe = store.subscribe(() => {
      const pending = store.get().pending > 0;
      if (pending === wasPending) {
        return;
      }
      wasPending = pending;
      clearTimeout(timer);
      if (pending) {
        timer = setTimeout(
          () => announce(options().pendingAnnouncement ?? DEFAULT_PENDING_ANNOUNCEMENT),
          PENDING_ANNOUNCE_DELAY,
        );
      }
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  });

  // Whether the list has anything to show. Composed items that never mounted
  // are unknown, so they count as there.
  function hasEntries() {
    const state = store.get();
    if (!state.items && !listbox.entries().length && !state.settled) {
      return true;
    }
    return listbox.entries().length > 0;
  }

  // Counted when they bind, so an Empty that rebinds, or mounts as the last
  // row unmounts, never reads as gone within the commit.
  let empties = 0;
  // An Empty that unmounts with its content on close still counts to reopen
  // the menu, until the content mounts again.
  let closedEmpty = false;

  // The list for the current level shows while items match, while they
  // load, or while an empty part can say there are none.
  const visible = () =>
    !!levels.current() &&
    !isFreeText() &&
    (hasEntries() || loadingStatus() === 'loading' || empties > 0 || closedEmpty);

  function settle(reason: TriggerMenuOpenChangeReason, event?: Event) {
    if (visible()) {
      show(reason, event);
    } else {
      hide(reason, event);
    }
    settleHighlight();
    announceState();
  }

  // The first match is highlighted with `autoHighlight`, and a highlight whose item left goes.
  function settleHighlight() {
    const list = listbox.entries();
    const current = store.get().highlighted;
    const present = current !== null && list.some(entry => entry.key === current);
    const head = list[0];
    if ((options().autoHighlight ?? true) && head) {
      if (present && store.get().navigated) {
        return;
      }
      const first = list.find(entry => !listbox.disabled(entry)) ?? head;
      if (first.key !== current) {
        listbox.highlight(first.key);
      }
      return;
    }
    if (current !== null && !present) {
      listbox.highlight(null);
    }
  }

  // What screen readers hear now: the count and the keys, loading, nothing
  // matching, or the argument being typed.
  function statusMessage() {
    const state = store.get();
    // With `open` controlled, the menu is still open while it closes.
    if (!levels.current()) {
      return '';
    }
    if (loadingStatus() === 'loading') {
      return 'Loading';
    }
    if (!state.open) {
      return state.argument ? `${state.argument}. ${state.hint}`.trim() : '';
    }
    const count = listbox.entries().length;
    if (!count) {
      return 'No matches';
    }
    const next = levels.current()?.item ? ', Tab for the next' : '';
    return `${count} ${count === 1 ? 'suggestion' : 'suggestions'}. Up and Down to choose, Enter to insert${next}`;
  }

  // Says the status through a status part without content of its own, once
  // typing pauses, or else through the page's shared announcer.
  let statusTimer: ReturnType<typeof setTimeout> | undefined;
  ctx.onConnect(() => () => clearTimeout(statusTimer));
  function announceState() {
    const message = statusMessage();
    const region = statusEl;
    if (!region) {
      return announce(message);
    }
    if (!statusText) {
      return;
    }
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      // The same message again is changed a little, so it's said again.
      region.textContent = message && region.textContent === message ? `${message} ` : message;
    }, 350);
  }

  const keyboard = createTriggerMenuKeyboard({
    store,
    listbox,
    active: () => !!levels.current(),
    inArguments: () => !!levels.current()?.item,
    choose: select.choose,
    accept: select.accept,
    dismiss: event => levels.end('escape-key', event, { dismiss: true }),
    // Upstream `popup.keydown`: the layer takes Escape before the editor hears it.
    escape: event => {
      if (contentEl) escapeLayer(contentEl, event);
    },
    caretMove: event => levels.end('caret-move', event),
  });

  function onKeyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || isComposing(event)) {
      return;
    }
    const shortcut = options().shortcut ?? 'ctrl+space';
    if (shortcut && matchesShortcut(event, shortcut)) {
      if (levels.reopen('shortcut', event)) {
        event.preventDefault();
      }
      return;
    }
    keyboard.onKeyDown(event);
  }

  // The id the field's aria-activedescendant points at, after an arrow key.
  function activeDescendant(state: TriggerMenuState, idOf: typeof ref) {
    const { highlighted } = state;
    if (!state.open || !state.navigated || highlighted === null) {
      return undefined;
    }
    if (!listbox.element(highlighted)?.isConnected) {
      return undefined;
    }
    return idOf('item', highlighted);
  }

  // The field's ARIA. An <input> is a combobox; a <textarea> or contenteditable
  // stays a textbox, which ARIA forbids `aria-expanded` on.
  function fieldAttrs(state: TriggerMenuState, field: 'input' | 'multiline', idOf = ref) {
    return {
      'aria-expanded': field === 'input' ? String(state.open) : undefined,
      'aria-autocomplete': 'list',
      'aria-haspopup': 'listbox',
      'aria-controls': state.open ? idOf(state.listed ? 'list' : 'content') : undefined,
      'aria-activedescendant': activeDescendant(state, idOf),
    };
  }

  function disconnect() {
    connected?.cleanup();
    connected = undefined;
  }

  // Follows an editor: its edits and caret moves, and for editors without a
  // part of their own, its keys and ARIA.
  function connect(next: TextEditorAdapter | undefined, { ownKeys = false } = {}) {
    if (connected?.editor === next) {
      return;
    }
    disconnect();
    if (!next) {
      return;
    }
    const cleanups = [next.subscribe(levels.onEditorChange)];
    if (!ownKeys && typeof document !== 'undefined') {
      // In the capture phase, so an open menu's keys win over the editor's
      // own, like Enter submitting a prompt.
      const onKey = (event: KeyboardEvent) => {
        const { target } = event;
        if (target instanceof viewOf(next.element).Node && next.element?.contains(target)) {
          onKeyDown(event);
        }
      };
      // An editor in an iframe sends its keys to its own document (c615d15f).
      let keysFrom: Document | undefined;
      let stopKeys: (() => void) | undefined;
      const listenForKeys = () => {
        const doc = next.element?.ownerDocument ?? document;
        if (doc === keysFrom) return;
        stopKeys?.();
        keysFrom = doc;
        doc.addEventListener('keydown', onKey, true);
        stopKeys = () => doc.removeEventListener('keydown', onKey, true);
      };
      listenForKeys();
      cleanups.push(store.subscribe(listenForKeys), next.subscribe(listenForKeys), () =>
        stopKeys?.(),
      );
      // Ours: a writer per element, so the editor's own attributes stay.
      let writer: { el: HTMLElement; attrs: ReturnType<typeof attrWriter> } | undefined;
      const writeAttrs = () => {
        const el = next.element;
        if (!el) {
          return;
        }
        if (writer?.el !== el) {
          writer?.attrs.release();
          writer = { el, attrs: attrWriter(el) };
        }
        writer.attrs.write(fieldAttrs(store.get(), 'multiline'));
      };
      writeAttrs();
      cleanups.push(store.subscribe(writeAttrs), next.subscribe(writeAttrs), () =>
        writer?.attrs.release(),
      );
    }
    connected = {
      editor: next,
      cleanup: () => {
        for (const cleanup of cleanups) cleanup();
      },
    };
  }

  // The editor a TriggerMenuInput built, else the `editor` option. Followed
  // while the instance is connected, so one React makes and throws away, or
  // hides, never listens to the editor.
  const follow = () => {
    if (kept) {
      connect(editor(), { ownKeys: !!ownEditor });
    }
  };
  ctx.onConnect(() => {
    kept = true;
    follow();
    let lastEditor = store.get().editor;
    const unsubscribe = store.subscribe(() => {
      const { editor: option } = store.get();
      if (option === lastEditor) {
        return;
      }
      lastEditor = option;
      follow();
    });
    return () => {
      kept = false;
      unsubscribe();
      disconnect();
      loader.cancel();
    };
  });

  // Keeps the highlight valid as items mount and load, and drops it on a close.
  let lastMounts = store.get().mounts;
  let lastItems = store.get().items;
  let lastOpen = store.get().open;
  store.subscribe(() => {
    const { mounts, items, open } = store.get();
    if (open !== lastOpen) {
      lastOpen = open;
      if (open && !store.get().mounted) {
        store.set({ mounted: true });
      }
      if (!open) {
        store.set({ highlighted: null, navigated: false });
      }
    }
    if (mounts === lastMounts && items === lastItems) {
      return;
    }
    lastMounts = mounts;
    lastItems = items;
    // Rows can unmount after the input that filtered them, like React's children.
    if (store.get().open && !visible()) {
      return settle('input-change');
    }
    settleHighlight();
  });

  // The list opens at the trigger, or at an argument's start, and stays there as the query grows.
  function anchorRect(): TextRect | null {
    const level = levels.current();
    if (!level) {
      return null;
    }
    return (
      editor()?.rectAt(level.item || level.continued ? level.queryStart : level.match.start) ?? null
    );
  }

  const hideNow = () => setOpen(false);
  const result = openResult<TriggerMenuOpenChangeReason>(
    ctx,
    hideNow,
    TRIGGER_MENU_OPEN_CHANGE_REASONS,
  );

  function setOpen(
    open: boolean,
    reason: TriggerMenuOpenChangeReason = 'imperative',
    event?: Event,
  ): boolean {
    if (!open) {
      return moving(() => levels.end(reason, event));
    }
    // A match that close() ended is still in the text, so it opens again.
    return moving(() => (levels.current() ? show(reason, event) : levels.reopen(reason, event)));
  }

  return {
    listbox,
    isOpen: () => store.get().open,
    setOpen,
    open({ trigger, signal }: { trigger?: string; signal?: AbortSignal } = {}) {
      return result(() => {
        const target = editor();
        const char = trigger ?? rules()[0]?.char;
        if (!target || !char) {
          return false;
        }
        if (levels.caret() === null) {
          target.element?.focus();
        }
        // Types the trigger at the caret, unless a match for it is there already.
        if (levels.matchAtCaret()?.match.trigger !== char) {
          const at = levels.caret();
          if (at === null) {
            return false;
          }
          select.write({ start: at, end: at }, char);
        }
        return levels.reopen('imperative');
      }, signal);
    },
    close: (reason: TriggerMenuOpenChangeReason = 'imperative', event?: Event) =>
      moving(() => levels.end(reason, event)),
    getQuery: () => store.get().query,
    getMatch(): TriggerMatch | null {
      const level = levels.current();
      return level
        ? { ...level.match, end: levels.caret() ?? level.match.end, query: store.get().query }
        : null;
    },
    insert(content: string | TokenInsert) {
      if (levels.caret() === null) {
        editor()?.element?.focus();
      }
      const at = levels.caret();
      if (at === null) {
        return false;
      }
      const level = levels.current();
      select.write({ start: level ? level.match.start : at, end: at }, content);
      if (level) {
        levels.end('item-press');
      }
      return true;
    },
    choose(value: string) {
      const entry = store.get().open && levels.current() ? listbox.find(value) : undefined;
      if (!entry || listbox.disabled(entry)) {
        return false;
      }
      select.choose(value);
      return true;
    },
    focus: () => editor()?.element?.focus(),
    /** @internal Used by slots, adapters and the agent. */
    internal: {
      options,
      editor,
      choose: (key: string, event?: MouseEvent | KeyboardEvent) => select.choose(key, event),
      listQuery,
      onKeyDown,
      fieldAttrs,
      itemCount: () => listbox.entries().length,
      announceState,
      settle: () => {
        closedEmpty = false;
        settle('input-change');
      },
      keyOf: toKey,
      // The list is named like the field: by its labels, or its own aria-label.
      // Not by the field itself, whose name as a reference would be its text.
      listLabel(): Record<string, string> {
        const el = editor()?.element;
        if (!el) {
          return {};
        }
        const labelledBy = el.getAttribute('aria-labelledby');
        if (labelledBy) {
          return { 'aria-labelledby': labelledBy };
        }
        const { HTMLInputElement, HTMLTextAreaElement } = viewOf(el);
        const labels = Array.from(
          el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement
            ? (el.labels ?? [])
            : [],
        );
        if (labels.length) {
          return {
            'aria-labelledby': labels
              .map((label, index) => {
                label.id ||= `${id}-label-${index}`;
                return label.id;
              })
              .join(' '),
          };
        }
        const label = el.getAttribute('aria-label');
        return label ? { 'aria-label': label } : {};
      },
      anchorRect,
      caretRect(): TextRect | null {
        const at = levels.caret();
        return at === null ? null : (editor()?.rectAt(at) ?? null);
      },
      // TriggerMenuInput builds the editor for its field.
      setOwnEditor(
        next: TextEditorAdapter | undefined,
        field: 'input' | 'multiline' = 'multiline',
      ) {
        ownEditor = next;
        store.set({ field });
        follow();
      },
      // While an empty part is rendered, no matches keeps the menu open.
      countEmptyPart(delta: 1 | -1) {
        empties += delta;
        if (delta > 0) {
          closedEmpty = false;
        }
        queueMicrotask(() => {
          const { open, settled } = store.get();
          if (delta < 0 && !empties && !open && !settled) {
            closedEmpty = true;
          }
          const hasEmpty = empties > 0;
          if (store.get().hasEmpty === hasEmpty) {
            return;
          }
          store.set({ hasEmpty });
          if (!hasEmpty && store.get().open) {
            settle('input-change');
          }
        });
      },
      isEmpty: (state: TriggerMenuState) =>
        (options().status ?? state.loading) !== 'loading' &&
        (!!state.items || state.settled) &&
        !listbox.entries().length,
      itemProps: (key: string) => itemPropsByKey.get(key),
      setItemProps(key: string, props: ItemMeta) {
        itemPropsByKey.set(key, props);
      },
      forgetItem(key: string) {
        itemPropsByKey.delete(key);
      },
      bindList(el: HTMLElement) {
        listEl = el;
        const unflag = flagWhileBound(store, 'listed');
        return () => {
          unflag();
          if (listEl === el) listEl = undefined;
        };
      },
      bindStatus(el: HTMLElement, text: boolean) {
        statusEl = el;
        statusText = text;
        announceState();
        return () => {
          if (statusEl === el) statusEl = undefined;
        };
      },
      setStatusText(text: boolean) {
        statusText = text;
      },
      bindContent(el: HTMLElement, props: () => ContentProps) {
        presence.see(el);
        contentEl = el;
        let active = true;
        // Items bind in the same commit. A microtask later, an empty list is really empty.
        queueMicrotask(() => {
          if (!active) {
            return;
          }
          store.set({ settled: true });
          closedEmpty = false;
          settle('input-change');
        });
        const stop = whileOpen(store, () => {
          // The trigger's place in the text, read every frame. While the editor
          // loses focus for a moment, the list stays where it was.
          let last = { x: 0, y: 0, width: 0, height: 0 };
          const anchor = {
            getBoundingClientRect: () => {
              last = anchorRect() ?? last;
              return asRect(last);
            },
            contextElement: editor()?.element,
          };
          const { side = 'bottom', align = 'start', sideOffset, alignOffset } = props();
          const placement: Placement = align === 'center' ? side : `${side}-${align}`;
          const unposition = autoPosition(anchor, el, {
            placement,
            gutter: sideOffset ?? 4,
            offset: { crossAxis: alignOffset ?? 0 },
            overflowPadding: props().collisionPadding,
          });
          const layer = pushLayer({
            preset: 'popover',
            owner: 'trigger-menu',
            element: el,
            // The overlay it renders in, like a dialog around the editor (`useLayerParent`).
            parent: () => props().parentLayer?.() ?? null,
            // The editor isn't outside: a press in it moves the caret, which decides.
            inside: () => {
              const field = editor()?.element;
              return field ? [field] : [];
            },
            // No close watcher (`back`), as UI SDK's (ae79760a).
            onDismiss: (reason: Exclude<LayerDismissReason, 'back'>, event?: Event) =>
              levels.end(dismissed(reason), event, { dismiss: reason === 'escape-key' }),
          });
          return () => {
            layer.remove();
            unposition();
          };
        });
        return () => {
          active = false;
          stop();
          stopExit(el);
          store.set({ settled: false });
          if (contentEl === el) contentEl = undefined;
        };
      },
    },
  };
}

// Our layers' dismissals as upstream's reasons: only a parent's close has none of its own.
const dismissed = (reason: Exclude<LayerDismissReason, 'back'>) =>
  reason === 'parent-close' ? 'imperative' : reason;

/**
 * The api with the listbox engine and the slots' helpers (R351).
 * @internal
 */
export type TriggerMenuInternals = TriggerMenuApi & ReturnType<typeof triggerMenuApi>;

type Api = TriggerMenuInternals;
type State = TriggerMenuState;

// Upstream `pressKeepsFocus`: a press on the list keeps focus, the caret and the on-screen keyboard in the editor.
const keepFocus = (event: Event) => event.preventDefault();

// The data list the content shows while there are no items, one array so its identity never changes.
const NO_ITEMS: TriggerMenuData = [];

const contentState = (state: State, view: { api: Api }) => ({
  open: state.open,
  trigger: state.trigger,
  query: state.query,
  argument: state.argument,
  status: view.api.internal.options().status ?? state.loading,
  items: view.api.listbox.visibleData()?.list ?? NO_ITEMS,
});

const itemSlot: SlotDefinition<State, Api, unknown, ItemMeta> = {
  props: slotProps<ItemMeta>({
    value: true,
    label: true,
    keywords: 'list',
    disabled: true,
    index: 'number',
    onSelect: 'action',
    // Passed by renderers, from the group it's inside.
    group: { kind: 'string', from: 'group.id' },
  }),
  role: 'option',
  focus: 'active-descendant',
  state: (state, { key, props }) => ({
    highlighted: state.highlighted === key,
    disabled: !!props.disabled,
  }),
  attrs: (state, view) => {
    const key = String(view.key);
    const on = state.highlighted === key;
    return {
      id: view.id('item', key),
      'aria-disabled': view.props.disabled ? 'true' : undefined,
      'aria-selected': on ? 'true' : 'false',
      ...positionAttrs(view.props.index, view.api.listbox),
      'data-highlighted': on ? '' : undefined,
      hidden: view.api.listbox.matches(key, view.props) ? undefined : true,
      'data-disabled': view.props.disabled ? '' : undefined,
    };
  },
  on: {
    pointerdown: keepFocus,
    mousedown: keepFocus,
    pointermove(event, { api, key, store }) {
      if (event.pointerType === 'touch' || !store.get().open) {
        return;
      }
      if (store.get().highlighted !== key) {
        api.listbox.highlight(String(key), { event });
      }
    },
  },
  press: ({ api, key }, event) => api.internal.choose(String(key), event),
  bind(el, { api, key, props }) {
    const own = String(key);
    api.internal.setItemProps(own, props);
    const unregister = api.listbox.register(own, el, () => {
      const latest = api.internal.itemProps(own) ?? props;
      return {
        value: latest.value,
        label: latest.label,
        keywords: latest.keywords,
        disabled: latest.disabled,
        group: latest.group,
        index: latest.index,
      };
    });
    return () => {
      unregister();
      api.internal.forgetItem(own);
    };
  },
  update: (_el, { api, key, props }) => api.internal.setItemProps(String(key), props),
};

/**
 * Trigger menu: `@` and `/` suggestions anchored in an editor's text. The editor is a
 * `TriggerMenuInput`'s field, a `TokenInputEditor` or any `TextEditorAdapter`; focus stays in it
 * while arrows move a highlight, Enter or Tab inserts the item, and items can ask for arguments,
 * like `/model <name>`. Page text in it is data.
 * @experimental
 */
export const triggerMenu = definePrimitive({
  name: 'trigger-menu',
  state: initialTriggerMenuState,
  sync: syncTriggerMenuState,
  controlled: ['open'],
  options: {
    triggers: 'value',
    editor: 'value',
    open: 'boolean',
    onOpenChangeComplete: 'callback',
    onQueryChange: 'callback',
    onSelect: 'action',
    pendingAnnouncement: 'string',
    status: 'string',
    autoHighlight: 'boolean',
    onHighlight: 'callback',
    loop: 'boolean',
    shortcut: 'string',
  },
  api: (ctx: PrimitiveContext<TriggerMenuOptions, TriggerMenuState>): TriggerMenuInternals =>
    triggerMenuApi(ctx),
  agent: {
    actions: {
      setOpen: (api, open: boolean) => api.setOpen(open),
      insert: (api, content: string | TokenInsert) => api.insert(content),
      choose: (api, value: string) => api.choose(value),
    },
  },
  slots: {
    // Ours: the parts' scope; it renders nothing of its own.
    root: {},
    // A <textarea> by default, or an <input> through custom rendering.
    input: {
      focus: 'native',
      state: state => ({ open: state.open, trigger: state.trigger }),
      attrs: (state, view) => {
        const { 'aria-expanded': expanded, ...field } = view.api.internal.fieldAttrs(
          state,
          state.field,
          view.id,
        );
        return {
          role: state.field === 'input' ? 'combobox' : undefined,
          ...field,
          'aria-expanded': expanded,
          'data-trigger': state.trigger ?? undefined,
          'data-state': state.open ? 'open' : 'closed',
        };
      },
      on: {
        keydown: (event, { api }) => api.internal.onKeyDown(event),
      },
      bind(el, { api }) {
        // Ours: a part rendered as anything else, like a test's markup, builds no editor.
        if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
          return;
        }
        api.internal.setOwnEditor(
          textFieldAdapter(el),
          el.localName === 'input' ? 'input' : 'multiline',
        );
        return () => api.internal.setOwnEditor(undefined);
      },
    },
    // The popup the list opens in. It's the listbox itself until a list part renders inside it.
    content: {
      props: slotProps<ContentProps>({
        side: 'string',
        align: 'string',
        sideOffset: 'number',
        alignOffset: 'number',
        collisionPadding: 'number',
        keepMounted: 'boolean',
        parentLayer: true,
      }),
      present: (state, view) => state.mounted || !!view.props.keepMounted,
      state: contentState,
      attrs: (state, view) => ({
        id: view.id('content'),
        role: state.listed ? 'presentation' : 'listbox',
        ...(state.listed ? {} : view.api.internal.listLabel()),
        'aria-busy': !state.listed && state.loading === 'loading' ? 'true' : undefined,
        'data-state': state.open ? 'open' : 'closed',
        'data-trigger': state.trigger ?? undefined,
        hidden: state.mounted ? undefined : true,
      }),
      on: { pointerdown: keepFocus, mousedown: keepFocus },
      bind: (el, ctx) => {
        let props = ctx.props;
        const unbind = ctx.api.internal.bindContent(el, () => props);
        contentProps.set(el, next => {
          props = next;
        });
        return () => {
          contentProps.delete(el);
          unbind();
        };
      },
      update: (el, ctx) => {
        contentProps.get(el)?.(ctx.props);
        contentUpdate(el, ctx);
      },
    },
    list: {
      props: slotProps<ListProps>({ itemProps: true }),
      role: 'listbox',
      state: contentState,
      attrs: (state, view) => ({
        id: view.id('list'),
        ...view.api.internal.listLabel(),
        'aria-busy': state.loading === 'loading' ? 'true' : undefined,
      }),
      bind: (el, { api }) => api.internal.bindList(el),
    },
    item: itemSlot,
    // An icon inside a suggestion.
    'item-icon': itemIconPart<State, Api>(optionIcon),
    group: optionGroupPart<State, Api>(),
    'group-label': groupLabelPart<State, Api>(),
    // A listbox may only hold options and groups, so separators are hidden from assistive technology.
    separator: {
      role: 'none',
      attrs: (state, { api }) => ({
        'aria-hidden': 'true',
        hidden: api.internal.listQuery() && !state.items ? true : undefined,
      }),
    },
    // Shown while no item matches. Rendering it keeps the menu open with no matches.
    empty: {
      role: 'status',
      state: (state, { api }) => ({
        loading: (api.internal.options().status ?? state.loading) === 'loading',
        empty: api.internal.isEmpty(state),
        query: state.query,
      }),
      attrs: (state, { api }) => ({
        'aria-live': 'polite',
        'aria-atomic': 'true',
        'data-empty': api.internal.isEmpty(state) ? '' : undefined,
        'data-loading': state.loading === 'loading' ? '' : undefined,
      }),
      bind(_el, { api }) {
        api.internal.countEmptyPart(1);
        return () => api.internal.countEmptyPart(-1);
      },
    },
    // A polite status outside the popup. Without content of its own, it says the
    // count and the keys, a moment after typing pauses.
    status: {
      props: slotProps<TextProps>({ text: 'boolean' }),
      role: 'status',
      state: (state, { api }) => ({
        open: state.open,
        status: api.internal.options().status ?? state.loading,
        loading: (api.internal.options().status ?? state.loading) === 'loading',
        count: api.internal.itemCount(),
        argument: state.argument,
      }),
      attrs: () => ({ 'aria-live': 'polite', 'aria-atomic': 'true' }),
      bind: (el, { api, props }) => api.internal.bindStatus(el, !!props.text),
      update: (_el, { api, props }) => api.internal.setStatusText(!!props.text),
    },
    // Ghost text for the arguments still to type, drawn at the caret.
    hint: {
      props: slotProps<TextProps>({ text: 'boolean' }),
      present: state => !!state.hint,
      state: state => ({ argument: state.argument, hint: state.hint }),
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind(el, { api, props, store }) {
        const computed = getComputedStyle(el);
        el.style.pointerEvents = 'none';
        const write = () => {
          if (props.text && el.textContent !== store.get().hint) {
            el.textContent = store.get().hint;
          }
        };
        write();
        let last = { x: 0, y: 0, width: 0, height: 0 };
        const unsubscribe = store.subscribe(write);
        // After the caret, which is its left in right-to-left text.
        const stop = autoPosition(
          {
            getBoundingClientRect: () => {
              last = api.internal.caretRect() ?? last;
              return asRect(last);
            },
          },
          el,
          {
            placement: computed.direction === 'rtl' ? 'left' : 'right',
            gutter: 2,
            overflowPadding: 0,
            strategy: 'fixed',
          },
        );
        return () => {
          unsubscribe();
          stop();
        };
      },
    },
  },
});

// Ours: the content's latest props, for the position it reads each time it opens.
const contentProps = new WeakMap<HTMLElement, (props: ContentProps) => void>();
