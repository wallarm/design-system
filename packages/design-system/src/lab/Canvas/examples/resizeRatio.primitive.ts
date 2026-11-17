// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  createChange,
  createResize,
  definePrimitive,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
  resizeCursors,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

export interface VideoState {
  boxes: Record<string, ResizeBox>;
  locked: boolean;
  draft: ResizeDraft | null;
}

export interface VideoOptions {
  locked?: boolean;
  onBoxesChange?: (boxes: Record<string, ResizeBox>) => void;
}

/**
 * UI SDK's `resize-ratio` example: a video kept at 16:9 while `locked`, between 96 × 54 and
 * 256 × 144, inside the stage; Shift with an arrow moves an edge 16. The root is the stage.
 */
export const video = definePrimitive({
  name: 'video',
  state: (options: VideoOptions): VideoState => ({
    boxes: { video: { x: 56, y: 43, width: 160, height: 90 } },
    locked: options.locked ?? true,
    draft: null,
  }),
  sync: (options: VideoOptions) => ({ locked: options.locked ?? true }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      resize: createResize<VideoState>(ctx, {
        boxes: state => state.boxes,
        draft: 'draft',
        set: (value, details) => change('boxes', value, details),
        aspect: () => (ctx.store.get().locked ? 16 / 9 : undefined),
        min: () => ({ width: 96, height: 54 }),
        max: () => ({ width: 256, height: 144 }),
        bounds: () => ({ left: 0, top: 0, right: 272, bottom: 176 }),
        largeStep: () => 16,
      }),
    };
  },
  slots: {
    root: {},
    box: {
      on: {
        pointerdown: (event, { el, api }) => api.resize.pointerdown(event, 'video', 'move', el),
      },
      bind: (el, { api }) => api.resize.bindStyle(el, 'video'),
    },
    handle: {
      props: slotProps<{ handle: ResizeHandle }>({ handle: true }),
      attrs: (_state, { api, props }) => ({
        type: 'button',
        ...api.resize.handleAttrs(props.handle),
      }),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, 'video', props.handle, el),
        keydown: (event, { api, props }) => {
          api.resize.keydown(event, 'video', props.handle);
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
  Root: Video,
  Box: VideoBox,
  Handle: VideoHandle,
} = createParts(video, { root: 'div', box: 'div', handle: 'button' });
