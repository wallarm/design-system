// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Upstream `components/autocomplete/{autocomplete,autocomplete-api,autocomplete-parts}.ts` in one
// file. Ours: positional writes (`setValue(value, reason = 'imperative', event?)`, R337); the
// popup is our overlay, wired as `selectPrimitive.ts` wires it (R338): `pushLayer`,
// `autoPosition` (bottom start, 4px off the field, upstream's defaults), `trackPresence`,
// `whileOpen`, `overlayOpen`; no sheets, `modal`, `presentation`, `arrow`, `viewport` or `header`,
// and no controller (our kernel's `controller` option drives the api). Without a derive pass,
// a controlled close and new data settle the highlight from store subscribers in the same write
// (`deriveOpen`, `deriveFromOptions`). The item text and item icon parts are flat slots (R339).
// Autocomplete: a text field that suggests as you type. The text is the
// value, free as any input's, and choosing a suggestion only fills it in. It
// can complete inline, with the rest of the first match selected after the
// caret, and it takes part in forms as the text field it is. It's built on
// the listbox engine Combobox uses.

import { afterReset, watchFieldsets } from '../../behaviors/fields-and-forms/form';
import type { AsyncOptionsStatus } from '../../behaviors/lists/asyncOptions';
import {
  escapeLayer,
  type Layer,
  type LayerDismissReason,
  pushLayer,
} from '../../behaviors/popups-and-layers/layers';

type ContentProps = { parentLayer?: () => Layer | null };

import { autoPosition } from '../../behaviors/popups-and-layers/position';
import {
  type AutocompleteCoreState,
  createAutocompleteCore,
  fieldPart,
  type HighlightCause,
  optionPart,
  type SearchFilter,
} from '../../collections/autocompleteCore';
import { composingInput, endComposition } from '../../collections/composition';
import { listName } from '../../collections/fieldName';
import { itemIconPart, optionIcon } from '../../collections/itemIcon';
import { highlightFromCode, type Listbox } from '../../collections/listboxEngine';
import { listKeyDown } from '../../collections/listboxKeyboard';
import { noListing } from '../../collections/listboxListing';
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
  optionSeparatorPart,
  statusPart,
  submitImplicitly,
} from '../../collections/listboxParts';
import {
  itemTextPart,
  type ListAnnouncement,
  opensIntoList,
} from '../../collections/listboxSearch';
import type { ListData } from '../../collections/listData';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { isComposing } from '../../kernel/events';
import { restoreFocus } from '../../kernel/modality';
import { viewOf } from '../../kernel/narrow';
import type {
  ChangeDetails,
  ListHighlightDetails,
  PrimitiveContext,
  TextChangeDetails,
} from '../../kernel/types';
import { normalize } from '../../text/typeahead';
import {
  contentUpdate,
  type OpenOptions,
  type OpenResult,
  type OverlayState,
  overlayOpen,
  stopExit,
  trackPresence,
  whileOpen,
} from '../overlay/overlay';

/**
 * Why the text changed. Arrow keys fill in the highlighted suggestion with
 * `inlineComplete`, and Escape takes an inline completion back out.
 * @experimental
 */
export type AutocompleteValueChangeReason =
  | 'input-change'
  | 'item-press'
  | 'list-navigation'
  | 'escape-key'
  | 'clear-press'
  | 'reset'
  | 'imperative';

/**
 * Why the suggestions opened or closed (upstream's, minus the sheet's `back` and `swipe`).
 * @experimental
 */
export type AutocompleteOpenChangeReason =
  | 'trigger-press'
  | 'trigger-focus'
  | 'input-change'
  | 'input-commit'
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
const AUTOCOMPLETE_OPEN_CHANGE_REASONS = {
  'trigger-press': 0,
  'trigger-focus': 0,
  'input-change': 0,
  'input-commit': 0,
  'item-press': 0,
  'outside-press': 0,
  'escape-key': 0,
  back: 0,
  'close-press': 0,
  'focus-out': 0,
  'window-blur': 0,
  'anchor-hidden': 0,
  imperative: 0,
} satisfies Record<AutocompleteOpenChangeReason, 0>;

/**
 * What `onValueChange` receives after the text.
 * @experimental
 */
export type AutocompleteValueChangeDetails = TextChangeDetails<AutocompleteValueChangeReason> & {
  /** The suggestion chosen, for `"item-press"`, so two with the same label can be told apart. */
  item?: { value: string; label: string };
};

