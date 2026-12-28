// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import {
  createChange,
  createResize,
  definePrimitive,
  type ResizeBox,
  type ResizeDraft,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

import { bindDraftBox } from './surface';

export interface MarksState {
  boxes: Record<string, ResizeBox>;
  draft: ResizeDraft | null;
}

export interface MarksOptions {
  defaultBoxes: Record<string, ResizeBox>;
  onBoxesChange?: (boxes: Record<string, ResizeBox>) => void;
}

/**
 * UI SDK's `resize-draw` example: a drag on empty space draws a new mark, at least 16 × 16 and inside
 * the stage; dragging a mark or pressing the arrows on it moves it, and Add Mark adds one without a
 * pointer.
 */
export const marks = definePrimitive({
  name: 'marks',
  state: (options: MarksOptions): MarksState => ({ boxes: options.defaultBoxes, draft: null }),
  api: ctx => {
    const change = createChange(ctx);
    const resize = createResize<MarksState>(ctx, {
      boxes: state => state.boxes,
      draft: 'draft',
      set: (value, details) => change('boxes', value, details),
      min: () => ({ width: 16, height: 16 }),
      bounds: () => ({ left: 0, top: 0, right: 272, bottom: 176 }),
      label: key => `Mark ${key}`,
    });
    const next = () => String(Object.keys(ctx.store.get().boxes).length + 1);
    return {
      resize,
      next,
      add: () => resize.resizeTo(next(), { x: 104, y: 64, width: 64, height: 48 }),
    };
  },
  slots: {
    root: {},
    stage: {
      role: 'group',
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target !== el) return;
          const frame = el.getBoundingClientRect();
          const at = { x: event.clientX - frame.left, y: event.clientY - frame.top };
          api.resize.surfacePointerdown(event, api.next(), at, el);
        },
      },
    },
    mark: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ tabIndex: 0 }),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, props.value, 'move', el),
        keydown: (event, { api, props }) => {
          api.resize.keydown(event, props.value, 'move');
        },
      },
      bind: (el, { api, props }) => api.resize.bindStyle(el, props.value),
    },
    drawing: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { store }) =>
        bindDraftBox(el, store, ({ draft, boxes }) =>
          draft && !boxes[draft.key] ? draft.box : undefined,
        ),
    },
    add: {
      attrs: () => ({ type: 'button' }),
      press: ({ api }) => {
        api.add();
      },
    },
  },
});

export const {
  Root: Marks,
  Stage: MarksStage,
  Mark: MarksItem,
  Drawing: MarksDrawing,
  Add: MarksAdd,
} = createParts(marks, {
  root: 'div',
  stage: 'div',
  mark: 'div',
  drawing: 'div',
  add: 'button',
});
