// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  type ChangeDetails,
  createChange,
  createMove,
  createRovingFocus,
  definePrimitive,
  type MoveDraft,
  type MovePoint,
  type MoveReason,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { bindMoveItem } from './surface';

export interface StickersState {
  positions: Record<string, MovePoint>;
  focused: string | null;
  moving: MoveDraft | null;
}

export interface StickersOptions {
  defaultPositions: Record<string, MovePoint>;
  onPositionsChange?: (
    positions: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>,
  ) => void;
}

/**
 * UI SDK's `move` example: stickers dragged on a 4 px grid inside the board, Alt with an arrow
 * nudges 4 px (Shift 40), plain arrows move focus to the nearest sticker on screen.
 */
export const stickers = definePrimitive({
  name: 'stickers',
  state: (options: StickersOptions): StickersState => ({
    positions: options.defaultPositions,
    focused: null,
    moving: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      move: createMove<StickersState>(ctx, {
        key: 'positions',
        draft: 'moving',
        set: (value, details) => change('positions', value, details),
        step: () => 4,
        bounds: () => ({ minX: 0, minY: 0, maxX: 216, maxY: 120 }),
      }),
    };
  },
  slots: {
    root: { role: 'group' },
    sticker: {
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => ({
        tabIndex: api.roving.tabIndex(state.focused, props.value),
      }),
      on: {
        keydown: (event, { api, props }) => {
          if (!api.move.keydown(event, props.value)) api.roving.keydown(event);
        },
        pointerdown: (event, { el, api, props }) => api.move.pointerdown(event, props.value, el),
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

export const { Root: Stickers, Sticker: StickersSticker } = createParts(stickers, {
  root: 'div',
  sticker: 'div',
});