/**
 * What `onSubmit` receives besides the text.
 * @experimental
 */
export type AutocompleteSubmitDetails = {
  /** The key press or click that submitted. Call `event.preventDefault()` to keep the form from submitting. */
  event?: Event;
};

/**
 * The options `autocomplete` takes. A component takes them as props on its root.
 * @experimental
 */
export interface AutocompleteOptions {
  /** The text. Pass it to control it. */
  value?: string;
  /** The text at first, when uncontrolled. A form reset returns to it. */
  defaultValue?: string;
  /** Runs when the text wants to change: typing, choosing a suggestion, a Clear part, a form reset or the api. `details.cancel()` keeps it as it was. */
  onValueChange?: (value: string, details: AutocompleteValueChangeDetails) => void;
  /** Whether the suggestions are open. Pass it to control them. */
  open?: boolean;
  /** Whether the suggestions start open, when uncontrolled. Defaults to false. */
  defaultOpen?: boolean;
  /** Runs when the suggestions want to open or close. `details.reason` says why, and `details.cancel()` stops it. */
  onOpenChange?: (open: boolean, details: ChangeDetails<AutocompleteOpenChangeReason>) => void;
  /** Runs once the suggestions have finished opening or closing, after any animation. */
  onOpenChangeComplete?: (open: boolean) => void;
  /**
   * Runs with the text when Enter is pressed with no suggestion highlighted, or after choosing one
   * with `submitOnSelect`. The surrounding form submits next, unless the event's `preventDefault()` is called.
   */
  onSubmit?: (value: string, details: AutocompleteSubmitDetails) => void;
  /** The suggestions as data, filtered without rendering every one. */
  items?: ListData;
  /** Suggestions shown instead of `items` while the field is empty, like recent searches, with `openOnFocus`. Needs `items`. */
  emptyItems?: ListData;
  /**
   * How typing narrows the suggestions: `"contains"`, `"startsWith"`, `"fuzzy"`, a function of the
   * item and the text, or `false` to keep every one, for results a server already filtered.
   * Defaults to `"contains"`.
   */
  filter?: SearchFilter;
  /**
   * Whether typing completes the text with the first suggestion that starts with it, with the rest
   * selected after the caret: ArrowRight or End accepts it, Backspace and Escape take it back out,
   * and arrow keys fill in the suggestion they highlight. Defaults to false.
   */
  inlineComplete?: boolean;
  /** Whether the first suggestion is highlighted while typing, so Enter chooses it. Defaults to false. */
  autoHighlight?: boolean;
  /** Whether the suggestions open when the field gets focus, even before anything is typed. Defaults to false. */
  openOnFocus?: boolean;
  /** Whether choosing a suggestion submits, like a search box: `onSubmit` runs, then the form submits. Defaults to false. */
  submitOnSelect?: boolean;
  /** Whether results are loading or failed, for the empty and status parts. Sets `aria-busy` on the list while loading. Defaults to `"idle"`. */
  status?: AsyncOptionsStatus;
  /** Runs when the highlight moves, with the suggestion's index among the visible ones, so a virtualized list can scroll to it. */
  onHighlight?: (value: string | null, details: ListHighlightDetails) => void;
  /** Runs when the highlight or scrolling reaches the last suggestion, so the next page can load. */
  onLoadMore?: () => void;
  /** What screen readers hear after typing pauses, when no `AutocompleteStatus` is rendered. Return null for nothing. Defaults to "3 results", "No results" or "Loading". */
  announcement?: (change: ListAnnouncement) => string | null | undefined;
  /** Whether arrow keys wrap from the last suggestion to the first. Defaults to true. */
  loop?: boolean;
  /** Disables the field like a native input: it can't be focused or changed, and its text isn't submitted. */
  disabled?: boolean;
  /** Keeps the field focusable and its text submitted, but stops changes. */
  readOnly?: boolean;
  /** Blocks form submission while the field is empty, with the browser's own message. */
  required?: boolean;
  /** The name the text submits under. */
  name?: string;
  /** The id of a form to belong to, when the field isn't inside that form. */
  form?: string;
}

