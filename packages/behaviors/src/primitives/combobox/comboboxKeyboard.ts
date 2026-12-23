// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: `show` and `hide` take our positional open writes (`(event, reason)`, `(reason, event)`,
// R337); `isRTL` is the element's computed direction, as `rovingFocus.ts` reads it; a key an input
// method is composing with returns early (upstream's kernel drops it before any handler).
// Combobox's keyboard: keys in the input, which keeps focus while arrows move
// a virtual highlight through the list, keys in the list when a screen reader
// moved real focus there, and keys on chips, which move between them and
// remove them.
import { isApple } from '../../behaviors/focus-and-keys/shortcut';
import { activateOption } from '../../collections/listboxControl';
import type { Listbox, ListEntry } from '../../collections/listboxEngine';
import { listKeyDown, listStep } from '../../collections/listboxKeyboard';
import type { ValueSelection } from '../../collections/listboxValue';
import { isRTL } from '../../kernel/env';
import { isComposing } from '../../kernel/events';
import { viewOf } from '../../kernel/narrow';
import type { Store } from '../../kernel/types';

type KeyboardState = {
  open: boolean;
  highlighted: string | null;
  query: string;
  multiple: boolean;
  focusInList: boolean;
};

function createComboboxKeyboard({
  store,
  listbox,
  selection,
  show,
  hide,
  choose,
  create,
  remove,
  itemLabelled,
  commitCustom,
  hasCreate,
  allowCustomValue,
  chips,
  inputElement,
  focusInput,
  highlightOnOpen,
}: {
  store: Store<KeyboardState>;
  listbox: Listbox;
  selection: ValueSelection;
  show: (event?: Event) => unknown;
  hide: (reason: 'escape-key' | 'focus-out' | 'item-press', event?: Event) => unknown;
  choose: (key: string, event?: Event) => void;
  create: (event?: Event) => void;
  remove: (value: unknown, event?: Event) => void;
  itemLabelled: (query: string, candidates: ListEntry[]) => ListEntry | undefined;
  commitCustom: (reason: 'input-change', event?: Event) => boolean;
  hasCreate: () => boolean;
  allowCustomValue: () => boolean;
  // The chips, in order.
  chips: () => HTMLElement[];
  inputElement: () => HTMLElement | undefined;
  // Moves focus from the list back to the input, for typing.
  focusInput: () => void;
  // The item to highlight once the list has mounted, after an arrow key opened it.
  highlightOnOpen: (target: 'first' | 'last') => void;
}) {
  function onInputKeyDown(event: KeyboardEvent) {
    // Ours: upstream's kernel drops a key an input method is composing with before any handler.
    if (isComposing(event)) {
      return;
    }
    const { open } = store.get();
    const { target } = event;
    const input = target instanceof viewOf(inputElement()).HTMLInputElement ? target : undefined;
    // Alt+ArrowDown opens without moving the highlight, and Alt+ArrowUp closes, as the APG asks.
    if (event.altKey && event.key === 'ArrowDown' && !open) {
      event.preventDefault();
      show(event);
      return;
    }
    if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault();
      hide('escape-key', event);
      return;
    }
    // Ours: while the list is open, Home and End reach the first and last item, as the DS
    // combobox does, so End reaches the last row of a virtualized list; closed, the caret has them.
    // Shift+Home/End select text, as in Zag, which returns on shiftKey before Home and End.
    const edge =
      open && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey
        ? event.key === 'Home'
          ? 'first'
          : event.key === 'End'
            ? 'last'
            : undefined
        : undefined;
    const step = edge ?? listStep(event, { apple: isApple() });
    if (step !== undefined) {
      return moveHighlight(event, step, open);
    }
    switch (event.key) {
      case 'Enter': {
        // Chips with no suggestions may keep the list closed, and Enter still adds the text.
        const { multiple, query } = store.get();
        const adds = multiple && allowCustomValue() && !!query.trim();
        if (open || adds) {
          onEnter(event);
        }
        return;
      }
      case 'Tab':
        if (open) {
          hide('focus-out', event);
        }
        return;
      case 'Backspace':
        // Backspace in an empty input removes the last chip.
        if (
          store.get().multiple &&
          input?.value === '' &&
          input.selectionStart === 0 &&
          selection.values().length
        ) {
          event.preventDefault();
          remove(selection.values().at(-1), event);
        }
        return;
      case 'ArrowLeft':
      case 'ArrowRight':
        return input && focusLastChip(event, input);
      default:
    }
    // Escape closes an open list through its layer. A closed one with chosen text has nothing to do.
  }

  // Moves the highlight through the open list. A step to the next or previous
  // item opens a closed one at its first or last item, once it has mounted.
  function moveHighlight(event: KeyboardEvent, step: number | 'first' | 'last', open: boolean) {
    if (open) {
      event.preventDefault();
      return listbox.move(step, event);
    }
    if (step !== 1 && step !== -1) {
      return;
    }
    event.preventDefault();
    highlightOnOpen(step === -1 ? 'last' : 'first');
    show(event);
  }

  // Enter: the item highlighted in the open list, else an item whose label is
  // the text, else the create option, else the text itself with `allowCustomValue`.
  function onEnter(event: KeyboardEvent) {
    const { highlighted, query, multiple, open } = store.get();
    event.preventDefault();
    // In a list kept closed, `autoHighlight` highlights an item nobody saw.
    if (open && highlighted !== null) {
      return activateOption(listbox, highlighted, choose, event);
    }
    const text = query.trim();
    const exact = text ? itemLabelled(text, listbox.entries()) : undefined;
    if (exact) {
      return choose(exact.key, event);
    }
    if (hasCreate()) {
      return create(event);
    }
    if (allowCustomValue() && commitCustom('input-change', event) && !multiple) {
      hide('item-press', event);
    }
  }

  // Keys in the list, when a screen reader's tap moved real focus there.
  function onListKeyDown(event: KeyboardEvent) {
    if (!store.get().focusInList || event.target === inputElement()) {
      return;
    }
    listKeyDown(event, {
      listbox,
      highlighted: store.get().highlighted,
      choose,
      focusInput,
    });
  }

  // The arrow toward the chips, with the caret at the input's start, moves to the last chip.
  function focusLastChip(event: KeyboardEvent, input: HTMLInputElement) {
    const back = (event.key === 'ArrowLeft') !== isRTL(input);
    if (!back || input.selectionStart !== 0 || input.selectionEnd !== 0) {
      return;
    }
    const last = chips().at(-1);
    if (!last) {
      return;
    }
    event.preventDefault();
    last.focus();
  }

  return { onInputKeyDown, onListKeyDown };
}

export { createComboboxKeyboard, isRTL };
