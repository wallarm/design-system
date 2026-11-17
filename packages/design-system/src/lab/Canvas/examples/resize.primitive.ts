// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  type ChangeDetails,
  createChange,
  createResize,
  definePrimitive,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
  type ResizeReason,
  resizeCursors,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export interface FrameState {
  boxes: Record<string, ResizeBox>;
  draft: ResizeDraft | null;
}

export interface FrameOptions {
  defaultBox: ResizeBox;
  onBoxesChange?: (boxes: Record<string, ResizeBox>, details: ChangeDetails<ResizeReason>) => void;
}

/**
 * UI SDK's `resize` example: a frame with eight handles on a 4 px grid, at least 60 × 40, inside
 * the stage; dragging the frame itself moves it. The root is the stage (UI SDK's plain
 * `resize-stage` div).
 */
export const frame = definePrimitive({
  name: 'frame',
  // UI SDK's `options: { defaultBox: 'value' }`: one box under `boxes.frame`, so not `default<Key>`.
  options: ['defaultBox'],
  state: (options: FrameOptions): FrameState => ({
    boxes: { frame: options.defaultBox },
    draft: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      resize: createResize<FrameState>(ctx, {
        boxes: state => state.boxes,
        draft: 'draft',
        set: (value, details) => change('boxes', value, details),
        min: () => ({ width: 60, height: 40 }),
        bounds: () => ({ left: 0, top: 0, right: 272, bottom: 176 }),
        step: () => 4,
      }),
    };
  },
  slots: {
    root: {},
    box: {
      on: {
        pointerdown: (event, { el, api }) => api.resize.pointerdown(event, 'frame', 'move', el),
      },
      bind: (el, { api }) => api.resize.bindStyle(el, 'frame'),
    },
    handle: {
      props: slotProps<{ handle: ResizeHandle }>({ handle: true }),
      attrs: (_state, { api, props }) => ({
        type: 'button',
        ...api.resize.handleAttrs(props.handle),
      }),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, 'frame', props.handle, el),
        keydown: (event, { api, props }) => {
          api.resize.keydown(event, 'frame', props.handle);
        },
      },
      // UI SDK sets the cursor in `handleAttrs().style`; our attrs carry no style.
      bind: (el, { props }) => {
        el.style.cursor = resizeCursors[props.handle];
      },
    },
  },
});

export const {
  Root: Frame,
  Box: FrameBox,
  Handle: FrameHandle,
} = createParts(frame, { root: 'div', box: 'div', handle: 'button' });