/** @experimental */
export type AutocompleteState = OverlayState &
  AutocompleteCoreState & {
    /** The text, with an inline completion if one shows. */
    value: string;
    /** What the user typed, which filters the list. It differs from the value while an inline completion or a highlighted suggestion fills the field. */
    query: string;
    /** @internal The text the list filters by while an input method composes. */
    composingFrom: string | null;
    /** @internal The value a form reset returns to. */
    initial: string;
    /** @internal Whether the list part is in the page. */
    listed: boolean;
    /** @internal Whether the label part is in the page. */
    labeled: boolean;
    /** Whether typing completes inline, which the field announces. */
    inline: boolean;
    disabled: boolean;
    /** Disabled by a `<fieldset>`. */
    formDisabled: boolean;
    readOnly: boolean;
    required: boolean;
    name: string | undefined;
    form: string | undefined;
  };

/**
 * `autocomplete`'s api.
 * @experimental
 */
export interface AutocompleteApi {
  /** Changes the text, which filters the suggestions. Returns false when canceled or nothing changed. */
  setValue(value: string, reason?: AutocompleteValueChangeReason, event?: Event): boolean;
  /** Opens or closes the suggestions. Returns false when canceled or already so. */
  setOpen(open: boolean, reason?: AutocompleteOpenChangeReason, event?: Event): boolean;
  /** Opens the suggestions, and resolves once they close, with why and how. */
  open(options?: OpenOptions): Promise<OpenResult<AutocompleteOpenChangeReason>>;
  /** Empties the field. */
  clear(event?: Event): void;
  /** Highlights the suggestion with this value in the open list, or none with null. */
  highlight(value: string | null): void;
}

// The parts around the list. Presses on them don't dismiss it, and focus moving among them doesn't close it.
const controlSlots = ['control', 'input', 'trigger', 'clear', 'label'] as const;

const autocompleteState = (options: AutocompleteOptions): AutocompleteState => {
  const value = options.value ?? options.defaultValue ?? '';
  const open = options.open ?? options.defaultOpen ?? false;
  return {
    open,
    mounted: open,
    value,
    query: value,
    composingFrom: null,
    initial: options.defaultValue ?? '',
    highlighted: null,
    items: options.items,
    status: options.status ?? 'idle',
    listed: false,
    labeled: false,
    fieldName: null,
    inline: !!options.inlineComplete,
    disabled: !!options.disabled,
    formDisabled: false,
    readOnly: !!options.readOnly,
    required: !!options.required,
    name: options.name,
    form: options.form,
    mounts: 0,
    settled: false,
    focusInList: false,
    groupLabels: [],
    listing: noListing,
  };
};

const syncAutocompleteState = (options: AutocompleteOptions): Partial<AutocompleteState> => ({
  items: options.items,
  status: options.status ?? 'idle',
  inline: !!options.inlineComplete,
  disabled: !!options.disabled,
  readOnly: !!options.readOnly,
  required: !!options.required,
  name: options.name,
  form: options.form,
  ...(options.defaultValue === undefined ? {} : { initial: options.defaultValue }),
  // A controlled close clears the highlight in the same pass (upstream `deriveOpen`).
  ...(options.open === false ? { highlighted: null, focusInList: false } : {}),
});

