import {
  accessibleName,
  announce,
  type ChangeDetails,
  createAutoScroll,
  createChange,
  createDragPreview,
  createDragSession,
  createFlip,
  createRovingFocus,
  definePrimitive,
  dragThreshold,
  slotProps,
} from '@wallarm-org/behaviors';
import { cardPreviewClasses } from './classes';

/** Card ids by column id, in order. The keys' order is the columns' order. */
export type KanbanValue = Record<string, string[]>;

/** `drag` and `keyboard` are shared reasons; `imperative` is a call from code or an agent. */
export type KanbanReason = 'drag' | 'keyboard' | 'imperative';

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
  /** The card a pointer drags, until its preview lands. */
  dragging: string | null;
  /** The board while a drag runs, with the dragged card where it would land. */
  draft: KanbanValue | null;
}

export const placeOf = (value: KanbanValue, card: string): KanbanPlace | undefined => {
  for (const [column, cards] of Object.entries(value)) {
    const index = cards.indexOf(card);
    if (index >= 0) return { column, index };
  }
  return undefined;
};

/** `value` with `card` taken out and put at `to` (index clamped to the column). */
export const moveCard = (value: KanbanValue, card: string, to: KanbanPlace): KanbanValue => {
  const next: KanbanValue = {};
  for (const [column, cards] of Object.entries(value))
    next[column] = cards.filter(id => id !== card);
  const target = next[to.column];
  if (!target) return value;
  target.splice(Math.max(0, Math.min(to.index, target.length)), 0, card);
  return next;
};

const rtlOf = (el: Element) => getComputedStyle(el).direction === 'rtl';

