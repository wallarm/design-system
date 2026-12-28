import {
  accessibleName,
  type ChangeDetails,
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  slotProps,
  type TransferDraft,
  type TransferReason,
} from '@wallarm-org/behaviors';

/** Card ids by column id, in order. The keys' order is the columns' order. */
export type KanbanValue = Record<string, string[]>;

/** `drag` a pointer drop, `move-key` a keyboard drop, `imperative` a call from code or an agent. */
export type KanbanReason = TransferReason;

export interface KanbanPlace {
  column: string;
  index: number;
}

export type KanbanChangeDetails = ChangeDetails<KanbanReason> & {
  card: string;
  from: KanbanPlace;
  to: KanbanPlace;
};

export interface KanbanOptions {
  value?: KanbanValue | undefined;
  defaultValue?: KanbanValue | undefined;
  onValueChange?: ((value: KanbanValue, details: KanbanChangeDetails) => void) | undefined;
}

export interface KanbanState {
  value: KanbanValue;
  /** The card holding the tab stop. */
  stop: string | null;
  /** The card being moved and the board as it shows meanwhile, until the drop commits it. */
  moving: TransferDraft | null;
}

export const placeOf = (value: KanbanValue, card: string): KanbanPlace | undefined => {
  for (const [column, cards] of Object.entries(value)) {
    const index = cards.indexOf(card);
    if (index >= 0) return { column, index };
  }
  return undefined;
};

/** The board to render: the draft while a card moves, else the value. */
export const shownOf = (state: KanbanState) => state.moving?.lists ?? state.value;

/**
 * A kanban board: columns (`listbox`es) of cards (`option`s), one tab stop for the board. Cards
 * move between columns with `createTransfer`: a pointer drag, or Space to pick a card up, the
 * arrows to carry it and Space to drop it.
 */
export const kanban = definePrimitive({
  name: 'kanban-board',
  state: (options: KanbanOptions): KanbanState => {
    const value = options.value ?? options.defaultValue ?? {};
    return { value, stop: null, moving: null };
  },
  options: { value: 'value' },
  api: ctx => {
    const change = createChange(ctx);
    const elOf = (slot: string, key: string) =>
      [...ctx.parts()].find(part => part.slot === slot && part.key === key)?.el;

    const roving = createRovingFocus(ctx, {
      key: 'stop',
      preferred: state => Object.values(state.value).find(cards => cards.length)?.[0] ?? null,
      move: (event, { from, rtl }) => {
        const { value } = ctx.store.get();
        const at = placeOf(value, from.key);
        if (!at) return;
        const columns = Object.keys(value);
        const cards = value[at.column] ?? [];
        // The next column with cards, at about the same height.
        const side = (step: number) => {
          for (let c = columns.indexOf(at.column) + step; c >= 0 && c < columns.length; c += step) {
            const other = value[columns[c] ?? ''] ?? [];
            if (other.length) return other[Math.min(at.index, other.length - 1)];
          }
          return from.key;
        };
        switch (event.key) {
          case 'ArrowUp':
            return cards[at.index - 1] ?? from.key;
          case 'ArrowDown':
            return cards[at.index + 1] ?? from.key;
          case 'Home':
            return cards[0];
          case 'End':
            return cards.at(-1);
          case 'ArrowLeft':
            return side(rtl ? 1 : -1);
          case 'ArrowRight':
            return side(rtl ? -1 : 1);
          default:
            // Any other key moves nothing.
            break;
        }
      },
    });

    const transfer = createTransfer<KanbanState>(ctx, {
      key: 'value',
      draft: 'moving',
      set: (next, { key, from, to, index, ...details }) =>
        change('value', next, {
          ...details,
          card: key,
          from: { column: from, index: ctx.store.get().value[from]?.indexOf(key) ?? 0 },
          to: { column: to, index },
        }),
      listLabel: list => {
        const el = elOf('column', list);
        return (el && accessibleName(el)) || list;
      },
    });

    return { roving, transfer };
  },
  agent: {
    actions: {
      moveCard: (api, card: string, column: string, index?: number) =>
        api.transfer.move(card, column, index ?? Number.MAX_SAFE_INTEGER),
    },
  },
  slots: {
    root: { role: 'group' },
    instructions: {
      attrs: (_state, view) => ({ id: view.id('instructions') }),
    },
    column: {
      role: 'listbox',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'aria-labelledby': view.id('column-title', view.key),
        'aria-describedby': view.id('instructions'),
        'aria-orientation': 'vertical',
        // The column the moving card would land in.
        'data-drop-target':
          !state.moving?.dropped &&
          state.moving?.lists[String(view.key)]?.includes(state.moving.key)
            ? ''
            : undefined,
      }),
      bind: (el, { api, key }) => api.transfer.bindList(el, String(key)),
    },
    'column-title': {
      props: slotProps<{ column?: string }>({ column: { kind: 'key', from: 'column.value' } }),
      attrs: (_state, view) => ({ id: view.id('column-title', view.props.column) }),
    },
    card: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        const shown = shownOf(state);
        const at = placeOf(shown, key);
        return {
          tabIndex: view.api.roving.tabIndex(state.stop, key),
          // Picked up, by the keyboard or a pointer.
          'aria-selected': view.api.transfer.moving(state, key),
          'aria-posinset': at ? at.index + 1 : undefined,
          'aria-setsize': at ? (shown[at.column]?.length ?? 0) : undefined,
          'data-moving': view.api.transfer.moving(state, key) ? '' : undefined,
          'data-dragging': view.api.transfer.dragging(state, key) ? '' : undefined,
        };
      },
      on: {
        keydown: (event, { api, key }) => {
          if (!api.transfer.keydown(event, String(key))) api.roving.keydown(event);
        },
        pointerdown: (event, { api, key }) => api.transfer.pointerdown(event, String(key)),
      },
      bind: (el, { api, key }) => {
        const cleanups = [
          api.roving.register(String(key), el, { disabled: false }),
          api.transfer.bindItem(el, String(key)),
        ];
        return () => {
          for (const cleanup of cleanups) cleanup();
        };
      },
    },
  },
});