function autocompleteApi(ctx: PrimitiveContext<AutocompleteOptions, AutocompleteState>) {
  const { store, options } = ctx;
  const presence = trackPresence(ctx);
  const change = createChange(ctx);
  // The text this autocomplete asked for last. Any other that arrives, like
  // from a controlled prop, also becomes what filters.
  let requested = store.get().value;
  // The highlight to place once the list has mounted, after an arrow key opened it.
  let pendingHighlight: 'first' | 'last' | null = null;
  // Ours: the bound elements of the parts around the list, and the content.
  const controls = new Map<string, Set<HTMLElement>>();
  let content: HTMLElement | null = null;
  let list: HTMLElement | null = null;

  const inputElement = () => {
    const [el] = controls.get('input') ?? [];
    return el instanceof viewOf(el).HTMLInputElement ? el : undefined;
  };
  const contentElement = () => content ?? undefined;
  const editable = () => {
    const state = store.get();
    return !isDisabled(state) && !state.readOnly;
  };
  const completes = () => !!options().inlineComplete;

  // The first suggestion whose label starts with the text, for inline completion.
  function completionFor(text: string, listbox: Listbox) {
    const needle = normalize(text);
    if (!needle) {
      return undefined;
    }
    return listbox
      .entries()
      .find(entry => !listbox.disabled(entry) && normalize(entry.label).startsWith(needle));
  }

  const core = createAutocompleteCore<AutocompleteState, AutocompleteValueChangeReason>(ctx, {
    query: () => store.get().composingFrom ?? store.get().query,
    items: () => store.get().items,
    emptyItems: () => options().emptyItems,
    filter: () => options().filter ?? 'contains',
    autoHighlight: () => (options().autoHighlight || completes() ? 'typing' : false),
    preferred: listbox =>
      completes() ? completionFor(store.get().query, listbox)?.key : undefined,
    highlight(key: string | null, why: HighlightCause | null) {
      core.listbox.highlight(key, { event: why?.event });
      // Arrow keys fill in what they highlight, with inline completion.
      if (key !== null && completes() && why?.reason === 'list-navigation') {
        fillIn(key, why.event);
      }
    },
    open(event, edge) {
      if (!event.altKey) {
        pendingHighlight = edge;
      }
      show(event);
    },
    onHighlight: (key, index, event) => options().onHighlight?.(key, { index, event }),
    container: () => list ?? contentElement(),
    scrollRoot: contentElement,
  });

  // A touch press on the list, whose field may blur before the tap's click (2b8c1074).
  const touchPress = createTouchPress();
  const ownsElement = (target: Node) =>
    controlSlots.some(slot => [...(controls.get(slot) ?? [])].some(el => el.contains(target)));

  // Ours (upstream `createPopup`): opens or closes through `onOpenChange`.
  const setOpen = (
    open: boolean,
    reason: AutocompleteOpenChangeReason = 'imperative',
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
      // since it ignores aria-activedescendant. A tap on the field is for typing.
      store.set({ focusInList: opensIntoList(event) && event?.target !== inputElement() });
      return change('open', true, { reason, event });
    }
    // Focus is in the field already, unless it left or a screen reader moved it into the list.
    const inList = store.get().focusInList && !!contentElement()?.contains(document.activeElement);
    const done = change('open', false, { reason, event });
    const input = inputElement();
    if (done && inList && input && !store.get().open) {
      restoreFocus(input);
    }
    return done;
  };
  const show = (event?: Event, reason?: AutocompleteOpenChangeReason) =>
    setOpen(true, reason ?? (event ? 'trigger-press' : 'imperative'), event);
  const hide = (reason: AutocompleteOpenChangeReason, event?: Event) =>
    setOpen(false, reason, event);

  // The open state's side effects: the content mounts as it opens, and a close drops the highlight.
  ctx.onConnect(() => {
    let { open } = store.get();
    return store.subscribe(() => {
      const state = store.get();
      if (state.open === open) {
        return;
      }
      open = state.open;
      if (open && !state.mounted) {
        store.set({ mounted: true });
      }
      if (!open) {
        pendingHighlight = null;
        store.set({ highlighted: null, focusInList: false });
      }
    });
  });

  // A change to the text. `query` is what filters, which is the text unless
  // a suggestion fills the field in. Returns whether it went through.
  function setValue(
    value: string,
    reason: AutocompleteValueChangeReason,
    {
      event,
      query = value,
      item,
      composing = false,
    }: {
      event?: Event;
      query?: string;
      item?: { value: string; label: string };
      composing?: boolean;
    } = {},
  ) {
    const state = store.get();
    if ((isDisabled(state) || state.readOnly) && reason !== 'reset') {
      return false;
    }
    requested = value;
    core.cause(reason, event);
    if (
      value === state.value ||
      change('value', value, { reason, event, composing, ...(item && { item }) })
    ) {
      // A value that `onValueChange` set in its place stored its own query.
      if (requested === value) {
        store.set({ query });
      }
      return true;
    }
    // Canceled: the field shows the value it had.
    const input = inputElement();
    if (input && input.value !== state.value) {
      input.value = state.value;
    }
    return false;
  }

  // The user typed. The text filters, the suggestions open, and with
  // `inlineComplete` an insertion at the end completes the first match,
  // keeping the case the user typed, with the rest selected.
  function typed(input: HTMLInputElement, event?: Event) {
    if (!editable()) {
      return;
    }
    const text = input.value;
    const insertion: Partial<InputEvent> | undefined = event;
    const completing =
      completes() &&
      !(insertion && isComposing(insertion)) &&
      !!insertion?.inputType?.startsWith('insert') &&
      insertion.inputType !== 'insertReplacementText' &&
      input.selectionEnd === text.length;
    const match = completing ? completionFor(text, core.listbox) : undefined;
    const completed = match ? text + match.label.slice(text.length) : text;
    const composing = composingInput(store, event, () => store.get().query);
    if (!setValue(completed, 'input-change', { event, query: text, composing })) {
      return;
    }
    if (match && completed !== text) {
      input.value = completed;
      input.setSelectionRange(text.length, completed.length);
    }
    // Text typed before the script ran opens the list only while it has focus.
    if (!store.get().open && (event || input.matches(':focus'))) {
      if (text) {
        pendingHighlight = 'first';
      }
      show(event, 'input-change');
    }
  }

  // Fills the field with a suggestion, as arrow keys do with `inlineComplete`.
  // The typed part stays what filters, and the rest is selected.
  function fillIn(key: string, event?: Event) {
    const label = core.listbox.find(key)?.label;
    const input = inputElement();
    const { query } = store.get();
    if (label === undefined || !setValue(label, 'list-navigation', { event, query })) {
      return;
    }
    if (!input) {
      return;
    }
    input.value = label;
    const start = normalize(label).startsWith(normalize(query)) ? query.length : label.length;
    input.setSelectionRange(start, label.length);
  }

  function submit(event?: Event, value = store.get().value) {
    options().onSubmit?.(value, { event });
    return !event?.defaultPrevented;
  }

  // Choosing fills the field with the suggestion's label and closes the list.
  // A controlled value arrives after the event, so this returns the chosen text.
  function choose(key: string, event?: Event) {
    const entry = core.listbox.find(key);
    if (!entry || core.listbox.disabled(entry) || !editable()) {
      return false;
    }
    const chosen = setValue(entry.label, 'item-press', {
      event,
      item: { value: entry.key, label: entry.label },
    })
      ? requested
      : store.get().value;
    const input = inputElement();
    if (input && input.value !== chosen) {
      input.value = chosen;
    }
    hide('item-press', event);
    return chosen;
  }

  // A press on a suggestion. With `submitOnSelect`, the form submits, as Enter would.
  function press(key: string, event?: Event) {
    const chosen = choose(key, event);
    if (chosen === false || !options().submitOnSelect) {
      return;
    }
    if (submit(event, chosen)) {
      submitImplicitly(inputElement()?.form);
    }
  }

  function onEnter(event: KeyboardEvent) {
    const { open, highlighted } = store.get();
    if (open && highlighted !== null) {
      const el = core.listbox.element(highlighted);
      // Links follow themselves, so routers and modifier keys work.
      if (el?.matches('a[href]')) {
        event.preventDefault();
        return el.click();
      }
      const chosen = choose(highlighted, event);
      if (chosen === false) {
        return event.preventDefault();
      }
      // A chosen suggestion submits only with `submitOnSelect`. Otherwise Enter only fills it in.
      if (!options().submitOnSelect || !submit(event, chosen)) {
        event.preventDefault();
      }
      return;
    }
    if (open) {
      hide('input-commit', event);
    }
    // The browser submits the form next, unless `onSubmit` stops it.
    if (!submit(event)) {
      event.preventDefault();
    }
  }

  // An inline completion or a filled-in suggestion comes back out when Escape closes the list.
  function takeBack(event?: Event) {
    const { value, query } = store.get();
    if (value !== query && setValue(query, 'escape-key', { event })) {
      const input = inputElement();
      if (input) {
        input.value = query;
      }
    }
  }

  function onInputKeyDown(event: KeyboardEvent) {
    // Ours: upstream's kernel drops a key an input method is composing with before any handler.
    if (isComposing(event)) {
      return;
    }
    if (core.navigate(event)) {
      return;
    }
    const { open, value, query } = store.get();
    switch (event.key) {
      case 'ArrowUp':
        // Alt+ArrowUp closes, as the APG asks.
        if (event.altKey && open) {
          event.preventDefault();
          hide('escape-key', event);
        }
        return;
      case 'ArrowDown':
        // Alt+ArrowDown opens without moving the highlight.
        if (event.altKey && !open) {
          event.preventDefault();
          show(event);
        }
        return;
      case 'Enter':
        return onEnter(event);
      case 'ArrowRight':
      case 'End':
        // Moving the caret to the end accepts an inline completion, so Escape keeps it.
        if (completes() && value !== query && !event.shiftKey) {
          core.cause('input-change', event);
          store.set({ query: value });
        }
        return;
      case 'Escape':
        // With the list open, its layer hears Escape first and calls `takeBack` itself.
        if (open) {
          takeBack(event);
        }
        return;
      case 'Tab':
        if (open) {
          hide('focus-out', event);
        }
        return;
      default:
    }
  }

  // A form reset puts the default text back.
  function bindReset(el: HTMLInputElement) {
    const doc = el.ownerDocument;
    const onReset = (event: Event) => {
      // Ours (upstream `keepsValueOnReset`): a controlled value stays the owner's.
      if (event.target !== el.form || options().value !== undefined) {
        return;
      }
      afterReset(event, () => {
        setValue(store.get().initial, 'reset', { event });
        if (el.value !== store.get().value) {
          el.value = store.get().value;
        }
      });
    };
    doc.addEventListener('reset', onReset, { capture: true });
    return () => doc.removeEventListener('reset', onReset, { capture: true });
  }

  // A disabled `<fieldset>` around the field disables it.
  function bindFieldset(el: HTMLElement) {
    const unwatch = watchFieldsets(el, formDisabled => store.set({ formDisabled }));
    return () => {
      unwatch();
      store.set({ formDisabled: false });
    };
  }

  // Where focus goes once the list opens: it stays in the field, unless a
  // screen reader's tap moved it into the list, to the first suggestion.
  function initialFocus() {
    const target = pendingHighlight;
    pendingHighlight = null;
    if (store.get().focusInList) {
      const first = core.listbox.firstEnabled();
      if (first === undefined) {
        contentElement()?.focus({ preventScroll: true });
        return;
      }
      core.listbox.highlight(first, { focus: false });
      (core.listbox.element(first) ?? contentElement())?.focus({ preventScroll: true });
      return;
    }
    // Typing that opened the list highlights its best match, arrow keys the first or last.
    if (target === 'first' && store.get().query) {
      core.settle(true, null);
    } else if (target) {
      core.listbox.highlight(core.listbox.stepKey(target) ?? null);
    }
  }

  // A value from outside, like a controlled prop or the api, also becomes what filters.
  let previousValue = store.get().value;
  store.subscribe(() => {
    const { value } = store.get();
    if (value === previousValue) {
      return;
    }
    previousValue = value;
    if (value === requested) {
      return;
    }
    requested = value;
    store.set({ query: value });
  });

  const api = {
    listbox: core.listbox,
    setValue: (
      value: string,
      reason: AutocompleteValueChangeReason = 'imperative',
      event?: Event,
    ) => value !== store.get().value && setValue(value, reason, { event }),
    setOpen,
    ...overlayOpen<AutocompleteOpenChangeReason>(ctx, setOpen, AUTOCOMPLETE_OPEN_CHANGE_REASONS),
    clear: (event?: Event) => {
      if (store.get().value !== '') {
        setValue('', event ? 'clear-press' : 'imperative', { event });
      }
    },
    highlight: (value: string | null) => {
      if (store.get().open) {
        highlightFromCode(core.listbox, value, store.get().highlighted);
      }
    },
    /** @internal Used by slots and adapters. */
    internal: {
      ...core,
      options,
      show,
      hide,
      press,
      typed,
      onCompositionEnd: (input: HTMLInputElement, event: Event) => {
        if (input.value === store.get().value) {
          endComposition(
            store,
            (_key, value, details, force) => change('value', value, details, force),
            'value',
            input.value,
            event,
          );
        } else {
          typed(input, event);
        }
      },
      onInputKeyDown,
      ownsElement,
      touchPress,
      inputElement,
      contentElement,
      text: (state: AutocompleteState) => state.value,
      // Ours: the parts around the list keep their elements here (upstream `elements`).
      bindControl(slot: string, el: HTMLElement) {
        let set = controls.get(slot);
        if (!set) {
          set = new Set();
          controls.set(slot, set);
        }
        set.add(el);
        return () => {
          controls.get(slot)?.delete(el);
        };
      },
      bindReset,
      bindFieldset,
      bindList(el: HTMLElement) {
        list = el;
        const unflag = flagWhileBound(store, 'listed');
        return () => {
          unflag();
          if (list === el) list = null;
        };
      },
      bindContent(el: HTMLElement, parent: () => Layer | null = () => null) {
        presence.see(el);
        content = el;
        const untouch = bindTouchPress(el, touchPress);
        const stop = whileOpen(store, () => {
          // The box around the field when there is one, else the field (Ark's positioner).
          const anchor = [...(controls.get('control') ?? [])][0] ?? inputElement();
          const unposition = anchor
            ? autoPosition(anchor, el, { placement: 'bottom-start', gutter: 4 })
            : () => undefined;
          const layer = pushLayer({
            preset: 'popover',
            owner: 'autocomplete',
            element: el,
            // The overlay it renders in, like a popover around the field (`useLayerParent`).
            parent,
            inside: () => [...controls.values()].flatMap(set => [...set]),
            onDismiss: (reason: LayerDismissReason, event?: Event) => {
              if (reason === 'escape-key') {
                takeBack(event);
              }
              hide(dismissed(reason), event);
            },
          });
          const unloading = core.loadMore.bind(el);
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
      // Keys in the list, when a screen reader's tap moved real focus there.
      onListKeyDown(event: KeyboardEvent) {
        if (!store.get().focusInList || event.target === inputElement()) {
          return;
        }
        listKeyDown(event, {
          listbox: core.listbox,
          highlighted: store.get().highlighted,
          choose: press,
          focusInput() {
            store.set({ focusInList: false });
            inputElement()?.focus({ preventScroll: true });
          },
        });
      },
    },
  };
  return api;
}

// Our layers' dismissals as upstream's reasons: only a parent's close has none of its own.
const dismissed = (reason: LayerDismissReason) =>
  reason === 'parent-close' ? 'imperative' : reason;

/**
 * The api with the listbox engine and the slots' helpers (R351).
 * @internal
 */
export type AutocompleteInternals = AutocompleteApi & ReturnType<typeof autocompleteApi>;

// The data list the content shows while there are no items, one array so its identity never changes.
const NO_ITEMS: ListData = [];

type Api = AutocompleteInternals;
type State = AutocompleteState;

const field = fieldPart<State, Api>();
const bindControl = (slot: string) => (el: HTMLElement, ctx: { api: Api }) =>
  ctx.api.internal.bindControl(slot, el);
const keepFocus = (event: Event) => event.preventDefault();

/**
 * Autocomplete (APG combobox with list autocomplete): a text field whose text is the value, with
 * suggestions that filter as you type. Focus stays in the field while the arrows move a highlight
 * named by `aria-activedescendant`; Enter or a press fills the field with the highlighted
 * suggestion. `inlineComplete` completes the text with the first match, the rest selected.
 * @experimental
 */
export const autocomplete = definePrimitive({
  name: 'autocomplete',
  state: autocompleteState,
  sync: syncAutocompleteState,
  controlled: ['open', 'value'],
  options: {
    value: 'string',
    open: 'boolean',
    onOpenChangeComplete: 'callback',
    onSubmit: 'callback',
    items: 'value',
    emptyItems: 'value',
    filter: 'value',
    inlineComplete: 'boolean',
    autoHighlight: 'boolean',
    openOnFocus: 'boolean',
    submitOnSelect: 'boolean',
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
  api: (ctx: PrimitiveContext<AutocompleteOptions, AutocompleteState>): AutocompleteInternals =>
    autocompleteApi(ctx),
  agent: {
    actions: {
      setValue: (api, value: string) => api.setValue(value),
      setOpen: (api, open: boolean) => api.setOpen(open),
      clear: api => api.clear(),
    },
  },
  slots: {
    root: {},
    label: {
      attrs: (state, view) => ({
        id: view.id('label'),
        htmlFor: view.id('input'),
        ...formAttrs(state),
      }),
      // A label that isn't a native one for the field focuses it all the same.
      press: ({ api, el }) => {
        if (el instanceof HTMLLabelElement && el.control) {
          return;
        }
        api.internal.inputElement()?.focus();
      },
      bind: (el, ctx) => {
        const unflag = flagWhileBound(ctx.store, 'labeled');
        const unbind = bindControl('label')(el, ctx);
        return () => {
          unflag();
          unbind();
        };
      },
    },
    // The box around the field and its buttons (Ark's `Control`): no role, the field's states.
    control: {
      attrs: state => ({ ...formAttrs(state), 'data-state': state.open ? 'open' : 'closed' }),
      bind: bindControl('control'),
    },
    // The text field. It's the form control, so the text submits under its `name`.
    input: {
      ...field,
      attrs: (state, view) => ({
        ...field.attrs(state, view),
        name: state.name,
        form: state.form,
        'aria-autocomplete': state.inline ? 'both' : 'list',
        'aria-controls': state.mounted ? listId(state, view.id) : undefined,
        'aria-labelledby': state.labeled ? view.id('label') : undefined,
        required: state.required || undefined,
        readOnly: state.readOnly || undefined,
        disabled: state.disabled || undefined,
        'data-state': state.open ? 'open' : 'closed',
        ...formAttrs(state),
      }),
      on: {
        ...field.on,
        keydown: (event, ctx) => {
          field.on.keydown(event, ctx);
          // Escape closes the list before the field's ancestors hear the key (UI SDK f29cbc41).
          const list = ctx.api.internal.contentElement();
          if (list) escapeLayer(list, event);
        },
        focusin: (event, { api, store }) => {
          if (api.internal.options().openOnFocus && !store.get().open) {
            api.internal.show(event, 'trigger-focus');
          }
        },
        focusout: leaveField,
      },
      // A press on the field reopens suggestions that open on focus, like after Escape closed them.
      press: ({ api, store }, event) => {
        if (store.get().open || !api.internal.options().openOnFocus) {
          return;
        }
        api.internal.show(event, 'trigger-press');
      },
      bind: (el, ctx) => {
        const cleanups = [
          field.bind(el, ctx),
          bindControl('input')(el, ctx),
          ...(el instanceof viewOf(el).HTMLInputElement ? [ctx.api.internal.bindReset(el)] : []),
          ctx.api.internal.bindFieldset(el),
        ];
        return () => {
          for (const cleanup of cleanups) cleanup();
        };
      },
    },
    // A button that opens and closes the suggestions. Out of the tab order, since the field already does it.
    trigger: {
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: -1,
        'aria-expanded': String(state.open),
        'aria-controls': state.mounted ? listId(state, view.id) : undefined,
        disabled: isDisabled(state) || undefined,
        'data-state': state.open ? 'open' : 'closed',
        ...formAttrs(state),
      }),
      state: inputState,
      typeOnButtonHost: true,
      on: { pointerdown: keepFocus, mousedown: keepFocus },
      press: ({ api, store }, event) => {
        const input = api.internal.inputElement();
        if (store.get().open) {
          input?.focus({ preventScroll: true });
          api.internal.hide('trigger-press', event);
        } else {
          // Open before focusing, or suggestions that open on focus would open and this press close them.
          api.internal.show(event, 'trigger-press');
          input?.focus({ preventScroll: true });
        }
      },
      bind: bindControl('trigger'),
    },
    // A button that empties the field. Shown while there's text to clear.
    clear: {
      props: slotProps<{ keepMounted?: boolean }>({ keepMounted: true }),
      present: (state, view) =>
        !!view.props.keepMounted || (state.value !== '' && !isLocked(state)),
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
      bind: bindControl('clear'),
    },
    // The popup the list opens in. It's the listbox itself until a list part
    // renders inside it, next to a status.
    content: {
      present: state => state.open || state.mounted,
      state: (state, view) => ({
        open: state.open,
        status: state.status,
        items: view.api.listbox.visibleData()?.list ?? NO_ITEMS,
      }),
      attrs: (state, view) => ({
        id: view.id('content'),
        role: state.listed ? 'presentation' : 'listbox',
        ...(state.listed ? { 'aria-labelledby': undefined } : listName(state, view.id)),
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
      bind: (el, ctx) => ctx.api.internal.bindContent(el, () => ctx.props.parentLayer?.() ?? null),
      update: contentUpdate,
    },
    list: {
      ...listPart<State, Api>(),
      bind: (el, { api }) => api.internal.bindList(el),
    },
    item: optionPart<State, Api>(),
    // The suggestion's text, with what the field's text matched in `<mark>`.
    'item-text': itemTextPart<State, Api>(),
    // An icon inside a suggestion.
    'item-icon': itemIconPart<State, Api>(optionIcon),
    group: optionGroupPart<State, Api>(),
    'group-label': groupLabelPart<State, Api>(),
    separator: optionSeparatorPart<State, Api>(),
    empty: {
      ...emptyPart<State, Api>(),
      bind: (_el, { api }) => api.internal.bindSilencer('empty'),
    },
    status: {
      ...statusPart<State, Api>(),
      bind: (_el, { api }) => api.internal.bindSilencer('status'),
    },
  },
});