/** A kanban board: columns (`listbox`es) of cards (`option`s), one tab stop for the board. */
export const kanban = definePrimitive({
  name: 'kanban-board',
  state: (options: KanbanOptions): KanbanState => {
    const value = options.value ?? options.defaultValue ?? {};
    return { value, stop: null, dragging: null, draft: null };
  },
  options: { value: 'value' },
  api: ctx => {
    const change = createChange(ctx);
    const drags = createDragSession(cancel => ctx.onConnect(() => cancel));
    const preview = createDragPreview({ className: cardPreviewClasses });
    ctx.onConnect(() => preview.stop);
    const flip = createFlip();
    // Which drop is the latest: an older one landing late leaves a new drag alone.
    let drops = 0;
    // The card to focus once it mounts again: a card that changes column remounts.
    let refocus: string | null = null;

    const elOf = (slot: string, key: string) =>
      [...ctx.parts()].find(part => part.slot === slot && part.key === key)?.el;
    const cards = () =>
      [...ctx.parts()]
        .filter(part => part.slot === 'card')
        .map(part => [part.key, part.el] as const);
    const nameOf = (slot: string, key: string) => {
      const el = elOf(slot, key);
      return (el && accessibleName(el)) || key;
    };

    const roving = createRovingFocus(ctx, {
      key: 'stop',
      preferred: state => Object.values(state.value).find(cards => cards.length)?.[0] ?? null,
      move: (event, { from, rtl }) => {
        const { value } = ctx.store.get();
        const at = placeOf(value, from.key);
        if (!at) return undefined;
        const columns = Object.keys(value);
        const cards = value[at.column] ?? [];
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
            return undefined;
        }
      },
    });

    const move = (card: string, to: KanbanPlace, reason: KanbanReason, event?: Event) => {
      const { value } = ctx.store.get();
      const from = placeOf(value, card);
      const target = value[to.column];
      if (!from || !target) return false;
      const next = moveCard(value, card, to);
      const landed = placeOf(next, card) ?? to;
      if (landed.column === from.column && landed.index === from.index) return false;
      refocus = document.activeElement === elOf('card', card) ? card : null;
      flip.snapshot(cards());
      const ok = change('value', next, { reason, event, card, from, to: landed });
      if (!ok) {
        refocus = null;
        return false;
      }
      const count = next[landed.column]?.length ?? 0;
      announce(
        `${nameOf('card', card)} moved to ${nameOf('column', landed.column)}, position ${landed.index + 1} of ${count}`,
      );
      return true;
    };

    /** Alt and the arrows: up and down in the column, left and right to the next column. */
    const moveKey = (event: KeyboardEvent, card: string, el: HTMLElement) => {
      const rtl = rtlOf(el);
      const step = (
        {
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
          ArrowLeft: [rtl ? 1 : -1, 0],
          ArrowRight: [rtl ? -1 : 1, 0],
        } as Record<string, [number, number]>
      )[event.key];
      const { value } = ctx.store.get();
      const at = placeOf(value, card);
      if (!event.altKey || !step || !at) return false;
      event.preventDefault();
      const columns = Object.keys(value);
      const column = columns[columns.indexOf(at.column) + step[0]];
      const index = at.index + step[1];
      if (column && index >= 0) move(card, { column, index }, 'keyboard', event);
      return true;
    };

    /**
     * Moves the dragged card in the draft: into the column under the pointer, past the cards whose
     * middle the pointer crossed.
     */
    const place = (card: string, x: number, y: number) => {
      const { draft } = ctx.store.get();
      const at = draft && placeOf(draft, card);
      if (!draft || !at) return;
      const column = Object.keys(draft).find(id => {
        const box = elOf('column', id)?.getBoundingClientRect();
        return box && x >= box.left && x <= box.right;
      });
      if (!column) return;
      const middle = (id: string) => {
        const box = elOf('card', id)?.getBoundingClientRect();
        return box ? box.top + box.height / 2 : undefined;
      };
      const list = draft[column] ?? [];
      let index = at.index;
      if (column !== at.column) {
        index = list.filter(id => (middle(id) ?? Number.POSITIVE_INFINITY) <= y).length;
      } else {
        list.forEach((id, i) => {
          const mid = i === at.index ? undefined : middle(id);
          if (mid === undefined) return;
          if (i > at.index && y > mid) index = Math.max(index, i);
          if (i < at.index && y < mid) index = Math.min(index, i);
        });
        if (index === at.index) return;
      }
      flip.snapshot(cards());
      ctx.store.set({ draft: moveCard(draft, card, { column, index }) });
    };

    const pointerdown = (event: PointerEvent, card: string, el: HTMLElement) => {
      if (!drags.accepts(event)) return;
      let started = false;
      let last = { x: event.clientX, y: event.clientY };
      const scroll = createAutoScroll({ onScroll: () => place(card, last.x, last.y) });
      drags.start(el, event, {
        threshold: dragThreshold,
        cancelOnEscape: true,
        onStart: () => {
          preview.start(elOf('card', card) ?? el, event.clientX, event.clientY);
          started = true;
          drops++;
          ctx.store.set({ dragging: card, draft: ctx.store.get().value });
        },
        onMove: ({ x, y }) => {
          last = { x, y };
          preview.move(x, y);
          scroll.update(x, y);
          place(card, x, y);
        },
        onEnd: (end, canceled) => {
          scroll.stop();
          if (!started) return;
          const { draft } = ctx.store.get();
          const to = draft && placeOf(draft, card);
          flip.snapshot(cards());
          if (to && !canceled) move(card, to, 'drag', end);
          ctx.store.set({ draft: null });
          const drop = ++drops;
          preview
            .drop(() => elOf('card', card))
            .then(() => {
              if (drop === drops) ctx.store.set({ dragging: null });
            });
        },
      });
    };

    const focusIfPending = (card: string, el: HTMLElement) => {
      if (refocus !== card) return;
      refocus = null;
      if (document.activeElement !== el) el.focus();
    };

    return { roving, flip, cards, move, moveKey, pointerdown, focusIfPending };
  },
  agent: {
    actions: {
      moveCard: (api, card: string, column: string, index?: number) =>
        api.move(card, { column, index: index ?? Number.MAX_SAFE_INTEGER }, 'imperative'),
    },
  },
  slots: {
    root: {
      role: 'group',
      // Cards render from the draft: once it changes, the ones that moved slide into place.
      track: state => state.draft ?? state.value,
      update: (_el, ctx) => ctx.api.flip.play(ctx.api.cards()),
    },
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
        'data-drop-target':
          state.dragging && state.draft?.[String(view.key)]?.includes(state.dragging)
            ? ''
            : undefined,
      }),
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
        const at = placeOf(state.value, key);
        return {
          tabIndex: view.api.roving.tabIndex(state.stop, key),
          'aria-selected': false,
          'aria-posinset': at ? at.index + 1 : undefined,
          'aria-setsize': at ? (state.value[at.column]?.length ?? 0) : undefined,
          'data-dragging': state.dragging === key ? '' : undefined,
        };
      },
      on: {
        keydown: (event, { api, key, el }) => {
          if (!api.moveKey(event, String(key), el)) api.roving.keydown(event);
        },
        pointerdown: (event, { api, key, el }) => api.pointerdown(event, String(key), el),
      },
      bind: (el, { api, key }) => {
        const cleanup = api.roving.register(String(key), el, { disabled: false });
        api.focusIfPending(String(key), el);
        return cleanup;
      },
      update: (el, { api, key }) => api.focusIfPending(String(key), el),
    },
  },
});
