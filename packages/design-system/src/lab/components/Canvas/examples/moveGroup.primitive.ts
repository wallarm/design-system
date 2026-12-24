// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  createChange,
  createMove,
  createRovingFocus,
  definePrimitive,
  type MoveDraft,
  type MovePoint,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { bindMoveItem } from './surface';

export interface NotesState {
  positions: Record<string, MovePoint>;
  selected: string[];
  focused: string | null;
  moving: MoveDraft | null;
}

export interface NotesOptions {
  defaultPositions: Record<string, MovePoint>;
  onPositionsChange?: (positions: Record<string, MovePoint>) => void;
}

export const titles: Record<string, string> = { plan: 'Plan', draft: 'Draft', ship: 'Ship' };

/**
 * UI SDK's `move-group` example: a board of notes where a press selects (Shift or Space adds), a
 * drag moves every selected note on a 20 px grid, the pinned note can't move, and the
 * announcements say "Moved 2 notes." or "Draft is at x, y.".
 */
export const notes = definePrimitive({
  name: 'notes',
  state: (options: NotesOptions): NotesState => ({
    positions: options.defaultPositions,
    selected: [],
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const move = createMove<NotesState>(ctx, {
      key: 'positions',
      draft: 'moving',
      set: (value, details) => change('positions', value, details),
      group: key => (store.get().selected.includes(key) ? store.get().selected : [key]),
      step: () => 20,
      bounds: () => ({ minX: 0, minY: 0, maxX: 180, maxY: 140 }),
      disabled: key => key === 'ship',
      label: key => titles[key],
      message: ({ keys, label, at }) =>
        keys.length > 1 ? `Moved ${keys.length} notes.` : `${label} is at ${at.x}, ${at.y}.`,
    });
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      move,
      select(key: string, add: boolean) {
        const { selected } = store.get();
        if (add) {
          store.set({
            selected: selected.includes(key)
              ? selected.filter(other => other !== key)
              : [...selected, key],
          });
        } else if (!selected.includes(key)) {
          store.set({ selected: [key] });
        }
      },
      clear: () => store.set({ selected: [] }),
    };
  },
  slots: {
    root: {
      role: 'listbox',
      attrs: () => ({ 'aria-multiselectable': true, 'aria-roledescription': 'board' }),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.clear();
        },
      },
    },
    note: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => ({
        'aria-selected': state.selected.includes(props.value),
        'aria-disabled': props.value === 'ship' || undefined,
        tabIndex: api.roving.tabIndex(state.focused, props.value),
      }),
      on: {
        keydown: (event, { api, props }) => {
          if (event.key === ' ') {
            event.preventDefault();
            api.select(props.value, true);
            return;
          }
          if (!api.move.keydown(event, props.value)) api.roving.keydown(event);
        },
        pointerdown: (event, { el, api, props }) => {
          api.select(props.value, event.shiftKey);
          api.move.pointerdown(event, props.value, el);
        },
      },
      bind: (el, { api, props, store }) => {
        const unregister = api.roving.register(props.value, el, { disabled: false });
        const unpaint = bindMoveItem(el, props.value, store, api.move);
        return () => {
          unregister();
          unpaint();
        };
      },
    },
  },
});

export const { Root: Notes, Note: NotesNote } = createParts(notes, { root: 'div', note: 'div' });
